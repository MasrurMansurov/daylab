import "server-only"

import { cacheLife, cacheTag } from "next/cache"
import { cookies } from "next/headers"
import { connection } from "next/server"
import { redirect } from "next/navigation"
import { cache } from "react"

import type { Pact, PactProof } from "./pacts"
import type { PauseReason } from "./pause"
import { buildChallenges, type Challenge } from "./challenges"
import { anyProtocol, assignment, labLine, PHONE_NIGHT, revealOpen, type Condition, type LabLine, type Season } from "./lab"
import { experimentDay, labDate, morningOpen, morningTime, seasonRunning } from "./lab-day"
import { parseBoard, timing, type OpenBoard, type OpenLine } from "./open-challenge"
import { periodRange, type SharePeriod, type ShareHabit } from "./share"
import type { DayFeeling } from "./insights"
import { bridgesFor, habitStreak, weekStart } from "./streaks"
import { evaluateAchievements, statsFromRow } from "./achievements"
import { getActionLocale } from "@/i18n/server"

import { RENDER_SESSION_TIMEOUT_MS, sessionGate, sessionState, type SessionState } from "./session-check"
import { GUEST_DAYS, guestDeletion, localDay, type Journey } from "./journey"
import { addDays, dayOf, diffDays, DEFAULT_TIMEZONE, isValidTimezone, logicalToday, parseDayStart, TIMEZONE_COOKIE, type DayStart, type ISODate } from "./dates"
import { createClient, createPublicClient } from "./supabase/server"
import type { AchievementStats } from "./achievements"
import type { Tables } from "./supabase/database.types"

export type Profile = Tables<"profiles">
export type Habit = Pick<Tables<"habits">, "id" | "name" | "description" | "color" | "position" | "target_per_week" | "created_at" | "mini_label" | "cue" | "graduated_at" | "is_private"> & {
  /** own reminder time "HH:MM" (owner only) */
  remind_at?: string | null
  /** optional steps in order (owner only) */
  steps?: { id: string; title: string }[]
  /** the day it was created in the owner's days (created_at is UTC); read it with createdOnOf() */
  created_on?: ISODate
}
export type HabitLog = Pick<Tables<"habit_logs">, "habit_id" | "log_date"> & { is_mini?: boolean }

/** How far back the dashboard and public profile look. */
export { HISTORY_DAYS } from "./history"
import { HISTORY_DAYS } from "./history"

const PAGE = 1000 // PostgREST default max rows per request

/** All-time totals for achievements (computed in Postgres, RLS applies). */
async function achievementStats(
  supabase: Awaited<ReturnType<typeof createClient>> | ReturnType<typeof createPublicClient>,
  userId: string
): Promise<AchievementStats> {
  const { data } = await supabase.rpc("achievement_stats", { p_user: userId })
  return statsFromRow(data?.[0])
}

/** The verified JWT claims of this request (one check per request), or null. */
const getClaims = cache(async () => {
  await connection() // JWT expiry check uses the current time → request-time only
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return data?.claims ?? null
})

/**
 * The viewer's "today": their time zone (cookie set by <TimezoneSync />) and
 * their day-start hour (auth metadata, see DayStart). The one place the
 * server decides what day it is.
 */
export async function getToday(): Promise<{ today: ISODate; timeZone: string; dayStart: DayStart }> {
  await connection() // "today" depends on the current time → request-time only
  const [jar, claims] = await Promise.all([cookies(), getClaims()])
  const tz = jar.get(TIMEZONE_COOKIE)?.value
  const timeZone = isValidTimezone(tz) ? tz : DEFAULT_TIMEZONE
  const meta = claims?.user_metadata as Record<string, unknown> | undefined
  const dayStart = parseDayStart(meta?.day_start)
  return { today: logicalToday(timeZone, dayStart), timeZone, dayStart }
}

/**
 * Is this request's session still alive in Supabase — not just a validly signed token? Asked once
 * per request (render or action), from the server next to Supabase: asked in the proxy, near the
 * visitor and half a world away, it cost every page ~0.5 s.
 */
export const liveSession = cache(async (): Promise<SessionState> => {
  await connection()
  const supabase = await createClient()
  const token = (await supabase.auth.getSession()).data.session?.access_token
  if (!token) return "unknown"
  return sessionState(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, token, {
    timeoutMs: RENDER_SESSION_TIMEOUT_MS,
  })
})

/**
 * Signed-in user or null: the token's signature (getClaims), and Supabase confirming the session
 * still exists — one that ended elsewhere (a password reset signs out every other device) is
 * nobody. Everything that reads or writes a person's data goes through here, so nothing of theirs
 * is loaded, sent or changed for an ended session (the answer comes before any query). Only
 * Supabase's explicit "ended" counts: a 429, a 5xx or a timeout keeps the person signed in.
 */
export async function getCurrentUser() {
  const claims = await getClaims()
  if (!claims?.sub) return null
  if (sessionGate(await liveSession()) === "end") return null
  // a guest: the no-sign-up demo (Supabase anonymous sign-in) — private, no social features
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null, isGuest: claims.is_anonymous === true }
}

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) {
    // an ended session still has its cookies (a page can't clear them, and the proxy, seeing a
    // signed token, would send /login back here): /auth/ended clears them and goes to sign-in
    if ((await getClaims())?.sub) redirect(`/auth/ended?locale=${await getActionLocale()}`)
    redirect("/login")
  }
  return user
}

export async function getMyProfile(): Promise<Profile> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single()
  if (error || !data) throw new Error("Profile not found")
  return data
}

type LogQuery = (from: number, to: number) => PromiseLike<{ data: HabitLog[] | null; error: unknown }>

async function fetchAllLogs(query: LogQuery): Promise<HabitLog[]> {
  const rows: HabitLog[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) return rows
  }
}

/** `gift`: made with a spare repair from an invite — it doesn't use up the monthly one. */
export type Repair = { habit_id: string; day: ISODate; gift: boolean }
export type Pause = { id: string; start_date: ISODate; end_date: ISODate; reason: PauseReason }

