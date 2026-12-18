"use server"

import { BRAND_SLUG } from "@/lib/brand"
import { updateTag } from "next/cache"

import { getActionT } from "@/i18n/server"
import { toCsv } from "@/lib/csv"
import { getCurrentUser } from "@/lib/data"
import { createClient } from "@/lib/supabase/server"
import { dbFailure } from "@/lib/action-error"

const PAGE = 1000

/** All rows of a query, page by page (PostgREST returns at most 1000 at a time). */
async function all<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await fetchPage(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    out.push(...(data ?? []))
    if (!data || data.length < PAGE) return out
  }
}

export type ExportResult = { ok: true; filename: string; csv: string } | { ok: false; error: string }

/**
 * Every check-in (with its note) as CSV; habits without check-ins get one empty
 * row. After a blank line, a second table: the mood and energy ratings per day.
 */
export type JsonExportResult = { ok: true; filename: string; json: string } | { ok: false; error: string }

/**
 * The open export: every habit and every change to a check-in, oldest first,
 * in the documented `daylab.checkins/v0` shape (docs/export-format.md).
 */
export async function exportMyEvents(): Promise<JsonExportResult> {
  const { t } = await getActionT()
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: t.validation.notSignedIn }
  const supabase = await createClient()
  try {
    const [habits, events] = await Promise.all([
      all((a, b) =>
        supabase
          .from("habits")
          .select("id, name, target_per_week, created_at, archived_at")
          .eq("user_id", user.id)
          .order("position")
          .range(a, b)
      ),
      all((a, b) =>
        supabase.from("checkin_events").select("habit_id, day, kind, source, created_at").eq("user_id", user.id).order("id").range(a, b)
      ),
    ])
    const body = {
      format: "daylab.checkins/v0",
      exported_at: new Date().toISOString(),
      habits: habits.map((h) => ({
        id: h.id,
        name: h.name,
        times_per_week: h.target_per_week,
        created_on: h.created_at.slice(0, 10),
        archived_on: h.archived_at?.slice(0, 10) ?? null,
      })),
      events: events.map((e) => ({ habit_id: e.habit_id, day: e.day, kind: e.kind, source: e.source, at: e.created_at })),
    }
    const today = new Date().toISOString().slice(0, 10)
    return { ok: true, filename: `${BRAND_SLUG}-${today}.json`, json: JSON.stringify(body, null, 2) }
  } catch (e) {
    console.error("json export failed", e instanceof Error ? e.message : e)
    return { ok: false, error: t.common.somethingWrong }
  }
}

export async function exportMyData(): Promise<ExportResult> {
  const { t } = await getActionT()
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: t.validation.notSignedIn }
  const supabase = await createClient()

  try {
    const [habits, logs, notes, moods, experiments, rewards] = await Promise.all([
      all((a, b) =>
        supabase
          .from("habits")
          .select("id, name, description, color, target_per_week, created_at, archived_at")
          .eq("user_id", user.id)
          .order("position")
          .range(a, b)
      ),
      all((a, b) =>
        supabase.from("habit_logs").select("habit_id, log_date").eq("user_id", user.id).order("log_date").range(a, b)
      ),
      all((a, b) =>
        supabase.from("habit_notes").select("habit_id, log_date, note").eq("user_id", user.id).range(a, b)
      ),
      all((a, b) => supabase.from("daily_moods").select("day, mood, energy").eq("user_id", user.id).order("day").range(a, b)),
      // Lab experiments with their "did it happen?" nights (one row each, at most a few)
      supabase
        .from("experiments")
        .select("id, protocol, joined_on, seed, season_start, season_end, decision")
        .eq("user_id", user.id)
        .then(async ({ data }) => {
          const ids = (data ?? []).map((e) => e.id)
          const { data: nights } = ids.length
            ? await supabase.from("experiment_nights").select("experiment_id, night, followed").in("experiment_id", ids).order("night")
            : { data: [] }
          return (data ?? []).map((e) => ({ ...e, nights: (nights ?? []).filter((n) => n.experiment_id === e.id) }))
        }),
      supabase
        .from("profile_rewards")
        .select("item, given_on")
        .eq("user_id", user.id)
        .order("given_on")
        .then(({ data }) => data ?? []),
    ])

    const noteOf = new Map(notes.map((n) => [`${n.habit_id}|${n.log_date}`, n.note]))
    const rows: (string | number | null)[][] = [
      ["habit", "description", "color", "times_per_week", "created", "archived", "date", "note"],
    ]
    for (const h of habits) {
      const base = [h.name, h.description, h.color, h.target_per_week, h.created_at.slice(0, 10), h.archived_at?.slice(0, 10) ?? null]
      const own = logs.filter((l) => l.habit_id === h.id)
      if (own.length === 0) rows.push([...base, null, null])
      for (const l of own) rows.push([...base, l.log_date, noteOf.get(`${h.id}|${l.log_date}`) ?? null])
    }
    if (moods.length > 0) {
      rows.push([])
      rows.push(["day", "mood_1_to_5", "energy_1_to_5"])
      for (const m of moods) rows.push([m.day, m.mood, m.energy])
    }
    if (experiments.length > 0) {
      rows.push([])
      rows.push(["experiment", "season_start", "season_end", "joined", "decision", "seed", "night", "it_happened"])
      for (const e of experiments) {
        const run = [e.protocol, e.season_start, e.season_end, e.joined_on, e.decision, e.seed]
        if (e.nights.length === 0) rows.push([...run, null, null])
        for (const n of e.nights) rows.push([...run, n.night, n.followed ? "yes" : "no"])
      }
    }
    if (rewards.length > 0) {
      rows.push([])
      rows.push(["profile_reward", "given_on"])
      for (const r of rewards) rows.push([r.item, r.given_on])
    }

    const today = new Date().toISOString().slice(0, 10)
    // BOM so Excel opens UTF-8 (Cyrillic) correctly
    return { ok: true, filename: `${BRAND_SLUG}-${today}.csv`, csv: "﻿" + toCsv(rows) }
  } catch (e) {
    console.error("export failed", e instanceof Error ? e.message : e)
    return { ok: false, error: t.common.somethingWrong }
  }
}

/** Permanently deletes the signed-in user and all their data. `confirm` must equal their username. */
export async function deleteMyAccount(confirm: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const { t } = await getActionT()
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: t.validation.notSignedIn }
  const supabase = await createClient()

  const { data: profile } = await supabase.from("profiles").select("username").eq("id", user.id).single()
  if (!profile || confirm.trim().toLowerCase() !== profile.username) {
    return { ok: false, error: t.account.confirmMismatch }
  }

  // Files first — Storage can't be cleaned up from SQL, and rows that point to
  // them are about to disappear. Then the account itself: its rows (push
  // subscriptions included, so nothing is sent to a deleted user) cascade.
  // Avatar and banner:
  const { data: files } = await supabase.storage.from("avatars").list(user.id)
  if (files?.length) await supabase.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`))
  // Pact proof photos (the partner's own photos go with the pact in the nightly cleanup):
  const { data: proofs } = await supabase.from("pact_proofs").select("photo_path").eq("user_id", user.id).not("photo_path", "is", null)
  const photos = (proofs ?? []).flatMap((p) => (p.photo_path ? [p.photo_path] : []))
  if (photos.length) await supabase.storage.from("proofs").remove(photos)

  const { error } = await supabase.rpc("delete_my_account")
  if (error) return { ok: false, error: dbFailure(t, error) }

  await supabase.auth.signOut({ scope: "local" }) // clears the session cookies
  updateTag(`profile:${profile.username}`)
  return { ok: true }
}
