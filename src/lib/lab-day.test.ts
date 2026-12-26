import { describe, expect, it } from "vitest"

import type { DayStart, ISODate } from "./dates"
import { assignment, labLine, PHONE_NIGHT, revealOpen } from "./lab"
import { experimentDay, labDate, morningOpen, morningTime, seasonRunning } from "./lab-day"

const ZONES = { "Asia/Dushanbe": 5, "Asia/Kuala_Lumpur": 8 } as const
type Zone = keyof typeof ZONES
/** The instant that is `local` (YYYY-MM-DDTHH:MM) on the clock in `zone`. */
const at = (local: string, zone: Zone) => new Date(Date.parse(`${local}:00Z`) - ZONES[zone] * 3_600_000)
const DAY0: DayStart = { h: 0 }
const DAY4: DayStart = { h: 4 }
const DAY6: DayStart = { h: 6 }

describe("the experiment's date: before 05:00 it is still last night", () => {
  for (const zone of Object.keys(ZONES) as Zone[]) {
    it(`${zone}: 23:59, 00:30, 04:59, 05:00, 08:00 with the day starting at 00:00, 04:00, 06:00`, () => {
      const cases: [string, DayStart, ISODate, boolean][] = [
        // local time on 2 Jan (23:59 is on 1 Jan), day start → the experiment's date, morning open?
        ["2027-01-01T23:59", DAY0, "2027-01-01", true],
        ["2027-01-02T00:30", DAY0, "2027-01-01", false],
        ["2027-01-02T04:59", DAY0, "2027-01-01", false],
        ["2027-01-02T05:00", DAY0, "2027-01-02", true],
        ["2027-01-02T08:00", DAY0, "2027-01-02", true],
        ["2027-01-01T23:59", DAY4, "2027-01-01", true],
        ["2027-01-02T00:30", DAY4, "2027-01-01", false],
        ["2027-01-02T04:59", DAY4, "2027-01-01", false],
        ["2027-01-02T05:00", DAY4, "2027-01-02", true],
        ["2027-01-02T08:00", DAY4, "2027-01-02", true],
        // a day that starts at 06:00 keeps its own hour
        ["2027-01-01T23:59", DAY6, "2027-01-01", true],
        ["2027-01-02T00:30", DAY6, "2027-01-01", false],
        ["2027-01-02T04:59", DAY6, "2027-01-01", false],
        ["2027-01-02T05:00", DAY6, "2027-01-01", false],
        ["2027-01-02T08:00", DAY6, "2027-01-02", true],
      ]
      for (const [local, dayStart, date, open] of cases) {
        expect(labDate(zone, dayStart, at(local, zone)), `${local} h=${dayStart.h}`).toBe(date)
        expect(morningOpen(zone, dayStart, at(local, zone)), `${local} h=${dayStart.h}`).toBe(open)
      }
    })
  }

  it("the note says 5:00, or the person's later day start", () => {
    expect(morningTime(DAY0)).toBe("5:00")
    expect(morningTime(DAY4)).toBe("5:00")
    expect(morningTime(DAY6)).toBe("6:00")
  })
})