/** Repaired days and vacation ranges of a user (RLS: own, or a public profile's). */
async function bridgesData(supabase: Awaited<ReturnType<typeof createClient>> | ReturnType<typeof createPublicClient>, userId: string, since: ISODate) {
  const [{ data: repairs }, { data: pauses }] = await Promise.all([
    supabase.from("habit_repairs").select("habit_id, day, gift").eq("user_id", userId).gte("day", since),
    supabase.from("pauses").select("id, start_date, end_date, reason").eq("user_id", userId).gte("end_date", since).order("start_date"),
  ])
  return { repairs: (repairs ?? []) as Repair[], pauses: (pauses ?? []) as Pause[] }
}

export async function getDashboardData() {
  const user = await requireUser()
  const [{ today, timeZone, dayStart }, supabase] = await Promise.all([getToday(), createClient()])
  const since = addDays(today, -(HISTORY_DAYS - 1))

  // one wave: every query only needs the user and the date range
  const [habitsRes, logs, profileRes, archivedCount, notesRes, stats, { repairs, pauses }, { data: strengthRows }, { data: moodRows }, { count: spareRepairs }] = await Promise.all([
    supabase
      .from("habits")
      .select("id, name, description, color, position, target_per_week, created_at, mini_label, cue, graduated_at, is_private, habit_reminders(remind_at), habit_steps(id, title, position)")
      .eq("user_id", user.id) // RLS also exposes other users' *public* habits
      .is("archived_at", null)
      .order("position")
      .order("created_at")
      .order("position", { referencedTable: "habit_steps" }),
    fetchAllLogs((from, to) =>
      supabase
        .from("habit_logs")
        .select("habit_id, log_date, is_mini")
        .eq("user_id", user.id)
        .gte("log_date", since)
        .order("log_date")
        .range(from, to)
    ),
    supabase.from("profiles").select("username, display_name, is_public, created_at").eq("id", user.id).single(),
    getArchivedCount(user.id),
    supabase.from("habit_notes").select("habit_id, note").eq("user_id", user.id).eq("log_date", today),
    achievementStats(supabase, user.id),
    bridgesData(supabase, user.id, since),
    supabase.from("habit_strength").select("habit_id, week_start, score").eq("user_id", user.id).gte("week_start", addDays(today, -7 * 10)).order("week_start", { ascending: false }),
    supabase.from("daily_moods").select("day, mood, energy").eq("user_id", user.id).gte("day", addDays(today, -90)),
    // spare streak repairs from accepted invites (growth plan 3.3)
    supabase.from("streak_gifts").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("used_at", null),
  ])
  if (habitsRes.error) throw habitsRes.error
  // which steps are ticked today (steps exist only on some habits)
  const { data: stepLogRows } = habitsRes.data.some((h) => h.habit_steps.length)
    ? await supabase.from("habit_step_logs").select("habit_id, step_id").eq("user_id", user.id).eq("log_date", today)
    : { data: [] }
  const todaySteps: Record<string, string[]> = {}
  for (const r of stepLogRows ?? []) (todaySteps[r.habit_id] ??= []).push(r.step_id)
  // weekly self-reports per habit, newest first
  const strength: Record<string, { week: ISODate; score: number }[]> = {}
  for (const r of strengthRows ?? []) (strength[r.habit_id] ??= []).push({ week: r.week_start as ISODate, score: r.score })
  const feelings = Object.fromEntries((moodRows ?? []).map((m) => [m.day, { mood: m.mood, energy: m.energy }])) as Record<ISODate, DayFeeling>

  return {
    user,
    profile: profileRes.data,
    habits: habitsRes.data.map(({ habit_reminders, habit_steps, ...h }): Habit => ({
      ...h,
      created_on: dayOf(h.created_at, timeZone, dayStart),
      remind_at: habit_reminders?.remind_at.slice(0, 5) ?? null,
      steps: habit_steps.map(({ id, title }) => ({ id, title })),
    })),
    todaySteps,
    logs,
    today,
    timeZone,
    archivedCount,
    stats,
    repairs,
    pauses,
    strength,
    feelings,
    spareRepairs: spareRepairs ?? 0,
    todayNotes: Object.fromEntries((notesRes.data ?? []).map((n) => [n.habit_id, n.note])) as Record<string, string>,
  }
}

/**
 * Public profile data. Uses the anon client, so RLS only returns rows of
 * profiles with is_public = true. Cached on the server for a few minutes and
 * invalidated with updateTag(`profile:<username>`) when the owner changes it.
 */
export async function getPublicProfile(username: string) {
  "use cache"
  cacheTag(`profile:${username}`)
  cacheLife("minutes")

  const supabase = createPublicClient()
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, bio, avatar_url, created_at, banner, banner_url, accent, avatar_frame, status, pronouns, links, showcase, featured_habit_id"
    )
    .eq("username", username)
    .maybeSingle()
  if (!profile) return null

  // a little extra history so any viewer timezone is covered
  const since = addDays(new Date().toISOString().slice(0, 10), -(HISTORY_DAYS + 1))
  const [habitsRes, logs, stats, { repairs, pauses }] = await Promise.all([
    supabase
      .from("habits")
      .select("id, name, description, color, position, target_per_week, created_at")
      .eq("user_id", profile.id)
      .is("archived_at", null)
      .order("position")
      .order("created_at"),
    fetchAllLogs((from, to) =>
      supabase
        .from("habit_logs")
        .select("habit_id, log_date")
        .eq("user_id", profile.id)
        .gte("log_date", since)
        .order("log_date")
        .range(from, to)
    ),
    achievementStats(supabase, profile.id),
    bridgesData(supabase, profile.id, since),
  ])
  return { profile, habits: habitsRes.data ?? [], logs, stats, repairs, pauses }
}

export type ArchivedHabit = Habit & { archived_at: string; checkIns: number }

/** The user's archived habits, newest first, with their total check-ins. */
export async function getArchivedHabits(): Promise<ArchivedHabit[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("habits")
    .select("id, name, description, color, position, target_per_week, created_at, mini_label, cue, graduated_at, is_private, archived_at, habit_logs(count)")
    .eq("user_id", user.id)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false })
  if (error) throw error
  return data.map(({ habit_logs, archived_at, ...h }) => ({
    ...h,
    archived_at: archived_at!,
    checkIns: habit_logs[0]?.count ?? 0,
  }))
}

