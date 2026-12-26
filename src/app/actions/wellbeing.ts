"use server"

import { refresh, updateTag } from "next/cache"
import { z } from "zod"

import { getActionT } from "@/i18n/server"
import { getCurrentUser, getToday } from "@/lib/data"
import { labDate, morningOpen, morningTime, seasonRunning } from "@/lib/lab-day"
import { weekStart } from "@/lib/streaks"
import { createClient } from "@/lib/supabase/server"
import type { ActionResult } from "@/lib/validation"
import { dbFailure } from "@/lib/action-error"

const level = z.number().int().min(1).max(5)

async function setup() {
  const [{ t }, user, supabase, { today, timeZone, dayStart }] = await Promise.all([getActionT(), getCurrentUser(), createClient(), getToday()])
  return { t, user, supabase, today, timeZone, dayStart }
}

/**
 * In a running experiment the morning can't be rated before 05:00 (or a later day start), by the
 * person's clock (lib/lab-day.ts): a rating before sleep would count as the morning after. The page
 * may have been open since the evening, so the server checks too. Asked only at night.
 */
async function experimentMorningClosed({ user, supabase, today, timeZone, dayStart }: Awaited<ReturnType<typeof setup>>) {
  if (!user || morningOpen(timeZone, dayStart)) return false
  const { data } = await supabase
    .from("experiments")
    .select("season_start, season_end, outcome_lag")
    .eq("user_id", user.id)
    .order("season_start", { ascending: false })
    .limit(1)
  const e = data?.[0]
  if (!e) return false
  const season = { start: e.season_start, end: e.season_end, outcomeLag: e.outcome_lag as 0 | 1 }
  return seasonRunning(season, today, labDate(timeZone, dayStart))
}

/** Today's mood and/or energy (1–5). */
export async function saveFeeling(input: { mood?: number; energy?: number }): Promise<ActionResult> {
  const ctx = await setup()
  const { t, user, supabase, today } = ctx
  const parsed = z.object({ mood: level.optional(), energy: level.optional() }).safeParse(input)
  if (!parsed.success || (parsed.data.mood === undefined && parsed.data.energy === undefined)) {
    return { ok: false, error: t.validation.invalidInput }
  }
  if (!user) return { ok: false, error: t.validation.notSignedIn }
  if (await experimentMorningClosed(ctx)) return { ok: false, error: t.feeling.morningAfter(morningTime(ctx.dayStart)) }
  const { error } = await supabase
    .from("daily_moods")
    .upsert({ user_id: user.id, day: today, ...parsed.data, updated_at: new Date().toISOString() }, { onConflict: "user_id,day" })
  if (error) return { ok: false, error: dbFailure(t, error) }
  refresh()
  return { ok: true, message: t.feeling.saved }
}

/** This week's "how automatic does it feel" for a habit (1–5). */
export async function rateStrength(habitId: string, score: number): Promise<ActionResult> {
  const { t, user, supabase, today } = await setup()
  if (!z.uuid().safeParse(habitId).success || !level.safeParse(score).success) return { ok: false, error: t.validation.invalidInput }
  if (!user) return { ok: false, error: t.validation.notSignedIn }
  const { error } = await supabase
    .from("habit_strength")
    .upsert({ habit_id: habitId, user_id: user.id, week_start: weekStart(today), score }, { onConflict: "habit_id,week_start" })
  if (error) return { ok: false, error: dbFailure(t, error) }
  refresh()
  return { ok: true, message: t.strength.thanks }
}

/** Graduate a habit (autopilot) or bring it back. */
export async function setGraduated(habitId: string, graduated: boolean): Promise<ActionResult> {
  const { t, user, supabase } = await setup()
  if (!z.uuid().safeParse(habitId).success) return { ok: false, error: t.validation.invalidInput }
  if (!user) return { ok: false, error: t.validation.notSignedIn }
  const { error } = await supabase
    .from("habits")
    .update({ graduated_at: graduated ? new Date().toISOString() : null })
    .eq("id", habitId)
    .eq("user_id", user.id)
  if (error) return { ok: false, error: dbFailure(t, error) }
  const { data: profile } = await supabase.from("profiles").select("username").eq("id", user.id).single()
  if (profile) updateTag(`profile:${profile.username}`)
  refresh()
  return { ok: true, message: graduated ? t.strength.graduated : undefined }
}
