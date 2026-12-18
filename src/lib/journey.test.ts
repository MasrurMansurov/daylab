import { describe, expect, it } from "vitest"

import { disclosure, guestSave, type Journey } from "./journey"

const j = (over: Partial<Journey>): Journey => ({ guest: true, since: "2027-01-10", today: "2027-01-10", activeDays: 0, bestStreak: 0, ...over })

describe("what Today shows, by days with check-ins (the conditions, as a table)", () => {
  const rows: [string, Partial<Journey>, Partial<ReturnType<typeof disclosure>>][] = [
    ["day one, nothing checked", {}, { share: false, invite: false, labInvite: false, openChallenge: false, insights: false, profile: false, wrapped: false }],
    ["3 days with check-ins: the Lab's invitation", { today: "2027-01-12", activeDays: 3 }, { labInvite: true, invite: false, share: false }],
    ["4 days: invite a friend", { today: "2027-01-13", activeDays: 4 }, { invite: true, share: false }],
    ["7 days: share, open challenge, insights", { today: "2027-01-16", activeDays: 7 }, { share: true, openChallenge: true, insights: true, wrapped: true }],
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
  it("day one and two: only a quiet line", () => {
    expect(guestSave(j({})).stage).toBe("quiet")
    expect(guestSave(j({ today: "2027-01-11", activeDays: 2, bestStreak: 2 })).stage).toBe("quiet")
  })
  it("the third day", () => expect(guestSave(j({ today: "2027-01-12" })).stage).toBe("offer"))
  it("a milestone: 3 days with check-ins or a 3-day streak", () => {
    expect(guestSave(j({ activeDays: 3 })).stage).toBe("offer")
    expect(guestSave(j({ bestStreak: 3 })).stage).toBe("offer")
  })
  it("says until when the data is kept", () => {
    expect(guestSave(j({ today: "2027-01-12" }))).toMatchObject({ deleteAfter: "2027-01-17", daysLeft: 5 })
    expect(guestSave(j({ today: "2027-01-20" })).daysLeft).toBe(0)
  })
})
