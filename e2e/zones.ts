/*
 * Time zones by the hour they show now. A running experiment's screens depend on the person's clock
 * (src/lib/lab-day.ts: before 05:00 it is still last night), so a test picks a zone where the clock
 * shows what the test needs, whenever the suite runs: a named zone if it fits, else Etc/GMT±N.
 */

/** The hour (0–23) the clock shows now in `timeZone`. */
export function hourIn(timeZone: string, now = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(now))
}

/** A whole-hour zone where the clock shows `hour` now. Etc/GMT's sign is inverted: Etc/GMT-5 is UTC+5. */
export function etcZoneAt(hour: number, now = new Date()): string {
  let offset = (((hour - now.getUTCHours()) % 24) + 24) % 24
  if (offset > 14) offset -= 24
  return offset === 0 ? "Etc/GMT" : offset > 0 ? `Etc/GMT-${offset}` : `Etc/GMT+${-offset}`
}

/**
 * A zone in the middle of the day (07:00–19:59 now): the first of `prefer` that is, else one at noon.
 * Far from midnight and from 05:00, so a test's "today" holds for its whole run.
 */
export function daytimeZone(...prefer: string[]): string {
  return prefer.find((tz) => hourIn(tz) >= 7 && hourIn(tz) < 20) ?? etcZoneAt(12)
}
