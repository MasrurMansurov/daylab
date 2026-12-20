import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from "@supabase/supabase-js"
import { describe, expect, it } from "vitest"

import { sessionState, authUnavailable, sessionGate, RENDER_SESSION_TIMEOUT_MS, SESSION_CHECK_TIMEOUT_MS } from "./session-check"

/**
 * sessionState against a fake Supabase: each case answers /auth/v1/user the way Supabase (or the
 * network) might. Only an explicit "the session is gone" may sign anyone out. Answers are shaped
 * like the real ones (checked against the local stack: a 403 with `code` + `message`).
 */
const answering = (respond: (signal: AbortSignal) => Promise<Response>): typeof fetch =>
  (async (_input: RequestInfo | URL, init?: RequestInit) => respond(init!.signal!)) as typeof fetch

const json = (status: number, body: object) => () =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "X-Supabase-Api-Version": "2024-01-01" } }))

const check = (fetchImpl: typeof fetch, timeoutMs?: number) => sessionState("http://supabase.test", "key", "token", { fetchImpl, timeoutMs })

describe("sessionState: who gets signed out", () => {
  it("a live session stays", async () => {
    expect(await check(answering(json(200, { id: "u1" })))).toBe("alive")
  })

  it.each([
    ["403 session_not_found", 403, "session_not_found"],
    ["403 user_not_found", 403, "user_not_found"],
    ["401 session_expired", 401, "session_expired"],
  ])("ended when Supabase says so plainly: %s", async (_, status, code) => {
    expect(await check(answering(json(status, { code, message: "gone" })))).toBe("ended")
  })

  it("reads the older error_code field too", async () => {
    expect(await check(answering(json(403, { error_code: "session_not_found", msg: "gone" })))).toBe("ended")
  })

  it.each([
    ["429 rate limit", json(429, { code: "over_request_rate_limit", message: "slow down" })],
    ["429, even with a gone-like code", json(429, { code: "session_not_found", message: "?" })],
    ["500", json(500, { code: "unexpected_failure", message: "boom" })],
    ["500, even with a gone-like code", json(500, { code: "session_not_found", message: "?" })],
    ["502 from a proxy, HTML", () => Promise.resolve(new Response("<html>Bad Gateway</html>", { status: 502 }))],
    ["503", json(503, { message: "unavailable" })],
    ["504, empty", () => Promise.resolve(new Response("", { status: 504 }))],
    ["403 with another code", json(403, { code: "bad_jwt", message: "invalid" })],
    ["403 without a body", () => Promise.resolve(new Response("", { status: 403 }))],
    ["a network error", () => Promise.reject(new TypeError("fetch failed"))],
  ])("stays signed in on %s", async (_, respond) => {
    expect(await check(answering(respond))).toBe("unknown")
  })

  it("stays signed in when Supabase doesn't answer in time (and the request is cancelled)", async () => {
    let aborted = false
    const never = (signal: AbortSignal) =>
      new Promise<Response>((_, reject) => {
        signal.addEventListener("abort", () => {
          aborted = true
          reject(new DOMException("aborted", "AbortError"))
        })
      })
    const started = Date.now()
    expect(await check(answering(never), 50)).toBe("unknown")
    expect(aborted).toBe(true)
    expect(Date.now() - started).toBeLessThan(1000)
  })
})

describe("authUnavailable: Supabase didn't answer vs nobody signed in", () => {
  it("network errors, 429 and 5xx decide nothing", () => {
    expect(authUnavailable(new AuthRetryableFetchError("fetch failed", 0))).toBe(true)
    expect(authUnavailable(new AuthApiError("slow down", 429, "over_request_rate_limit"))).toBe(true)
    expect(authUnavailable(new AuthApiError("boom", 500, undefined))).toBe(true)
    expect(authUnavailable(new AuthApiError("bad gateway", 502, undefined))).toBe(true)
  })
  it("no session, an ended session or a bad token mean nobody is signed in", () => {
    expect(authUnavailable(null)).toBe(false)
    expect(authUnavailable(new AuthSessionMissingError())).toBe(false)
    expect(authUnavailable(new AuthApiError("gone", 403, "session_not_found"))).toBe(false)
    expect(authUnavailable(new AuthApiError("bad", 400, "refresh_token_not_found"))).toBe(false)
  })
})

describe("sessionGate: what a page does with the answer", () => {
  it("only Supabase's explicit 'ended' ends the session", () => {
    expect(sessionGate("ended")).toBe("end")
  })
  it("alive, and 'unknown' (429, 5xx, a timeout, no answer) render the page", () => {
    expect(sessionGate("alive")).toBe("render")
    expect(sessionGate("unknown")).toBe("render")
  })
  it("the page waits less than the old proxy budget", () => {
    expect(RENDER_SESSION_TIMEOUT_MS).toBeLessThan(SESSION_CHECK_TIMEOUT_MS)
  })
})
