import { beforeEach, describe, expect, it, vi } from "vitest"

/*
 * A check-in must survive the visitor leaving mid-request (closing the app, reloading).
 *
 * The Next.js rules this models (next/dist/server/after/after-context.js, revalidate.js):
 * - refresh() throws unless the request is in its "action" phase;
 * - once after() has been called for a request, Next switches that request to its "after" phase
 *   the moment the response closes, and a client that goes away closes it early.
 *
 * toggleHabitLog used to call after() and then await the surprise-reward query before refresh(),
 * so a visitor who left during that query made refresh() throw. The check-in itself was already
 * saved, but the action failed and the error reached the logs.
 */

const next = vi.hoisted(() => ({
  phase: "action" as "action" | "after",
  afterCalled: false,
  closeDuringQuery: false,
  refreshed: 0,
}))

/** The response closes (the visitor left): Next moves the request to "after" if after() was called. */
function closeResponse() {
  if (next.afterCalled) next.phase = "after"
}

vi.mock("server-only", () => ({}))
vi.mock("next/server", () => ({
  after: () => {
    next.afterCalled = true
  },
}))
vi.mock("next/cache", () => ({
  refresh: () => {
    if (next.phase !== "action") throw new Error("refresh can only be called from within a Server Action.")
    next.refreshed++
  },
}))
vi.mock("@/lib/data", () => ({
  getCurrentUser: async () => ({ id: "user-1" }),
  getToday: async () => ({ today: "2026-12-17", timeZone: "Asia/Dushanbe", dayStart: { h: 0 } }),
}))
vi.mock("@/i18n/server", async () => {
  const { getDictionary } = await import("@/i18n")
  return { getActionT: async () => ({ locale: "en", t: getDictionary("en") }) }
})
vi.mock("@/lib/profile-cache", () => ({ invalidatePublicProfile: async () => {} }))
vi.mock("@/lib/pact-nudge", () => ({ nudgePactPartner: async () => {} }))
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    // any query chain resolves to "no error"; the reward query is where the visitor leaves
    const result = { data: null, error: null }
    const chain: Record<string, unknown> = {}
    for (const m of ["insert", "delete", "update", "eq", "select", "single"]) chain[m] = () => chain
    chain.then = (resolve: (v: typeof result) => void) => resolve(result)
    return {
      from: () => chain,
      rpc: async () => {
        if (next.closeDuringQuery) closeResponse()
        return result
      },
    }
  },
}))

const { toggleHabitLog } = await import("./habits")
const HABIT = "6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b"

describe("toggleHabitLog when the visitor leaves mid-request", () => {
  beforeEach(() => {
    Object.assign(next, { phase: "action", afterCalled: false, closeDuringQuery: false, refreshed: 0 })
  })

  it("checks in today and refreshes, even if the response closes during the reward query", async () => {
    next.closeDuringQuery = true
    await expect(toggleHabitLog(HABIT, "2026-12-17", true)).resolves.toEqual({ ok: true })
    expect(next.refreshed).toBe(1)
    expect(next.afterCalled).toBe(true) // the pact nudge is still scheduled
  })

  it("an ordinary check-in still schedules the pact nudge and refreshes", async () => {
    await expect(toggleHabitLog(HABIT, "2026-12-17", true)).resolves.toEqual({ ok: true })
    expect(next.refreshed).toBe(1)
    expect(next.afterCalled).toBe(true)
  })

  it("an undo schedules no nudge", async () => {
    await expect(toggleHabitLog(HABIT, "2026-12-17", false)).resolves.toEqual({ ok: true })
    expect(next.afterCalled).toBe(false)
  })
})