/** How many habits are archived (for the dashboard link). */
export async function getArchivedCount(userId: string): Promise<number> {
  const supabase = await createClient()
  const { count } = await supabase
    .from("habits")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .not("archived_at", "is", null)
  return count ?? 0
}

/** One of the user's own habits (active or archived) with a year of history. */
export async function getHabitDetail(id: string) {
  const user = await requireUser()
  const [{ today, timeZone, dayStart }, supabase] = await Promise.all([getToday(), createClient()])
  const since = addDays(today, -370)

  // one wave: every query is scoped to the user, so nothing leaks if the habit isn't theirs
  const [{ data: row }, logs, { data: notes }, { repairs, pauses }, { data: strengthRows }, { data: moodRows }, { count: spareRepairs }, { data: stepLogRows }] = await Promise.all([
    supabase
      .from("habits")
      .select("id, name, description, color, position, target_per_week, created_at, mini_label, cue, graduated_at, is_private, archived_at, habit_reminders(remind_at), habit_steps(id, title, position)")
      .eq("id", id)
      .eq("user_id", user.id)
      .order("position", { referencedTable: "habit_steps" })
      .maybeSingle(),
    fetchAllLogs((from, to) =>
      supabase
        .from("habit_logs")
        .select("habit_id, log_date, is_mini")
        .eq("habit_id", id)
        .eq("user_id", user.id)
        .gte("log_date", since)
        .order("log_date")
        .range(from, to)
    ),
    supabase.from("habit_notes").select("log_date, note").eq("habit_id", id).eq("user_id", user.id),
    bridgesData(supabase, user.id, since),
    supabase
      .from("habit_strength")
      .select("week_start, score")
      .eq("habit_id", id)
      .eq("user_id", user.id)
      .order("week_start", { ascending: false })
      .limit(12),
    // ratings for the "how you felt" comparison (12 weeks + the next-day pairs)
    supabase.from("daily_moods").select("day, mood, energy").eq("user_id", user.id).gte("day", addDays(today, -86)),
    // what moved here from Today's card: spare repairs (from invites) and today's ticked steps
    supabase.from("streak_gifts").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("used_at", null),
    supabase.from("habit_step_logs").select("step_id").eq("user_id", user.id).eq("habit_id", id).eq("log_date", today),
  ])
  if (!row) return null
  const { habit_reminders, habit_steps, ...rest } = row
  const habit = {
    ...rest,
    created_on: dayOf(rest.created_at, timeZone, dayStart),
    remind_at: habit_reminders?.remind_at.slice(0, 5) ?? null,
    steps: habit_steps.map(({ id, title }) => ({ id, title })),
  }

  return {
    habit,
    logs,
    today,
    strength: (strengthRows ?? []).map((r) => ({ week: r.week_start as ISODate, score: r.score })),
    repairs: repairs.filter((r) => r.habit_id === id),
    pauses,
    notes: Object.fromEntries((notes ?? []).map((n) => [n.log_date, n.note])),
    feelings: new Map((moodRows ?? []).map((m) => [m.day as ISODate, { mood: m.mood, energy: m.energy }])),
    spareRepairs: spareRepairs ?? 0,
    stepsDone: (stepLogRows ?? []).map((r) => r.step_id as string),
  }
}

export type ReminderSettings = { enabled: boolean; remindAt: string; timezone: string; devices: number }

/** The user's reminder settings (defaults if never saved) and how many devices are subscribed. */
export async function getReminderSettings(): Promise<ReminderSettings> {
  const user = await requireUser()
  const supabase = await createClient()
  const [{ data }, { count }] = await Promise.all([
    supabase.from("reminder_settings").select("enabled, remind_at, timezone").eq("user_id", user.id).maybeSingle(),
    supabase.from("push_subscriptions").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ])
  return {
    enabled: data?.enabled ?? false,
    remindAt: (data?.remind_at ?? "20:00").slice(0, 5),
    timezone: data?.timezone ?? "UTC",
    devices: count ?? 0,
  }
}

export type FeedItem = {
  date: string
  createdAt: string
  habit: { name: string; color: string }
  person: { id: string; username: string; name: string; avatarUrl: string | null }
}

/**
 * People the user follows (only those still public), their check-ins from the
 * last 7 days, and the cheers the user already sent: high fives as
 * "personId:day", today's nudges as person ids.
 */
export async function getFriendsData() {
  const user = await requireUser()
  const [{ today, timeZone }, supabase] = await Promise.all([getToday(), createClient()])

  const { data: follows } = await supabase
    .from("follows")
    .select("following_id, created_at")
    .eq("follower_id", user.id)
    .order("created_at", { ascending: false })
  const ids = (follows ?? []).map((f) => f.following_id)
  if (ids.length === 0)
    return { people: [], feed: [] as FeedItem[], today, timeZone, highFived: new Set<string>(), nudgedToday: new Set<string>(), sharedStreaks: [] }

  // RLS hides profiles that went private, so they simply drop out
  const [{ data: profiles }, { data: logs }, { data: sent }, { data: shared }] = await Promise.all([
    supabase.from("profiles").select("id, username, display_name, avatar_url, status").in("id", ids),
    supabase
      .from("habit_logs")
      .select("log_date, created_at, user_id, habits(name, color)")
      .in("user_id", ids)
      .gte("log_date", addDays(today, -6))
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("cheers").select("to_id, kind, day").eq("from_id", user.id).gte("day", addDays(today, -6)),
    // shared streaks with people who follow back (growth plan 3.2)
    supabase.rpc("shared_streaks", { p_today: today }),
  ])

  const byId = new Map((profiles ?? []).map((p) => [p.id, p]))
  const people = ids.flatMap((id) => {
    const p = byId.get(id)
    return p ? [{ id: p.id, username: p.username, name: p.display_name || p.username, avatarUrl: p.avatar_url, status: p.status }] : []
  })
  const feed: FeedItem[] = (logs ?? []).flatMap((l) => {
    const p = byId.get(l.user_id)
    // habits(...) is null for archived habits (not public)
    if (!p || !l.habits) return []
    return [
      {
        date: l.log_date,
        createdAt: l.created_at,
        habit: { name: l.habits.name, color: l.habits.color },
        person: { id: p.id, username: p.username, name: p.display_name || p.username, avatarUrl: p.avatar_url },
      },
    ]
  })
  const highFived = new Set((sent ?? []).filter((c) => c.kind === "high_five").map((c) => `${c.to_id}:${c.day}`))
  // up to five, longest first; only people still in the list (public, followed)
  const sharedStreaks = (shared ?? [])
    .flatMap((r) => {
      const person = people.find((p) => p.id === r.friend_id)
      return person ? [{ person, streak: r.streak, meToday: r.me_today, friendToday: r.friend_today }] : []
    })
    .sort((a, b) => b.streak - a.streak)
    .slice(0, 5)
  const nudgedToday = new Set((sent ?? []).filter((c) => c.kind === "nudge" && c.day === today).map((c) => c.to_id))
  return { people, feed, today, timeZone, highFived, nudgedToday, sharedStreaks }
}

