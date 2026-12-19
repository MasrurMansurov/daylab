import { describe, expect, it } from "vitest"

import { disclosure, guestDeletion, guestSave, localDay, type Journey } from "./journey"

const j = (over: Partial<Journey>): Journey => ({ guest: true, since: "2027-01-10", today: "2027-01-10", activeDays: 0, bestStreak: 0, ...over })

describe("what Today shows, by days with check-ins (the conditions, as a table)", () => {
  const rows: [string, Partial<Journey>, Partial<ReturnType<typeof disclosure>>][] = [
    ["day one, nothing checked", {}, { stats: false, share: false, invite: false, labInvite: false, openChallenge: false, insights: false, profile: false, wrapped: false }],
    ["3 days with check-ins: the Lab's invitation", { today: "2027-01-12", activeDays: 3 }, { labInvite: true, invite: false, share: false }],
    ["4 days: invite a friend", { today: "2027-01-13", activeDays: 4 }, { invite: true, share: false }],
    ["7 days: the numbers, share, open challenge, insights", { today: "2027-01-16", activeDays: 7 }, { stats: true, share: true, openChallenge: true, insights: true, wrapped: true }],
    ["a guest never gets 'make your profile public'", { today: "2027-01-16", activeDays: 7 }, { profile: false }],
    ["an account at 7 days does", { guest: false, today: "2027-01-16", activeDays: 7 }, { profile: true }],
    ["a two-week-old account with few check-ins keeps everything", { guest: false, today: "2027-01-24", activeDays: 1 }, { share: true, invite: true, labInvite: true, insights: true, profile: true }],
    ["the demo (two months of samples) shows everything", { activeDays: 60 }, { share: true, invite: true, labInvite: true, openChallenge: true, insights: true }],
  ]
  it.each(rows)("%s", (_, over, expected) => expect(disclosure(j(over))).toMatchObject(expected))
  it("insights count up to 7", () => {
    expect(disclosure(j({ activeDays: 3 })).insightsProgress).toBe(3)
    expect(disclosure(j({ activeDays: 30 })).insightsProgress).toBe(7)
  })
})

describe("a guest's save offer", () => {
  const ON = { on: "2027-01-18", capped: false }
  it("day one and two: only a quiet line", () => {
    expect(guestSave(j({}), ON).stage).toBe("quiet")
    expect(guestSave(j({ today: "2027-01-11", activeDays: 2, bestStreak: 2 }), ON).stage).toBe("quiet")
  })
  it("the third day", () => expect(guestSave(j({ today: "2027-01-12" }), ON).stage).toBe("offer"))
  it("a milestone: 3 days with check-ins or a 3-day streak", () => {
    expect(guestSave(j({ activeDays: 3 }), ON).stage).toBe("offer")
    expect(guestSave(j({ bestStreak: 3 }), ON).stage).toBe("offer")
  })
  it("counts the days to the real deletion day", () => {
    expect(guestSave(j({ today: "2027-01-12" }), ON)).toMatchObject({ deletesOn: "2027-01-18", capped: false, daysLeft: 6 })
    expect(guestSave(j({ today: "2027-01-18" }), ON).daysLeft).toBe(0)
  })
})

describe("the day the cleanup deletes a guest (03:45 UTC daily: 7 days without activity, at most 60 days)", () => {
  const created = "2026-12-18T16:00:00Z"
  it("no activity since the start: the first run after 7 days", () => {
    // 7 days are up at 16:00 UTC on the 25th; the next run is 03:45 UTC on the 26th
    expect(guestDeletion(created, created, "UTC")).toEqual({ on: "2026-12-26", capped: false })
    expect(guestDeletion(created, created, "Asia/Dushanbe").on).toBe("2026-12-26") // 08:45 there
  })
  it("each check-in moves the day", () => {
    expect(guestDeletion("2026-12-22T09:00:00Z", created, "UTC")).toEqual({ on: "2026-12-30", capped: false })
  })
  it("activity before 03:45 UTC: the run on day 7", () => {
    expect(guestDeletion("2026-12-22T02:00:00Z", created, "UTC").on).toBe("2026-12-29")
  })
  it("exactly at 03:45: not that run ('more than 7 days'), the next", () => {
    expect(guestDeletion("2026-12-22T03:45:00Z", created, "UTC").on).toBe("2026-12-30")
  })
  it("the 60-day limit comes first for someone still active", () => {
    // created 18 Dec 16:00 → 60 days on 16 Feb 16:00 → the run on 17 Feb
    expect(guestDeletion("2027-02-14T10:00:00Z", created, "UTC")).toEqual({ on: "2027-02-17", capped: true })
  })
  it("west of UTC the run falls on the evening before", () => {
    expect(guestDeletion(created, created, "America/Los_Angeles").on).toBe("2026-12-25") // 19:45 there
  })
  it("the first day in the person's zone", () => {
    expect(localDay("2026-12-18T22:00:00Z", "Asia/Dushanbe")).toBe("2026-12-19")
  })
})

describe("the Lab's invitation, by date", () => {
  const joinUntil = "2027-01-10"
  it("while an experiment takes people: right after the first check-in", () => {
    expect(disclosure(j({ today: "2027-01-10", activeDays: 1 }), { labJoinUntil: joinUntil }).labInvite).toBe(true)
    expect(disclosure(j({ today: "2026-12-28", activeDays: 0 }), { labJoinUntil: joinUntil }).labInvite).toBe(false)
  })
  it("after the last day to join: 3 days with check-ins again", () => {
    expect(disclosure(j({ today: "2027-01-11", activeDays: 1 }), { labJoinUntil: joinUntil }).labInvite).toBe(false)
    expect(disclosure(j({ today: "2027-01-13", activeDays: 3 }), { labJoinUntil: joinUntil }).labInvite).toBe(true)
  })
  it("no experiment open: 3 days", () => expect(disclosure(j({ activeDays: 1 })).labInvite).toBe(false))
})