describe("which date the experiment's screens use", () => {
  const season = { start: PHONE_NIGHT.start, end: PHONE_NIGHT.end }
  const joinedDec30 = { season, joinedOn: "2026-12-30" as ISODate }
  // [ordinary today, the experiment's date] → the date the screens use
  const day = (today: string, lab: string, me = joinedDec30) => experimentDay(me, today as ISODate, lab as ISODate)

  it("before the season and after its last night: the ordinary date", () => {
    expect(day("2026-12-31", "2026-12-30")).toBe("2026-12-31") // 00:30 on 31 Dec: not running yet
    expect(day("2027-02-01", "2027-02-01")).toBe("2027-02-01") // 05:00 on 1 Feb: the last morning
    expect(day("2027-02-02", "2027-02-01")).toBe("2027-02-02") // 00:30 on 2 Feb: over
  })

  it("1 January, 00:30: the night under way (31 Dec) isn't the experiment's — tonight is night 1", () => {
    expect(day("2027-01-01", "2026-12-31")).toBe("2027-01-01")
    // the morning still waits until 05:00: the season runs
    expect(seasonRunning(season, "2027-01-01", "2026-12-31")).toBe(true)
  })

  it("31 January – 1 February: night 31 until 05:00 on 1 Feb, then the last morning by the ordinary date", () => {
    expect(day("2027-01-31", "2027-01-31")).toBe("2027-01-31") // 23:59 on 31 Jan
    expect(day("2027-02-01", "2027-01-31")).toBe("2027-01-31") // 00:30 on 1 Feb: still night 31
    expect(day("2027-02-01", "2027-02-01")).toBe("2027-02-01") // 05:00 on 1 Feb
    // the morning gate: closed during night 31, open for the last morning
    expect(seasonRunning(season, "2027-02-01", "2027-01-31")).toBe(true)
    expect(seasonRunning(season, "2027-02-01", "2027-02-01")).toBe(false)
  })

  it("joined at 00:30: last night wasn't theirs, so tonight is their first night", () => {
    const joined = { season, joinedOn: "2027-01-05" as ISODate }
    expect(day("2027-01-05", "2027-01-04", joined)).toBe("2027-01-05")
  })

  it("a 28-night season: night 1 from midnight of its first day, then the night under way until 05:00", () => {
    // joined on 15 Jan (in the evening or at 00:30): the season starts on the join day
    const rolling = { season: { start: "2027-01-15" as ISODate, end: "2027-02-11" as ISODate }, joinedOn: "2027-01-15" as ISODate }
    expect(day("2027-01-15", "2027-01-14", rolling)).toBe("2027-01-15") // 00:30 on 15 Jan: night 1 tonight
    expect(seasonRunning(rolling.season, "2027-01-15", "2027-01-14")).toBe(true) // ...and no rating before 05:00
    expect(day("2027-01-16", "2027-01-15", rolling)).toBe("2027-01-15") // 00:30 on 16 Jan: still night 1
    expect(day("2027-01-16", "2027-01-16", rolling)).toBe("2027-01-16") // 05:00 on 16 Jan: night 2
    expect(day("2027-02-12", "2027-02-11", rolling)).toBe("2027-02-11") // 00:30 after the last night: still night 28
  })
})

describe("on the screens: the coin and the reveal are untouched, only the date moves", () => {
  // nights 1–2 as usual, 3–4 phone outside (blocks of two): the condition changes after night 2
  const seed = "rehearsal-b"
  const nights = assignment(PHONE_NIGHT, seed)
  const me = (ratings: [string, number][] = []) => ({
    seed,
    joinedOn: "2026-12-30" as ISODate,
    season: { ...PHONE_NIGHT },
    followed: new Map<ISODate, boolean>(),
    ratings: new Map(ratings.map(([d, energy]) => [d as ISODate, { mood: null, energy }])),
  })
  const shown = (today: string, lab: string, m = me()) => labLine(PHONE_NIGHT, experimentDay(m, today as ISODate, lab as ISODate), m)

  it("the pair boundary: at 00:30 on 3 Jan, night 2 (as usual), not night 3 (phone outside)", () => {
    expect([nights[1], nights[2]]).toEqual(["A", "B"])
    expect(shown("2027-01-03", "2027-01-02")).toMatchObject({ kind: "night", night: 2, tonight: "A" })
    expect(shown("2027-01-03", "2027-01-03")).toMatchObject({ kind: "night", night: 3, tonight: "B" })
  })

  it("1 January from midnight: night 1 (not 'starts tomorrow'); 2 January at 00:30: still night 1", () => {
    expect(shown("2027-01-01", "2026-12-31")).toMatchObject({ kind: "night", night: 1, tonight: nights[0], rateMorning: false })
    expect(shown("2027-01-01", "2027-01-01")).toMatchObject({ kind: "night", night: 1 })
    expect(shown("2027-01-02", "2027-01-01")).toMatchObject({ kind: "night", night: 1 })
  })

  it("1 February: no reveal before 05:00, whatever is rated; 2 February: open without a rating, as before", () => {
    const rated = me([["2027-02-01", 4]])
    const p = PHONE_NIGHT
    expect(revealOpen(p, rated.ratings, experimentDay(rated, "2027-02-01", "2027-01-31"))).toBe(false) // 00:30
    expect(revealOpen(p, rated.ratings, experimentDay(rated, "2027-02-01", "2027-02-01"))).toBe(true) // after 05:00
    const none = me()
    expect(revealOpen(p, none.ratings, experimentDay(none, "2027-02-01", "2027-02-01"))).toBe(false) // 08:00 on 1 Feb, unrated
    expect(revealOpen(p, none.ratings, experimentDay(none, "2027-02-02", "2027-02-01"))).toBe(true) // 00:30 on 2 Feb
  })
})
