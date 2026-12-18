import { expect, test, type Browser } from "@playwright/test"

/** The live site's demo account (DEMO_EMAIL / DEMO_PASSWORD): not written in the repository. */
function demoAccount() {
  const email = process.env.DEMO_EMAIL
  const password = process.env.DEMO_PASSWORD
  if (!email || !password) throw new Error("Set DEMO_EMAIL and DEMO_PASSWORD (the live demo account) to run this script")
  return { email, password }
}

// Today (dashboard) timing, signed in as the demo account, each run with a cold browser cache.
// Read-only: it signs in once and opens Today, it never taps anything. Checked on the live site
// (2026-12-17, counts before/after): no guests, habits, check-ins, moods, analytics events or
// attribution rows; the only new row is the demo's sign-in session.
// Against the live site: PERF_URL=https://… (default: local build).
// Run: npx playwright test -c rebrand/playwright.config.ts perf-today
const BASE = process.env.PERF_URL ?? "http://localhost:3100"
const RUNS = Number(process.env.PERF_RUNS ?? 4)

async function signIn(browser: Browser) {
  const ctx = await browser.newContext({ baseURL: BASE })
  const p = await ctx.newPage()
  await p.goto("/en/login")
  await p.getByLabel("Email").fill(demoAccount().email)
  await p.getByLabel("Password").fill(demoAccount().password)
  await p.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(p).toHaveURL(/dashboard/)
  const state = await ctx.storageState()
  await ctx.close()
  return state
}

test("today timing", async ({ browser }) => {
  test.setTimeout(10 * 60_000)
  const state = await signIn(browser)
  const rows: Record<string, number | string>[] = []
  for (const profile of ["desktop", "phone"] as const) {
    for (let i = 0; i < RUNS; i++) {
      const ctx = await browser.newContext({
        baseURL: BASE,
        storageState: state,
        ...(profile === "phone" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } }),
      })
      const p = await ctx.newPage()
      const cdp = await ctx.newCDPSession(p)
      await cdp.send("Network.enable")
      let jsBytes = 0, jsFiles = 0, totalBytes = 0, redirects = 0
      const types = new Map<string, string>()
      const connections = new Set<string>()
      const origins = new Set<string>()
      cdp.on("Network.requestWillBeSent", (e) => {
        if (e.redirectResponse) redirects++
        origins.add(new URL(e.request.url).origin)
      })
      cdp.on("Network.responseReceived", (e) => {
        types.set(e.requestId, e.type)
        if (!e.response.fromDiskCache && e.response.connectionId) connections.add(`${e.response.remoteIPAddress}#${e.response.connectionId}`)
      })
      cdp.on("Network.loadingFinished", (e) => {
        totalBytes += e.encodedDataLength
        if (types.get(e.requestId) === "Script") { jsBytes += e.encodedDataLength; jsFiles++ }
      })
      if (profile === "phone") {
        // a mid-range phone on a decent mobile network
        await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
      }
      const t0 = Date.now()
      await p.goto("/en/dashboard", { waitUntil: "commit" })
      const cell = p.locator('[id^=habit-] button[aria-pressed][aria-label^="Mark"]').first()
      await cell.waitFor()
      const cardsVisible = Date.now() - t0
      // hydrated = React has attached to the cell button (a tap would now work)
      await p.waitForFunction(() => {
        const b = document.querySelector('[id^=habit-] button[aria-pressed][aria-label^="Mark"]')
        return !!b && Object.keys(b).some((k) => k.startsWith("__reactFiber") || k.startsWith("__reactProps"))
      }, undefined, { polling: 50, timeout: 60_000 })
      const interactive = Date.now() - t0
      await p.waitForLoadState("networkidle").catch(() => {})
      const nav = await p.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming
        return {
          ttfb: Math.round(n.responseStart),
          htmlDone: Math.round(n.responseEnd),
          fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1),
          // connection set-up before the request (DNS + TCP + TLS), and the request's own wait
          connect: Math.round(n.connectEnd - n.domainLookupStart),
          // the last script finished downloading (relative to navigation start)
          jsDone: Math.round(Math.max(0, ...(performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter((r) => r.initiatorType === "script").map((r) => r.responseEnd))),
        }
      })
      rows.push({ profile, ...nav, cardsVisible, interactive, jsKB: Math.round(jsBytes / 1024), jsFiles, totalKB: Math.round(totalBytes / 1024), redirects, conns: connections.size, origins: origins.size })
      await ctx.close()
    }
  }
  console.table(rows)
  // median, then min–max, per profile
  const spread = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b)
    return `${s[Math.floor(s.length / 2)]} (${s[0]}–${s[s.length - 1]})`
  }
  for (const profile of ["desktop", "phone"]) {
    const r = rows.filter((x) => x.profile === profile)
    console.log(profile, Object.fromEntries(["connect", "ttfb", "fcp", "htmlDone", "jsDone", "cardsVisible", "interactive", "jsKB", "totalKB", "redirects", "conns", "origins"].map((k) => [k, spread(r.map((x) => x[k] as number))])))
  }
})
