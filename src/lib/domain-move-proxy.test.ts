import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { MOVED_PATH_HEADER } from "./domain-move"
import { legacyHostResponse } from "./domain-move-proxy"

// The old address's answer, with and without the server's secret key (the hand-over needs it;
// removing it is how the move ends: everyone then gets the plain redirect).
const OLD = "old.example.app"

function req(path: string, { cookies = true, page = true } = {}) {
  const headers = new Headers({ host: OLD })
  if (page) headers.set("sec-fetch-dest", "document")
  if (cookies) headers.set("cookie", "sb-x-auth-token=abc; NEXT_LOCALE=ru")
  return new NextRequest(`https://${OLD}${path}`, { headers })
}
const kind = (res: ReturnType<typeof legacyHostResponse>) => {
  if (!res) return "as is"
  const rewrite = res.headers.get("x-middleware-rewrite")
  if (rewrite?.includes("/api/moved")) return "308"
  if (rewrite?.includes("/moving")) return "moving page"
  return "other"
}
/** The path the 308 goes to (handed to /api/moved in a request header). */
const movedTo = (res: ReturnType<typeof legacyHostResponse>) => res?.headers.get(`x-middleware-request-${MOVED_PATH_HEADER}`)

beforeEach(() => {
  vi.stubEnv("LEGACY_HOSTS", OLD)
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://getdaylab.com")
})
afterEach(() => vi.unstubAllEnvs())

describe("with the secret key: the hand-over", () => {
  beforeEach(() => vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_test"))
  it("someone who used the site gets the moving page, in their language", () => {
    const res = legacyHostResponse(req("/en/dashboard"))
    expect(kind(res)).toBe("moving page")
    expect(res!.headers.get("x-middleware-rewrite")).toContain("/en/moving")
    expect(res!.headers.get("Referrer-Policy")).toBe("no-referrer")
    expect(kind(legacyHostResponse(req("/")))).toBe("moving page")
  })
  it("robots and non-pages get the 308", () => {
    expect(kind(legacyHostResponse(req("/en/u/demo", { cookies: false })))).toBe("308")
    expect(kind(legacyHostResponse(req("/robots.txt", { page: false })))).toBe("308")
  })
  it("the moving page, the service worker and APIs are served as is", () => {
    for (const p of ["/en/moving", "/sw.js", "/api/handoff", "/api/checkin", "/auth/callback"]) expect(kind(legacyHostResponse(req(p))), p).toBe("as is")
  })
})

describe("without the secret key: everyone gets the 308, no moving page", () => {
  beforeEach(() => vi.stubEnv("SUPABASE_SECRET_KEY", ""))
  it("someone who used the site: straight to the same page on the new address", () => {
    const res = legacyHostResponse(req("/en/dashboard?x=1"))
    expect(kind(res)).toBe("308")
    expect(movedTo(res)).toBe("/en/dashboard?x=1")
    expect(kind(legacyHostResponse(req("/")))).toBe("308")
  })
  it("an old link to the moving page itself goes on too", () => {
    expect(kind(legacyHostResponse(req("/en/moving")))).toBe("308")
    expect(kind(legacyHostResponse(req("/ru/moving/")))).toBe("308")
  })
  it("the service worker, APIs and the PKCE callback still work there (old notifications)", () => {
    for (const p of ["/sw.js", "/api/checkin", "/auth/callback", "/_next/static/x.js"]) expect(kind(legacyHostResponse(req(p))), p).toBe("as is")
  })
})

it("on the new address: nothing to do", () => {
  vi.stubEnv("SUPABASE_SECRET_KEY", "")
  const r = new NextRequest("https://getdaylab.com/en/dashboard", { headers: { host: "getdaylab.com" } })
  expect(legacyHostResponse(r)).toBeNull()
})
