import { describe, expect, it } from "vitest"

import { backOf, isAppPath, navFor, sectionOf, siteSectionOf } from "./nav"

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
  it("leaves public pages and look-alike paths alone", () => {
    expect(sectionOf("/")).toBeNull()
    expect(sectionOf("/templates")).toBeNull()
    expect(sectionOf("/u/demo")).toBeNull()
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
    expect(navFor("account", "/templates")).toEqual({ kind: "app", current: null })
    expect(navFor("account", "/c/january-2027")).toEqual({ kind: "app", current: null })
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
    expect(backOf("/templates/morning-run")).toEqual({ href: "/templates", to: "templates" })
    for (const p of ["/", "/dashboard", "/experiments", "/progress", "/me", "/lab", "/templates", "/demo", "/c/january-2027", "/u/demo", "/privacy"]) expect(backOf(p)).toBeNull()
  })
})