/** Who gave the user a high five or a nudge in the last day and a half (names, newest first, no repeats). */
export async function getRecentCheers(): Promise<{ highFives: string[]; nudges: string[] }> {
  // the session first: it makes the render dynamic before the client touches the clock
  await requireUser()
  const supabase = await createClient()
  const { data } = await supabase.rpc("my_recent_cheers")
  const names = (kind: string) => [...new Set((data ?? []).filter((c) => c.kind === kind).map((c) => c.from_name))]
  return { highFives: names("high_five"), nudges: names("nudge") }
}

/** Follow state between the viewer and a profile, plus public counters. */
export async function getFollowInfo(profileId: string) {
  const [user, supabase] = await Promise.all([getCurrentUser(), createClient()])
  const [{ data: counts }, { data: row }] = await Promise.all([
    supabase.rpc("follow_counts", { p_profile: profileId }),
    user
      ? supabase.from("follows").select("following_id").eq("follower_id", user.id).eq("following_id", profileId).maybeSingle()
      : Promise.resolve({ data: null }),
  ])
  return {
    signedIn: Boolean(user),
    isSelf: user?.id === profileId,
    following: Boolean(row),
    followers: Number(counts?.[0]?.followers ?? 0),
    followingCount: Number(counts?.[0]?.following ?? 0),
  }
}

/** The viewer's pacts (pending and active) with partner details. */
export async function getPacts(): Promise<Pact[]> {
  const user = await requireUser()
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const [{ data, error }, { data: proofs }, { data: lockedIds }] = await Promise.all([
    supabase.rpc("my_pacts"),
    // RLS returns my proofs and the partner's only if I've checked in that day
    // yesterday too: a partner in another time zone may still be on "yesterday"
    supabase
      .from("pact_proofs")
      .select("pact_id, user_id, note, photo_path, day")
      .gte("day", addDays(today, -1))
      .order("day", { ascending: false }),
    supabase.rpc("pacts_with_partner_proof", { p_day: addDays(today, -1) }),
  ])
  if (error) throw new Error(error.message)

  // short-lived links for the private photos we're allowed to see
  const paths = (proofs ?? []).flatMap((p) => (p.photo_path ? [p.photo_path] : []))
  const signed = paths.length ? (await supabase.storage.from("proofs").createSignedUrls(paths, 60 * 60)).data ?? [] : []
  const urlOf = new Map(signed.flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])))
  const toProof = (p: { note: string | null; photo_path: string | null }): PactProof => ({
    note: p.note,
    photoUrl: p.photo_path ? (urlOf.get(p.photo_path) ?? null) : null,
  })
  const partnerHasProof = new Set(lockedIds ?? [])

  return (data ?? []).map((r) => {
    // newest first: my proof for today, the partner's latest (today or yesterday)
    const mine = proofs?.find((p) => p.pact_id === r.id && p.user_id === user.id && p.day === today)
    const theirs = proofs?.find((p) => p.pact_id === r.id && p.user_id !== user.id)
    return {
      id: r.id,
      status: r.status === "active" ? "active" : "pending",
      iInvited: r.i_invited,
      partner: { username: r.partner_username, name: r.partner_name, avatarUrl: r.partner_avatar },
      myHabit: r.my_habit_id && r.my_habit_name ? { id: r.my_habit_id, name: r.my_habit_name } : null,
      partnerHabit: r.partner_habit_name ? { name: r.partner_habit_name, color: r.partner_habit_color ?? "emerald" } : null,
      partnerDates: (r.partner_dates ?? []) as ISODate[],
      pausedDays: (r.paused_days ?? []) as ISODate[],
      proofs: {
        mine: mine ? toProof(mine) : null,
        partner: theirs ? toProof(theirs) : null,
        partnerLocked: !theirs && partnerHasProof.has(r.id),
      },
    }
  })
}

/** The viewer's active habits, for pickers. */
/**
 * My check-ins on the habits I've put into pacts (for the shared streaks on Friends, where pacts
 * live now): habit id → days, the last ~13 months. Nothing when there are no pacts.
 */
export async function getPactCheckins(habitIds: string[]): Promise<Record<string, string[]>> {
  if (habitIds.length === 0) return {}
  const user = await requireUser()
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const logs = await fetchAllLogs((from, to) =>
    supabase
      .from("habit_logs")
      .select("habit_id, log_date")
      .eq("user_id", user.id)
      .in("habit_id", habitIds)
      .gte("log_date", addDays(today, -400))
      .order("log_date")
      .range(from, to)
  )
  const out: Record<string, string[]> = {}
  for (const l of logs) (out[l.habit_id] ??= []).push(l.log_date)
  return out
}

export async function getMyHabitChoices() {
  const user = await requireUser()
  const supabase = await createClient()
  const { data } = await supabase
    .from("habits")
    .select("id, name, color")
    .eq("user_id", user.id)
    .is("archived_at", null)
    .order("position")
  return data ?? []
}

