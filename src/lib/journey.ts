import { addDays, type ISODate } from "./dates"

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

/** Guests are deleted 7 days after they were created (cron "cleanup-stale-guests"). */
export const GUEST_DAYS = 7

export const THRESHOLDS = {
  /** the header's share button and the share card */
  share: 7,
  /** "invite a friend" on Today */
  invite: 4,
  /** the Lab's invitation line (people in an experiment always see theirs) */
  labInvite: 3,
  /** the open challenge's line (joined: always) */
  openChallenge: 7,
  /** insights on the Progress teaser: before this, "N of 7 days" */
  insights: 7,
  /** "make your profile public", the year's recap banner */
  profile: 7,
} as const

const ageDays = (j: Journey) => Math.max(0, Math.round((Date.parse(j.today) - Date.parse(j.since)) / 86_400_000))

/** a long-time user keeps everything even with few check-ins lately */
const settled = (j: Journey) => ageDays(j) >= 14

export function disclosure(j: Journey) {
  const after = (days: number) => j.activeDays >= days || settled(j)
  return {
    share: after(THRESHOLDS.share),
    invite: after(THRESHOLDS.invite),
    labInvite: after(THRESHOLDS.labInvite),
    openChallenge: after(THRESHOLDS.openChallenge),
    insights: after(THRESHOLDS.insights),
    profile: !j.guest && after(THRESHOLDS.profile),
    wrapped: after(THRESHOLDS.profile),
    /** days with check-ins still to go before insights open (for "3 of 7") */
    insightsProgress: Math.min(j.activeDays, THRESHOLDS.insights),
  }
}

/**
 * A guest's "save your progress": a quiet status line at first (no asking on day one), then an
 * offer — from the third day, or at a milestone (3 days with check-ins, a 3-day streak).
 */
export function guestSave(j: Journey): { stage: "quiet" | "offer"; deleteAfter: ISODate; daysLeft: number } {
  const deleteAfter = addDays(j.since, GUEST_DAYS)
  const daysLeft = Math.max(0, GUEST_DAYS - ageDays(j))
  const offer = ageDays(j) >= 2 || j.activeDays >= 3 || j.bestStreak >= 3
  return { stage: offer ? "offer" : "quiet", deleteAfter, daysLeft }
}
