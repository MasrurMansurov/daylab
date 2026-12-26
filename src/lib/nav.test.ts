import { describe, expect, it } from "vitest"

import { backOf, isAppPath, isSettings, navFor, roleOf, sectionOf, signInHref, siteSectionOf } from "./nav"

describe("sectionOf", () => {
  it("maps every app page to one section", () => {
    expect(sectionOf("/dashboard")).toBe("today")
    expect(sectionOf("/habits/123")).toBe("today")
    expect(sectionOf("/experiments")).toBe("lab")
    expect(sectionOf("/lab/phone-night")).toBe("lab")
    expect(sectionOf("/progress")).toBe("progress")
    // the redesign: friends (pacts, challenges) and the leaderboard belong to Profile
    expect(sectionOf("/friends")).toBe("me")
    expect(sectionOf("/leaderboard")).toBe("me")
    expect(sectionOf("/me")).toBe("me")
    expect(sectionOf("/archive")).toBe("me")
    expect(sectionOf("/settings")).toBe("me")
    expect(sectionOf("/wrapped")).toBe("me")
  })
  it("the pages Profile links to are Profile's: the challenge and the free tools (founder, 27 Dec)", () => {
    for (const p of ["/c/january-2027", "/templates", "/templates/drink-water", "/habit-tracker-printable", "/year-in-pixels"]) expect(sectionOf(p)).toBe("me")
  })
  it("leaves the other public pages and look-alike paths alone", () => {
    for (const p of ["/", "/u/demo", "/privacy", "/terms", "/demo", "/templatesx", "/cx"]) expect(sectionOf(p)).toBeNull()
    expect(sectionOf("/dashboards")).toBeNull()
    expect(sectionOf("/meetings")).toBeNull()
    expect(sectionOf("/experimentsx")).toBeNull()
  })
})

describe("navFor: the menu a person gets on a page", () => {
  it("an account gets the app's sections everywhere, public pages included", () => {
    expect(navFor("account", "/dashboard")).toEqual({ kind: "app", current: "today" })
    expect(navFor("account", "/lab/phone-night")).toEqual({ kind: "app", current: "lab" })
    expect(navFor("account", "/settings")).toEqual({ kind: "app", current: "me" })
    expect(navFor("account", "/")).toEqual({ kind: "app", current: null })
    expect(navFor("account", "/templates")).toEqual({ kind: "app", current: "me" })
    expect(navFor("account", "/c/january-2027")).toEqual({ kind: "app", current: "me" })
    expect(navFor("account", "/demo")).toEqual({ kind: "app", current: null })
    expect(navFor("account", "/u/demo")).toEqual({ kind: "app", current: null })
    expect(navFor("account", "/privacy")).toEqual({ kind: "app", current: null })
  })
  it("a visitor gets Home, Experiments, Demo, Templates", () => {
    expect(navFor("visitor", "/")).toEqual({ kind: "site", current: "home", guest: false })
    expect(navFor("visitor", "/lab")).toEqual({ kind: "site", current: "lab", guest: false })
    expect(navFor("visitor", "/lab/evening-walk")).toEqual({ kind: "site", current: "lab", guest: false })
    expect(navFor("visitor", "/demo")).toEqual({ kind: "site", current: "demo", guest: false })
    expect(navFor("visitor", "/templates/morning-run")).toEqual({ kind: "site", current: "templates", guest: false })
    expect(navFor("visitor", "/privacy")).toEqual({ kind: "site", current: null, guest: false })
  })
  it("a demo guest: the app's menu inside the app, the visitor's (with a way back) on public pages", () => {
    expect(navFor("guest", "/dashboard")).toEqual({ kind: "app", current: "today" })
    expect(navFor("guest", "/habits/1")).toEqual({ kind: "app", current: "today" })
    expect(navFor("guest", "/lab/phone-night")).toEqual({ kind: "site", current: "lab", guest: true })
    expect(navFor("guest", "/")).toEqual({ kind: "site", current: "home", guest: true })
  })
  it("one marked item at most, and only one menu kind per page", () => {
    for (const role of ["visitor", "guest", "account"] as const) {
      for (const path of ["/", "/dashboard", "/lab", "/lab/x", "/me", "/settings", "/demo", "/templates", "/c/x", "/u/x", "/privacy"]) {
        const m = navFor(role, path)
        expect(["app", "site"]).toContain(m.kind)
      }
    }
    expect(siteSectionOf("/laboratory")).toBeNull()
    expect(isAppPath("/dashboards")).toBe(false)
  })
})

describe("backOf: one Back, to the parent in the address", () => {
  it("nested pages go up one level; top-level pages have none", () => {
    expect(backOf("/habits/123")).toEqual({ href: "/dashboard", to: "today" })
    for (const p of ["/friends", "/archive", "/settings", "/wrapped", "/leaderboard"]) expect(backOf(p)).toEqual({ href: "/me", to: "me" })
    expect(backOf("/lab/phone-night")).toEqual({ href: "/lab", to: "lab" })
    // an experiment's page: an account back to its Experiments, a visitor or a demo guest to the public list
    expect(backOf("/lab/phone-night", "account")).toEqual({ href: "/experiments", to: "lab" })
    expect(backOf("/lab/phone-night", "guest")).toEqual({ href: "/lab", to: "lab" })
    expect(backOf("/lab/phone-night", "visitor")).toEqual({ href: "/lab", to: "lab" })
    expect(backOf("/templates/morning-run")).toEqual({ href: "/templates", to: "templates" })
    for (const p of ["/", "/dashboard", "/experiments", "/progress", "/me", "/lab", "/templates", "/demo", "/c/january-2027", "/u/demo", "/privacy"]) expect(backOf(p)).toBeNull()
  })
})

describe("settings, roles and the way in", () => {
  it("Settings is its own row (Profile is current there only on phones)", () => {
    expect(isSettings("/settings")).toBe(true)
    expect(isSettings("/settingsx")).toBe(false)
    expect(isSettings("/me")).toBe(false)
  })
  it("the role comes from the user", () => {
    expect(roleOf(null)).toBe("visitor")
    expect(roleOf({ isGuest: true })).toBe("guest")
    expect(roleOf({ isGuest: false })).toBe("account")
  })
  it("Sign in comes back to an experiment's, a challenge's or an invite's page; elsewhere it doesn't", () => {
    expect(signInHref("en", "/lab/phone-night")).toBe("/login?next=%2Fen%2Flab%2Fphone-night")
    expect(signInHref("ru", "/c/january-2027")).toBe("/login?next=%2Fru%2Fc%2Fjanuary-2027")
    expect(signInHref("en", "/i/ab12cd34")).toBe("/login?next=%2Fen%2Fi%2Fab12cd34")
    for (const p of ["/", "/lab", "/demo", "/templates/drink-water", "/privacy"]) expect(signInHref("en", p)).toBe("/login")
  })
})