export type LeaderboardRow = {
  username: string
  name: string
  avatarUrl: string | null
  checkins: number
  activeDays: number
  score: number
}

/** Top public profiles over the last 30 days (cached for a few minutes). */
export async function getLeaderboard(): Promise<LeaderboardRow[]> {
  "use cache"
  cacheTag("leaderboard")
  cacheLife("minutes")
  const { data, error } = await createPublicClient().rpc("leaderboard", { p_limit: 50 })
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => ({
    username: r.username,
    name: r.display_name || r.username,
    avatarUrl: r.avatar_url,
    checkins: r.checkins_30,
    activeDays: r.active_days_30,
    score: r.score,
  }))
}

/** Public profiles matching a name or @username (excluding the viewer), with follow state. */
export async function searchPeople(query: string) {
  const user = await requireUser()
  // keep letters, digits, spaces, "_", "-", "." — nothing that could change the filter syntax
  const q = query.replace(/^@/, "").replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, 40)
  if (q.length < 2) return []
  // "_" stays a one-character wildcard in ILIKE — harmless, it only widens the match
  const like = `*${q}*`
  const supabase = await createClient()
  const [{ data: people }, { data: follows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url, bio")
      .eq("is_public", true)
      .neq("id", user.id)
      .or(`username.ilike."${like}",display_name.ilike."${like}"`)
      .order("username")
      .limit(10),
    supabase.from("follows").select("following_id").eq("follower_id", user.id),
  ])
  const following = new Set((follows ?? []).map((f) => f.following_id))
  return (people ?? []).map((p) => ({
    id: p.id,
    username: p.username,
    name: p.display_name || p.username,
    avatarUrl: p.avatar_url,
    bio: p.bio,
    following: following.has(p.id),
  }))
}

/** The viewer's current or upcoming vacation, if any. */
export async function getActivePause(): Promise<(Pause & { today: ISODate }) | { today: ISODate }> {
  const user = await requireUser()
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const { data } = await supabase
    .from("pauses")
    .select("id, start_date, end_date, reason")
    .eq("user_id", user.id)
    .gte("end_date", today)
    .order("start_date")
    .limit(1)
    .maybeSingle()
  return data ? { ...(data as Pause), today } : { today }
}

/** Everything the share card needs for the signed-in user (null when signed out). */
export async function getShareData(period: SharePeriod) {
  const user = await getCurrentUser()
  if (!user) return null
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const { start } = periodRange(period, today)
  const since = [start, addDays(today, -400)].sort()[0] as ISODate

  const [{ data: profile }, { data: habits }, logs, { repairs, pauses }] = await Promise.all([
    supabase.from("profiles").select("username, display_name").eq("id", user.id).single(),
    supabase
      .from("habits")
      .select("id, name, color, target_per_week")
      .eq("user_id", user.id)
      .is("archived_at", null)
      .order("position"),
    fetchAllLogs((from, to) =>
      supabase
        .from("habit_logs")
        .select("habit_id, log_date")
        .eq("user_id", user.id)
        .gte("log_date", since)
        .order("log_date")
        .range(from, to)
    ),
    bridgesData(supabase, user.id, since),
  ])
  const byHabit = new Map<string, Set<ISODate>>()
  for (const l of logs) byHabit.set(l.habit_id, (byHabit.get(l.habit_id) ?? new Set()).add(l.log_date as ISODate))
  const shareHabits: ShareHabit[] = (habits ?? []).map((h) => ({
    id: h.id,
    name: h.name,
    color: h.color,
    target: h.target_per_week,
    done: byHabit.get(h.id) ?? new Set(),
    bridges: bridgesFor(h.id, repairs, pauses),
  }))
  return { today, name: profile?.display_name || `@${profile?.username ?? "me"}`, habits: shareHabits }
}

/** The viewer's challenges (active, upcoming and finished in the last week) with standings. */
export async function getChallenges(): Promise<Challenge[]> {
  await requireUser()
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const { data, error } = await supabase.rpc("my_challenges", { p_today: today })
  if (error) throw new Error(error.message)
  return buildChallenges(data ?? [], today)
}

/** For "Profile look" in Settings: earned badges and habits with their current streak. */
export async function getAppearanceData() {
  const user = await requireUser()
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const since = addDays(today, -400)
  const [stats, { data: habits }, logs, { repairs, pauses }, { data: rewards }] = await Promise.all([
    achievementStats(supabase, user.id),
    supabase.from("habits").select("id, name, color, target_per_week").eq("user_id", user.id).is("archived_at", null).order("position"),
    fetchAllLogs((from, to) =>
      supabase.from("habit_logs").select("habit_id, log_date").eq("user_id", user.id).gte("log_date", since).order("log_date").range(from, to)
    ),
    bridgesData(supabase, user.id, since),
    supabase.from("profile_rewards").select("item").eq("user_id", user.id),
  ])
  const byHabit = new Map<string, Set<ISODate>>()
  for (const l of logs) byHabit.set(l.habit_id, (byHabit.get(l.habit_id) ?? new Set()).add(l.log_date as ISODate))
  return {
    userId: user.id,
    /** surprise rewards this person has (banner:… / accent:…) */
    rewards: (rewards ?? []).map((r) => r.item),
    earned: evaluateAchievements(stats).filter((a) => a.earned).map((a) => a.id),
    habits: (habits ?? []).map((h) => ({
      id: h.id,
      name: h.name,
      color: h.color,
      streak: habitStreak(byHabit.get(h.id) ?? new Set(), today, h.target_per_week, bridgesFor(h.id, repairs, pauses)),
    })),
  }
}

/** This week's AI letter, if one was written. */
export async function getWeeklyLetter() {
  const user = await requireUser()
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const { data } = await supabase
    .from("weekly_letters")
    .select("body, created_at")
    .eq("user_id", user.id)
    .eq("week_start", weekStart(today))
    .maybeSingle()
  return data
}

/**
 * Year in review (growth plan 2.1). The recap year is the current one, and
 * still the previous one during the first half of January.
 */
