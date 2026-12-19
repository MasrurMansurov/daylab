import { diffDays, type ISODate } from "./dates"

/**
 * What Today shows someone, by how far along they are. A newcomer's first screen is one habit
 * and its check-in button; the rest comes as they come back. Keyed on the person's own days with
 * check-ins (and the account's age), so anyone who has used Daylab for a while — and the demo,
 * with its two months of samples — sees everything as before. Things a person already has
 * (pacts, challenges they joined, a Lab experiment they are in) always show.
 *
 * The thresholds are a first guess, to be checked against the onboarding metrics
 * (supabase/queries/onboarding-metrics.sql).
 */
export type Journey = {
  guest: boolean
  /** the account's first day */
  since: ISODate
  today: ISODate
  /** days with at least one check-in */
  activeDays: number
  /** the longest streak of any habit, in days */
  bestStreak: number
}

/**
 * Guests are deleted after 7 days without activity (a check-in or undo, a new habit), and at the
 * latest 60 days after they were created: the cron job "cleanup-stale-guests" runs every day at
 * 03:45 UTC (supabase/migrations/20261221000000_guest_inactivity.sql).
 */
export const GUEST_DAYS = 7
export const GUEST_MAX_DAYS = 60
const CLEANUP_UTC = { hour: 3, minute: 45 }

/** The first cleanup run strictly after `ms` (the job deletes rows older than its threshold). */
function firstRunAfter(ms: number): Date {
  const run = new Date(ms)
  run.setUTCHours(CLEANUP_UTC.hour, CLEANUP_UTC.minute, 0, 0)
  if (run.getTime() <= ms) run.setUTCDate(run.getUTCDate() + 1)
  return run
}

/**
 * The day (in the person's time zone) the cleanup actually deletes a guest, given their last
 * activity and when they were created; `capped`: the 60-day limit comes first, so more check-ins
 * won't move it.
 */
export function guestDeletion(lastActivity: string, createdAt: string, timeZone: string): { on: ISODate; capped: boolean } {
  const idle = Date.parse(lastActivity) + GUEST_DAYS * 86_400_000
  const cap = Date.parse(createdAt) + GUEST_MAX_DAYS * 86_400_000
  const capped = cap <= idle
  return { on: localDay(firstRunAfter(capped ? cap : idle).toISOString(), timeZone), capped }
}

/** The calendar day of a moment in a time zone. */
export const localDay = (at: string, timeZone: string): ISODate =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at))

export const THRESHOLDS = {
  /** the header's share button and the share card */
  share: 7,
  /** "invite a friend" on Today */
  invite: 4,
  /**
   * the Lab's invitation line (people in an experiment always see theirs); while an experiment
   * still takes people (its last day to join), right after the first check-in instead
   */
  labInvite: 3,
  labInviteWhileJoining: 1,
  /** the open challenge's line (joined: always) */
  openChallenge: 7,
  /** insights on the Progress teaser: before this, "N of 7 days" */
  insights: 7,
  /** "make your profile public", the year's recap banner */
  profile: 7,
  /** the numbers under the habits (today, best streak, 30 days, check-ins): zeros help nobody */
  stats: 7,
} as const

const ageDays = (j: Journey) => Math.max(0, Math.round((Date.parse(j.today) - Date.parse(j.since)) / 86_400_000))

/** a long-time user keeps everything even with few check-ins lately */
const settled = (j: Journey) => ageDays(j) >= 14

export function disclosure(j: Journey, { labJoinUntil }: { labJoinUntil?: ISODate | null } = {}) {
  const after = (days: number) => j.activeDays >= days || settled(j)
  const joining = Boolean(labJoinUntil && j.today <= labJoinUntil)
  return {
    share: after(THRESHOLDS.share),
    invite: after(THRESHOLDS.invite),
    labInvite: after(joining ? THRESHOLDS.labInviteWhileJoining : THRESHOLDS.labInvite),
    openChallenge: after(THRESHOLDS.openChallenge),
    insights: after(THRESHOLDS.insights),
    profile: !j.guest && after(THRESHOLDS.profile),
    wrapped: after(THRESHOLDS.profile),
    stats: after(THRESHOLDS.stats),
    /** days with check-ins still to go before insights open (for "3 of 7") */
    insightsProgress: Math.min(j.activeDays, THRESHOLDS.insights),
  }
}

/**
 * A guest's "save your progress": a quiet status line at first (no asking on day one), then an
 * offer — from the third day, or at a milestone (3 days with check-ins, a 3-day streak). Both
 * name the day the data is really deleted (guestDeletesOn).
 */
export function guestSave(
  j: Journey,
  deletion: { on: ISODate; capped: boolean }
): { stage: "quiet" | "offer"; deletesOn: ISODate; capped: boolean; daysLeft: number } {
  const offer = ageDays(j) >= 2 || j.activeDays >= 3 || j.bestStreak >= 3
  return { stage: offer ? "offer" : "quiet", deletesOn: deletion.on, capped: deletion.capped, daysLeft: Math.max(0, diffDays(j.today, deletion.on)) }
}
