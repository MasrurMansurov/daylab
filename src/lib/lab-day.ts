import { logicalToday, type DayStart, type ISODate } from "./dates"
import type { Season } from "./lab"

/**
 * The experiment's own date, for someone in a running experiment (the January one or a 28-night
 * one). Between midnight and 05:00 by their clock they are still in last night: its condition,
 * "Night N of M" and the strip stay on yesterday's date, and the morning rating waits until 05:00
 * (a rating before sleep would count as the morning after). Habits, streaks and check-ins keep
 * the ordinary "today" (dates.ts logicalToday); nothing here changes the coin, the analysis or
 * the season's dates (lab.ts) — only which date the experiment's screens are drawn for.
 */

/** From midnight until this hour a running experiment still lives in the night before. */
export const LAB_MORNING_HOUR = 5

/** The hour the experiment's day turns for this person: 05:00, or their own day start if later. */
export const labMorningHour = (dayStart: DayStart): number => Math.max(LAB_MORNING_HOUR, dayStart.h)

/** The date whose night is under way by the experiment's clock: before the morning hour, yesterday. */
export function labDate(timeZone: string, dayStart: DayStart, now: Date = new Date()): ISODate {
  return logicalToday(timeZone, { h: labMorningHour(dayStart) }, now)
}

/** Has the experiment's morning come (the clock past the morning hour)? Until then, no rating. */
export function morningOpen(timeZone: string, dayStart: DayStart, now: Date = new Date()): boolean {
  return labDate(timeZone, dayStart, now) === logicalToday(timeZone, { h: 0 }, now)
}

/**
 * Is a night of this season under way or ahead: from its first day until 05:00 after its last night.
 * After that only the last morning is left, with its own rule (lab.ts revealOpen, by the ordinary
 * date): nothing is under way that a rating before sleep could be mistaken for.
 */
export function seasonRunning(season: Pick<Season, "start" | "end">, today: ISODate, labDay: ISODate): boolean {
  return today >= season.start && labDay <= season.end
}

/**
 * The date one person's experiment screens use: the experiment's date while their season runs,
 * the ordinary date otherwise. When the experiment's date falls before the person's first night
 * (the season's start, or the day they joined if later), last night wasn't theirs and nothing is
 * under way yet: the ordinary date, so tonight is shown as their first night — at 00:30 on
 * 1 January "Night 1 of 31", likewise after joining at 00:30 and on a 28-night season's first day.
 * The morning still waits until 05:00 (seasonRunning, morningOpen).
 */
export function experimentDay(me: { season: Pick<Season, "start" | "end">; joinedOn: ISODate }, today: ISODate, labDay: ISODate): ISODate {
  if (!seasonRunning(me.season, today, labDay)) return today
  const firstNight = me.joinedOn > me.season.start ? me.joinedOn : me.season.start
  return labDay < firstNight ? today : labDay
}

/** "5:00" (or the person's later day start) as the morning note shows it. */
export const morningTime = (dayStart: DayStart): string => `${labMorningHour(dayStart)}:00`