export async function getWrappedData() {
  const user = await requireUser()
  const [{ today, timeZone }, supabase] = await Promise.all([getToday(), createClient()])
  const thisYear = Number(today.slice(0, 4))
  const year = today.slice(5) <= "01-15" ? thisYear - 1 : thisYear
  const start = `${year}-01-01` as ISODate
  const end = `${year}-12-31` as ISODate

  const [{ data: habits }, logs, { repairs, pauses }, { data: profile }] = await Promise.all([
    supabase.from("habits").select("id, name, color, target_per_week").eq("user_id", user.id).order("position"),
    fetchAllRows<{ habit_id: string; log_date: string; created_at: string }>((from, to) =>
      supabase
        .from("habit_logs")
        .select("habit_id, log_date, created_at")
        .eq("user_id", user.id)
        .gte("log_date", start)
        .lte("log_date", end)
        .order("log_date")
        .range(from, to)
    ),
    bridgesData(supabase, user.id, start),
    supabase.from("profiles").select("username, is_public").eq("id", user.id).single(),
  ])

  // local hour of each check-in (early bird / night owl)
  const hourFmt = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" })
  const hours = logs.map((l) => Number(hourFmt.format(new Date(l.created_at))))
  const byHabit = new Map<string, ISODate[]>()
  for (const l of logs) byHabit.set(l.habit_id, [...(byHabit.get(l.habit_id) ?? []), l.log_date as ISODate])

  return {
    year,
    today,
    username: profile?.username ?? null,
    isPublic: Boolean(profile?.is_public),
    hours,
    habits: (habits ?? []).map((h) => ({
      id: h.id,
      name: h.name,
      color: h.color,
      target: h.target_per_week,
      done: byHabit.get(h.id) ?? [],
      bridges: [...bridgesFor(h.id, repairs, pauses)],
    })),
  }
}

async function fetchAllRows<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) return rows
  }
}

export type OpenChallengeView = {
  today: ISODate
  board: OpenBoard
  /** null: signed out */
  viewer: null | {
    isGuest: boolean
    /** my habit in this challenge and its check-in days inside it */
    entry: { habit: { name: string; color: string } | null; done: ISODate[] } | null
    /** daily habits I could join with */
    dailyHabits: { id: string; name: string; color: string }[]
  }
}

/** An open challenge's page: the board for everyone, my part when signed in. */
export async function getOpenChallenge(slug: string): Promise<OpenChallengeView | null> {
  const user = await getCurrentUser() // the session first (it's what makes the page request-time)
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const { data: raw } = await supabase.rpc("public_challenge_board", { p_slug: slug, p_today: today })
  const board = parseBoard(raw, today)
  if (!board) return null
  if (!user) return { today, board, viewer: null }
  if (user.isGuest) return { today, board, viewer: { isGuest: true, entry: null, dailyHabits: [] } }

  const [{ data: habits }, membership] = await Promise.all([
    supabase.from("habits").select("id, name, color").eq("user_id", user.id).eq("target_per_week", 7).is("archived_at", null).order("position"),
    // the board always includes my own row, so it already says whether I'm in
    board.me
      ? supabase
          .from("challenges")
          .select("id")
          .eq("slug", slug)
          .single()
          .then(({ data: c }) =>
            c ? supabase.from("challenge_members").select("habit_id").eq("challenge_id", c.id).eq("user_id", user.id).maybeSingle() : null
          )
      : null,
  ])
  let entry: NonNullable<OpenChallengeView["viewer"]>["entry"] = null
  if (board.me) {
    const habitId = membership?.data?.habit_id ?? null
    const [{ data: habit }, { data: logs }] = habitId
      ? await Promise.all([
          supabase.from("habits").select("name, color").eq("id", habitId).maybeSingle(),
          supabase.from("habit_logs").select("log_date").eq("habit_id", habitId).gte("log_date", board.start).lte("log_date", board.end),
        ])
      : [{ data: null }, { data: [] }]
    entry = { habit: habit ?? null, done: (logs ?? []).map((l) => l.log_date as ISODate) }
  }
  return { today, board, viewer: { isGuest: false, entry, dailyHabits: habits ?? [] } }
}

/**
 * The dashboard line: dates, whether I'm in, my day count. Cheap on purpose —
 * every Today screen asks; the ranked board (it scores every member) stays on
 * the challenge page.
 */
export async function getOpenChallengeLine(slug: string): Promise<OpenLine | null> {
  const user = await requireUser()
  if (user.isGuest) return null
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const { data: c } = await supabase.from("challenges").select("id, start_date, end_date").eq("slug", slug).eq("is_public", true).maybeSingle()
  if (!c) return null
  const t = timing(c.start_date as ISODate, c.end_date as ISODate, today)
  const { data: me } = await supabase.from("challenge_members").select("habit_id").eq("challenge_id", c.id).eq("user_id", user.id).maybeSingle()
  if (!me) return { ...t, joined: false, days: 0 }
  const { count } =
    me.habit_id && t.phase !== "upcoming"
      ? await supabase
          .from("habit_logs")
          .select("log_date", { count: "exact", head: true })
          .eq("habit_id", me.habit_id)
          .gte("log_date", t.start)
          .lte("log_date", today < t.end ? today : t.end)
      : { count: 0 }
  return { ...t, joined: true, days: count ?? 0 }
}

type ExperimentRow = {
  id: string
  protocol: string
  seed: string
  joined_on: string
  season_start: string
  season_end: string
  outcome: string
  outcome_lag: number
  block_days: number
  decision: string | null
}
const EXPERIMENT_COLUMNS = "id, protocol, seed, joined_on, season_start, season_end, outcome, outcome_lag, block_days, decision"

const seasonOf = (e: ExperimentRow): Season => ({
  slug: e.protocol,
  start: e.season_start as ISODate,
  end: e.season_end as ISODate,
  outcome: e.outcome as Season["outcome"],
  outcomeLag: e.outcome_lag as Season["outcomeLag"],
  blockDays: e.block_days,
})

/** The last day an experiment still holds the person: its last morning (one at a time). */
const holdsUntil = (e: ExperimentRow) => addDays(e.season_end as ISODate, e.outcome_lag)

