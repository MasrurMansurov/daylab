import { describe, expect, it } from "vitest"

import { isEmailLinkType, joinPage, localeOf, nextAfterEmailLink } from "./auth-links"

const ORIGIN = "https://daylab.example"
const next = (query: string) => nextAfterEmailLink(new URLSearchParams(query), ORIGIN)

describe("nextAfterEmailLink", () => {
  it("follows the page the app asked for (redirect_to → /auth/callback?next=…)", () => {
    const redirect = `${ORIGIN}/auth/callback?next=${encodeURIComponent("/ru/dashboard?account=confirmed")}`
    expect(next(`type=email&redirect_to=${encodeURIComponent(redirect)}`)).toBe("/ru/dashboard?account=confirmed")
  })
  it("also when the template put redirect_to in unencoded", () => {
    expect(next(`type=recovery&redirect_to=${ORIGIN}/auth/callback?next=%2Fen%2Freset`)).toBe("/en/reset")
  })
  it("a plain ?next= path wins", () => {
    expect(next("type=email&next=/en/dashboard")).toBe("/en/dashboard")
  })
  it("never leaves the site", () => {
    expect(next("type=email&next=//evil.example/x")).toBe("/dashboard?account=confirmed")
    expect(next("type=email&next=https://evil.example")).toBe("/dashboard?account=confirmed")
    expect(next(`type=recovery&redirect_to=${encodeURIComponent("https://evil.example/auth/callback?next=/en/reset")}`)).toBe("/reset")
    expect(next(`type=email&redirect_to=${encodeURIComponent(`${ORIGIN}/auth/callback?next=//evil.example`)}`)).toBe("/dashboard?account=confirmed")
    expect(next("type=email&next=/\\evil.example")).toBe("/dashboard?account=confirmed")
  })
  it("the bare Site URL (Supabase's fallback) means: go by the link's type", () => {
    expect(next(`type=recovery&redirect_to=${encodeURIComponent(ORIGIN)}`)).toBe("/reset")
    expect(next(`type=email_change&redirect_to=${encodeURIComponent(`${ORIGIN}/`)}`)).toBe("/dashboard?account=saved")
    expect(next("type=email")).toBe("/dashboard?account=confirmed")
  })
})

describe("helpers", () => {
  it("knows the link types", () => {
    expect(isEmailLinkType("recovery")).toBe(true)
    expect(isEmailLinkType("email_change")).toBe(true)
    expect(isEmailLinkType("sms")).toBe(false)
    expect(isEmailLinkType(null)).toBe(false)
  })
  it("reads the language of a path", () => {
    expect(localeOf("/ru/reset")).toBe("ru")
    expect(localeOf("/en/dashboard?account=saved")).toBe("en")
    expect(localeOf("/reset")).toBeUndefined()
  })
})

describe("joinPage: where signing up or saving a guest comes back to", () => {
  it("is an experiment's or the challenge's page of ours", () => {
    expect(joinPage("/en/lab/phone-night")).toBe("/en/lab/phone-night")
    expect(joinPage("/ru/c/january-2027")).toBe("/ru/c/january-2027")
    expect(joinPage("/en/i/ab12cd34")).toBe("/en/i/ab12cd34") // an invite: "Sign in" in the menu comes back to it
  })
  it("is nothing else: another site, another page, a query or a trick", () => {
    for (const p of [null, undefined, "", "/en/dashboard", "/en/lab", "/de/lab/x", "//evil.example/en/lab/x", "https://evil.example/en/lab/x", "/en/lab/x?y=1", "/en/lab/../settings", "/en/lab/X", "/en/c/x/y", "/en/i/short", "/en/i/ab12cd345", "/en/i/AB12CD34"])
      expect(joinPage(p)).toBeNull()
  })
})
