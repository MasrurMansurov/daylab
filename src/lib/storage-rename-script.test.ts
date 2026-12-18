import { describe, expect, it } from "vitest"

import { OLD_STORAGE_PREFIX as OLD, STORAGE_PREFIX as NEW, STORAGE_RENAME_SCRIPT } from "./storage-rename-script"

/** A Storage-like map, enough for the script (length, key, getItem, setItem, removeItem). */
function fakeStorage(init: Record<string, string>) {
  const m = new Map(Object.entries(init))
  return {
    get length() {
      return m.size
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    dump: () => Object.fromEntries(m),
  }
}

function run(local: Record<string, string>, session: Record<string, string> = {}) {
  const w = { localStorage: fakeStorage(local), sessionStorage: fakeStorage(session) }
  new Function("window", STORAGE_RENAME_SCRIPT)(w)
  return { local: w.localStorage.dump(), session: w.sessionStorage.dump() }
}

describe("moving browser storage to the new prefix", () => {
  it("moves every old key, in both storages, and leaves others alone", () => {
    const { local, session } = run(
      { [`${OLD}character`]: "off", [`${OLD}push-wanted`]: "1", other: "x" },
      { [`${OLD}tz-synced`]: "Asia/Dushanbe" }
    )
    expect(local).toEqual({ [`${NEW}character`]: "off", [`${NEW}push-wanted`]: "1", other: "x" })
    expect(session).toEqual({ [`${NEW}tz-synced`]: "Asia/Dushanbe" })
  })

  it("keeps unsent offline check-ins", () => {
    const queue = JSON.stringify([{ habitId: "h1", date: "2026-12-18", done: true }])
    const { local } = run({ [`${OLD}offline:anna`]: queue })
    expect(JSON.parse(local[`${NEW}offline:anna`])).toEqual([{ habitId: "h1", date: "2026-12-18", done: true }])
    expect(Object.keys(local).some((k) => k.startsWith(OLD))).toBe(false)
  })

  it("merges two offline queues: the newer action per habit and day wins", () => {
    const old = JSON.stringify([
      { habitId: "h1", date: "2026-12-18", done: true },
      { habitId: "h2", date: "2026-12-18", done: true },
    ])
    const cur = JSON.stringify([{ habitId: "h1", date: "2026-12-18", done: false }])
    const { local } = run({ [`${OLD}offline:me`]: old, [`${NEW}offline:me`]: cur })
    expect(JSON.parse(local[`${NEW}offline:me`])).toEqual([
      { habitId: "h2", date: "2026-12-18", done: true },
      { habitId: "h1", date: "2026-12-18", done: false },
    ])
  })

  it("merges a Year in Pixels year, the new one winning per day", () => {
    const { local } = run({ [`${OLD}pixels:2026`]: '{"2026-01-01":3,"2026-01-02":1}', [`${NEW}pixels:2026`]: '{"2026-01-02":5}' })
    expect(JSON.parse(local[`${NEW}pixels:2026`])).toEqual({ "2026-01-01": 3, "2026-01-02": 5 })
  })

  it("otherwise the new value stays", () => {
    const { local } = run({ [`${OLD}character`]: "off", [`${NEW}character`]: "on" })
    expect(local).toEqual({ [`${NEW}character`]: "on" })
  })

  it("survives broken JSON and does nothing the second time", () => {
    const once = run({ [`${OLD}offline:x`]: "{broken", [`${NEW}offline:x`]: "[]" })
    expect(once.local).toEqual({ [`${NEW}offline:x`]: "[]" })
    expect(run(once.local).local).toEqual(once.local)
  })
})