export type LabMe = {
  id: string
  seed: string
  joinedOn: ISODate
  /** my season, as stored on my experiment row when I joined */
  season: Season
  /** keep / drop / repeat, once decided */
  decision: "keep" | "drop" | "repeat" | null
  /** "did it happen?" per night */
  followed: Map<ISODate, boolean>
  /** mood/energy ratings from the season (for the pairing and the reveal) */
  ratings: Map<ISODate, { mood: number | null; energy: number | null }>
  /** the evening push carries tonight's condition — only if reminders are on */
  remindersOn: boolean
  /**
   * The date this run's screens use now (lib/lab-day.ts): while the season runs, before 05:00
   * it is still last night's. Habits keep the ordinary today.
   */
  day: ISODate
  /** the morning rating: closed before 05:00 (or a later day start) while the season runs */
  morning: { open: boolean; time: string }
}

/** The clocks of one request: the ordinary today and the experiment's date (lib/lab-day.ts). */
type LabClock = { today: ISODate; labDay: ISODate; morningOpen: boolean; morningTime: string }
const labClock = ({ today, timeZone, dayStart }: { today: ISODate; timeZone: string; dayStart: DayStart }): LabClock => ({
  today,
  labDay: labDate(timeZone, dayStart),
  morningOpen: morningOpen(timeZone, dayStart),
  morningTime: morningTime(dayStart),
})

export type LabView = {
  today: ISODate
  members: number
  /** null: signed out */
  viewer: null | {
    isGuest: boolean
    /** my latest run of this protocol, if any */
    me: LabMe | null
    /** another experiment that holds me now (one at a time): its protocol and last morning */
    other: { slug: string; until: ISODate } | null
  }
}

async function loadMe(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, e: ExperimentRow, clock: LabClock): Promise<LabMe> {
  const [{ data: nights }, { data: moods }, { data: reminders }] = await Promise.all([
    supabase.from("experiment_nights").select("night, followed").eq("experiment_id", e.id),
    supabase.from("daily_moods").select("day, mood, energy").eq("user_id", userId).gte("day", e.season_start).lte("day", holdsUntil(e)),
    supabase.from("reminder_settings").select("enabled").eq("user_id", userId).maybeSingle(),
  ])
  const season = seasonOf(e)
  const joinedOn = e.joined_on as ISODate
  const running = seasonRunning(season, clock.today, clock.labDay)
  return {
    id: e.id,
    seed: e.seed,
    joinedOn,
    season,
    decision: (e.decision as LabMe["decision"]) ?? null,
    followed: new Map((nights ?? []).map((n) => [n.night as ISODate, n.followed])),
    ratings: new Map((moods ?? []).map((m) => [m.day as ISODate, { mood: m.mood, energy: m.energy }])),
    remindersOn: reminders?.enabled === true,
    day: experimentDay({ season, joinedOn }, clock.today, clock.labDay),
    morning: { open: !running || clock.morningOpen, time: clock.morningTime },
  }
}

/** An experiment page: the count for everyone, my latest run of it and anything blocking a new one. */
export const getLab = cache(async (slug: string): Promise<LabView | null> => {
  const p = anyProtocol(slug)
  if (!p) return null
  const user = await getCurrentUser() // the session first (it's what makes the page request-time)
  const [clockToday, supabase] = await Promise.all([getToday(), createClient()])
  const { today } = clockToday
  const { data: members } = await supabase.rpc("protocol_members", { p_slug: p.slug })
  if (!user) return { today, members: members ?? 0, viewer: null }
  if (user.isGuest) return { today, members: members ?? 0, viewer: { isGuest: true, me: null, other: null } }

  const { data: rows } = await supabase
    .from("experiments")
    .select(EXPERIMENT_COLUMNS)
    .eq("user_id", user.id)
    .order("season_start", { ascending: false })
    .limit(20)
  const mine = (rows ?? []).find((e) => e.protocol === p.slug)
  const holding = (rows ?? []).find((e) => e.protocol !== p.slug && holdsUntil(e) >= today)
  return {
    today,
    members: members ?? 0,
    viewer: {
      isGuest: false,
      me: mine ? await loadMe(supabase, user.id, mine, labClock(clockToday)) : null,
      other: holding ? { slug: holding.protocol, until: holdsUntil(holding) } : null,
    },
  }
})

/**
 * Invitations waiting for me (a pact, a challenge): Today shows one quiet line for them, since
 * pacts and challenges live in Profile → Friends now. Two counts, nothing else.
 */
