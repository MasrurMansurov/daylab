import { describe, expect, it } from "vitest"

import { isLegacyHost, mergeStorageValue, movableStorage, safePath, servedOnLegacyHost } from "./domain-move"
import { handoffId, isHandoffCode, newHandoffCode, openHandoff, sealHandoff } from "./handoff-crypto"

describe("which requests are on the old address", () => {
  const env = "old.example.app, 127.0.0.1"
  it("by hostname, port ignored, case ignored", () => {
    expect(isLegacyHost("old.example.app", env)).toBe(true)
    expect(isLegacyHost("OLD.example.app:443", env)).toBe(true)
    expect(isLegacyHost("127.0.0.1:3200", env)).toBe(true)
    expect(isLegacyHost("getdaylab.com", env)).toBe(false)
    expect(isLegacyHost("localhost:3200", env)).toBe(false)
  })
  it("off without LEGACY_HOSTS", () => {
    expect(isLegacyHost("old.example.app", "")).toBe(false)
    expect(isLegacyHost("old.example.app", undefined)).toBe(false)
  })
  it("the service worker, APIs, assets and the PKCE callback stay on the old address", () => {
    for (const p of ["/sw.js", "/api/checkin", "/api/handoff", "/_next/static/x.js", "/icons/icon-192.png", "/auth/callback", "/manifest.webmanifest", "/en/moving"]) {
      expect(servedOnLegacyHost(p), p).toBe(true)
    }
    for (const p of ["/", "/en", "/en/dashboard", "/auth/confirm", "/robots.txt", "/sitemap.xml", "/en/u/demo"]) {
      expect(servedOnLegacyHost(p), p).toBe(false)
    }
  })
})

describe("what storage moves", () => {
  it("daylab:* strings, not this device's push or reload state", () => {
    expect(
      movableStorage({
        "daylab:offline:anna": "[]",
        "daylab:character": "off",
        "daylab:push-wanted": "1",
        "daylab:push-synced": "x",
        "daylab:chunk-reload": "1",
        "daylab:tz-synced": "Asia/Dushanbe",
        "other:key": "x",
        "daylab:weird": 5,
      })
    ).toEqual({ "daylab:offline:anna": "[]", "daylab:character": "off" })
  })
  it("bounded in size", () => {
    const big = Object.fromEntries(Array.from({ length: 300 }, (_, i) => [`daylab:pixels:${i}`, "x".repeat(400)]))
    const out = movableStorage(big)
    expect(Object.keys(out).length).toBeLessThan(200)
    expect(JSON.stringify(out).length).toBeLessThan(70 * 1024)
  })
})

describe("merging into the new address's storage", () => {
  it("takes the incoming value when there is none", () => {
    expect(mergeStorageValue("daylab:character", "off", null)).toBe("off")
  })
  it("keeps a setting the new address already has", () => {
    expect(mergeStorageValue("daylab:character", "off", "on")).toBe("on")
  })
  it("merges offline queues, the new address's action winning per habit and day", () => {
    const incoming = JSON.stringify([
      { habitId: "a", date: "2026-12-19", done: true },
      { habitId: "b", date: "2026-12-19", done: true },
    ])
    const existing = JSON.stringify([{ habitId: "a", date: "2026-12-19", done: false }])
    expect(JSON.parse(mergeStorageValue("daylab:offline:me", incoming, existing))).toEqual([
      { habitId: "b", date: "2026-12-19", done: true },
      { habitId: "a", date: "2026-12-19", done: false },
    ])
  })
  it("merges a pixels year by day", () => {
    expect(JSON.parse(mergeStorageValue("daylab:pixels:2026", '{"d1":1,"d2":2}', '{"d2":5}'))).toEqual({ d1: 1, d2: 5 })
  })
  it("never leaves the site", () => {
    expect(safePath("/en/dashboard")).toBe("/en/dashboard")
    expect(safePath("//evil.example")).toBe("/")
    expect(safePath("https://evil.example")).toBe("/")
    expect(safePath(null, "/en")).toBe("/en")
  })
})

describe("the one-time code", () => {
  it("is long and random", () => {
    const a = newHandoffCode()
    expect(isHandoffCode(a)).toBe(true)
    expect(a).not.toBe(newHandoffCode())
  })
  it("seals and opens a payload; the id is not the code", async () => {
    const code = newHandoffCode()
    const sealed = await sealHandoff(code, { kind: "guest", refreshToken: "secret" })
    expect(sealed).not.toContain("secret")
    expect(await openHandoff(code, sealed)).toEqual({ kind: "guest", refreshToken: "secret" })
    expect(await handoffId(code)).not.toContain(code)
  })
  it("another code can't open it", async () => {
    const sealed = await sealHandoff(newHandoffCode(), { x: 1 })
    expect(await openHandoff(newHandoffCode(), sealed)).toBeNull()
  })
})