export async function getPendingInvites(): Promise<number> {
  const user = await requireUser()
  if (user.isGuest) return 0
  const supabase = await createClient()
  const [{ count: pacts }, { count: challenges }] = await Promise.all([
    supabase.from("pacts").select("id", { count: "exact", head: true }).eq("invitee_id", user.id).eq("status", "pending"),
    supabase.from("challenge_members").select("challenge_id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "invited"),
  ])
  return (pacts ?? 0) + (challenges ?? 0)
}

/** My achievement stats (Profile shows the badges now, not Progress). */
export async function getDashboardStats() {
  const user = await requireUser()
  return achievementStats(await createClient(), user.id)
}

/** One of my experiments for the Experiments section: the protocol, my run of it and where it stands. */
export type MyExperiment = { slug: string; me: LabMe; holdsUntil: ISODate }

/**
 * The Experiments section: the run that holds me now (one at a time: running, about to
 * start or waiting for its last morning) and the finished ones, newest first. A guest has
 * none (guests can't join; they see what's on offer).
 */
export async function getMyExperiments(): Promise<{
  today: ISODate
  isGuest: boolean
  current: MyExperiment | null
  past: MyExperiment[]
  /** when a run whose result is already open still holds me: the first day another one can start */
  nextFrom: ISODate | null
}> {
  const user = await requireUser()
  if (user.isGuest) return { today: (await getToday()).today, isGuest: true, current: null, past: [], nextFrom: null }
  const [clockToday, supabase] = await Promise.all([getToday(), createClient()])
  const { today } = clockToday
  const clock = labClock(clockToday)
  const { data: rows } = await supabase
    .from("experiments")
    .select(EXPERIMENT_COLUMNS)
    .eq("user_id", user.id)
    .order("season_start", { ascending: false })
    .limit(12)
  const known = (rows ?? []).filter((e) => anyProtocol(e.protocol))
  const all = await Promise.all(known.map(async (e) => ({ slug: e.protocol, me: await loadMe(supabase, user.id, e, clock), holdsUntil: holdsUntil(e) })))
  // by the run's own date: until 05:00 on the day after the last morning it still holds me
  const holding = all.find((x) => x.holdsUntil >= x.me.day) ?? null
  // its result is open (the last morning is rated, e.g. on 1 February): it goes with the results,
  // though it holds me until that day is over — the database starts the next season the day after
  const revealed = holding && revealOpen(holding.me.season, holding.me.ratings, holding.me.day) ? holding : null
  const current = revealed ? null : holding
  return {
    today,
    isGuest: false,
    current,
    past: all.filter((x) => x === revealed || (x !== holding && x.holdsUntil < x.me.day)),
    nextFrom: revealed ? addDays(revealed.holdsUntil, 1) : null,
  }
}

/**
 * The experiment line on Today (plain data for the client): my current
 * experiment of any protocol (or its result, for two weeks); without one, the
 * invitation to the January pilot while it takes people.
 */
/** Tonight's experiment on Today, with my nights so far (the kind of each, and whether its morning is rated) for the little strip. */
export type TodayLab = {
  line: LabLine
  nights: { condition: Condition; rated: boolean }[]
  total: number
  /** the morning rating: closed before 05:00 (or a later day start) while the season runs */
  morning: { open: boolean; time: string }
}

export async function getTodayLab(): Promise<TodayLab | null> {
  const user = await requireUser()
  if (user.isGuest) return null
  const [clockToday, supabase] = await Promise.all([getToday(), createClient()])
  const { today } = clockToday
  const { data: rows } = await supabase
    .from("experiments")
    .select(EXPERIMENT_COLUMNS)
    .eq("user_id", user.id)
    .order("season_start", { ascending: false })
    .limit(1)
  const latest = rows?.[0]
  const protocol = latest ? anyProtocol(latest.protocol) : null
  if (!(latest && protocol && today <= addDays(holdsUntil(latest), 14))) {
    const invite = labLine(PHONE_NIGHT, today, null)
    return invite ? { line: invite, nights: [], total: 0, morning: { open: true, time: morningTime(clockToday.dayStart) } } : null
  }
  const me = await loadMe(supabase, user.id, latest, labClock(clockToday))
  // the run's own date: before 05:00 the night under way is still last night's
  const line = labLine(protocol, me.day, me)
  if (!line) return null
  const p = me.season
  const nights = assignment(p, me.seed)
    .map((condition, i) => ({ day: addDays(p.start, i), condition }))
    .filter((n) => n.day >= me.joinedOn && n.day < me.day)
    .map((n) => ({ condition: n.condition, rated: me.ratings.get(addDays(n.day, p.outcomeLag))?.[p.outcome] != null }))
  return { line, nights, total: diffDays(p.start, p.end) + 1, morning: me.morning }
}

export async function getLabLine(): Promise<LabLine | null> {
  const user = await requireUser()
  if (user.isGuest) return null
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const { data: rows } = await supabase
    .from("experiments")
    .select(EXPERIMENT_COLUMNS)
    .eq("user_id", user.id)
    .order("season_start", { ascending: false })
    .limit(1)
  const latest = rows?.[0]
  const protocol = latest ? anyProtocol(latest.protocol) : null
  // the line only speaks while a run holds me or for two weeks after (the result):
  // past that, skip the three per-run queries on every Today load
  if (latest && protocol && today <= addDays(holdsUntil(latest), 14)) {
    const me = await loadMe(supabase, user.id, latest, labClock(await getToday()))
    return labLine(protocol, me.day, me)
  }
  return labLine(PHONE_NIGHT, today, null)
}

/** The Lab catalog: which experiment holds me now (one at a time), if any. */
export async function getLabCatalog(): Promise<{ today: ISODate; current: { slug: string; until: ISODate } | null } | null> {
  const user = await getCurrentUser()
  if (!user || user.isGuest) return null
  const [{ today }, supabase] = await Promise.all([getToday(), createClient()])
  const { data: rows } = await supabase
    .from("experiments")
    .select(EXPERIMENT_COLUMNS)
    .eq("user_id", user.id)
    .order("season_start", { ascending: false })
    .limit(1)
  const latest = rows?.[0]
  return { today, current: latest && holdsUntil(latest) >= today ? { slug: latest.protocol, until: holdsUntil(latest) } : null }
}

/**
 * Where a guest is (lib/journey.ts): for the "save your progress" line on every app page.
 * Three small reads, only for guests.
 */
export async function getGuestJourney(userId: string): Promise<{ journey: Journey; deletion: { on: ISODate; capped: boolean } }> {
  const [{ today, timeZone }, supabase] = await Promise.all([getToday(), createClient()])
  const [{ data: profile }, { data: days }, stats, { data: lastCheck }, { data: lastHabit }] = await Promise.all([
    supabase.from("profiles").select("created_at").eq("id", userId).single(),
    supabase.from("habit_logs").select("log_date").eq("user_id", userId).gte("log_date", addDays(today, -GUEST_DAYS - 1)),
    achievementStats(supabase, userId),
    // what keeps a guest (lib/journey.ts guestDeletion): their own check-ins and undos, new habits
    supabase
      .from("checkin_events")
      .select("created_at")
      .eq("user_id", userId)
      .in("source", ["app", "notification", "steps"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("habits").select("created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ])
  const createdAt = profile?.created_at ?? new Date().toISOString()
  const lastActivity = [createdAt, lastCheck?.created_at, lastHabit?.created_at]
    .filter((x): x is string => Boolean(x))
    .reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a))
  return {
    journey: {
      guest: true,
      since: localDay(createdAt, timeZone),
      today,
      activeDays: new Set((days ?? []).map((d) => d.log_date)).size,
      bestStreak: stats.bestStreak,
    },
    deletion: guestDeletion(lastActivity, createdAt, timeZone),
  }
}
