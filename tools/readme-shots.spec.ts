import { expect, test, type Browser, type BrowserContextOptions, type Page } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"

import { en } from "../src/i18n/dictionaries/en"
import { analyze, anyProtocol, assignment, pairs, seasonFor, type RollingProtocol } from "../src/lib/lab"
import { seededRandom } from "../src/lib/stats"
import { labCopy } from "../src/lib/lab-copy"
import { e2eSupabase } from "../e2e/local-db"
import { daytimeZone } from "../e2e/zones"

// The README's screenshots (docs/screenshots/), on the LOCAL database with sample data, English interface.
// The demo account (made afresh by e2e/global-setup.ts: four habits and their history) gets two experiments:
// a finished "no caffeine after 2 pm" whose honest answer is "no clear difference", and a running
// "no screens in the last hour" on its ninth night with this morning not rated yet. No January result
// anywhere: the January season hasn't happened.
// Run: npm run e2e -- -c tools/local.config.ts
const OUT = "docs/screenshots"
// the middle of the day there, so the morning rating is open and "today" holds for the whole run
const TZ = daytimeZone("Europe/Berlin", "Asia/Dushanbe", "America/New_York")
const day = (offset: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(Date.now() + offset * 86_400_000))

function admin() {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false, autoRefreshToken: false } })
}

async function demo(browser: Browser, opts: BrowserContextOptions) {
  const ctx = await browser.newContext({ reducedMotion: "reduce", timezoneId: TZ, ...opts })
  const p = await ctx.newPage()
  await p.goto("/en/login")
  await p.getByLabel("Email").fill("demo@daylab.dev")
  await p.getByLabel("Password").fill("daylab-demo")
  await p.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(p).toHaveURL(/dashboard/)
  // the server decides "today" by the time-zone cookie, set after the first page
  await expect.poll(async () => decodeURIComponent((await ctx.cookies()).find((c) => c.name === "tz")?.value ?? "")).toBe(TZ)
  return { ctx, p }
}

async function settle(p: Page) {
  await p.waitForLoadState("networkidle").catch(() => {})
  await p.waitForTimeout(500)
}

test("readme screenshots", async ({ browser }) => {
  test.setTimeout(10 * 60_000)
  const a = admin()
  const { data: profile } = await a.from("profiles").select("id").eq("username", "demo").single()
  const id = profile!.id as string

  // 1. A finished 28-night experiment: no caffeine after 2 pm, from 40 days ago (its last morning was 12 days ago).
  const caffeine = anyProtocol("no-late-caffeine") as RollingProtocol
  const joined = day(-40)
  const row = await a.from("experiments").insert({ user_id: id, protocol: caffeine.slug, joined_on: joined }).select("seed").single()
  expect(row.error).toBeNull()
  const seed = row.data!.seed as string
  const season = seasonFor(caffeine, joined)
  // ordinary mornings either way (3 ± a point or two). Picked so that the same analysis the page runs calls it
  // "no clear difference" with the range plainly on both sides of zero, as such a result usually looks.
  let ratings: { user_id: string; day: string; mood: number; energy: number }[] = []
  let found = false
  for (let attempt = 0; attempt < 500 && !found; attempt++) {
    const random = seededRandom(`readme:${attempt}`)
    ratings = Array.from({ length: 28 }, (_, night) => {
      const v = Math.min(5, Math.max(1, Math.round(3.2 + (random() + random() + random() - 1.5) * 1.8)))
      return { user_id: id, day: day(-40 + night + 1), mood: Math.min(5, v + 1), energy: v }
    })
    const r = analyze(season, seed, pairs(season, seed, joined, new Map(ratings.map((x) => [x.day, { mood: x.mood, energy: x.energy }])), day(0)))
    found = r.level === "unclear" && r.interval[0] <= -0.3 && r.interval[1] >= 0.3 && Math.abs(r.diff) <= 0.3
  }
  expect(found, "sample mornings that read as no clear difference").toBe(true)
  expect((await a.from("daily_moods").upsert(ratings)).error).toBeNull()

  // 2. A running one: no screens in the last hour before bed, joined 8 days ago, so tonight is night 9 of 28;
  //    the past mornings rated, this one not yet (Today asks for it).
  //    A layout whose first eight nights have both kinds, so the strip shows what the nights look like.
  const screens = anyProtocol("screens-off") as RollingProtocol
  for (let attempt = 0; ; attempt++) {
    const running = await a.from("experiments").insert({ user_id: id, protocol: screens.slug, joined_on: day(-8) }).select("id, seed").single()
    expect(running.error).toBeNull()
    const nights = assignment(seasonFor(screens, day(-8)), running.data!.seed as string).slice(0, 8)
    if (nights.filter((c) => c === "B").length >= 4 || attempt === 30) break
    expect((await a.from("experiments").delete().eq("id", running.data!.id)).error).toBeNull()
  }
  const energy = [3, 4, 3, 4, 4, 3, 4, 3]
  expect((await a.from("daily_moods").upsert(energy.map((v, i) => ({ user_id: id, day: day(-8 + i), mood: v, energy: v })))).error).toBeNull()
  expect((await a.from("daily_moods").delete().eq("user_id", id).eq("day", day(0))).error).toBeNull()

  // 3. Today, desktop, light and dark (shown by the README's <picture> by the reader's theme)
  for (const colorScheme of ["light", "dark"] as const) {
    const { ctx, p } = await demo(browser, { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme })
    await settle(p)
    await expect(p.getByRole("main")).toContainText(en.lab.night(9, 28))
    await p.screenshot({ path: `${OUT}/today-${colorScheme}.png` })
    await ctx.close()
  }

  // the rest in both themes too: the README shows the reader's (`name.png` light, `name-dark.png` dark)
  for (const colorScheme of ["light", "dark"] as const) {
    const suffix = colorScheme === "dark" ? "-dark" : ""

    // 4. The finished experiment's card on Experiments: the verdict, the range and every morning as a dot
    {
      const { ctx, p } = await demo(browser, { viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2, colorScheme })
      await p.goto("/en/experiments")
      await settle(p)
      const card = p.locator("article").filter({ has: p.getByRole("heading", { name: labCopy(en, caffeine).title }) })
      await expect(card).toContainText(en.experiments.verdict.unclear)
      await card.screenshot({ path: `${OUT}/experiment-result${suffix}.png` })
      await ctx.close()
    }

    // 5. A phone: Today, Experiments, Progress (390 × 844 at 2×)
    {
      const { ctx, p } = await demo(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme })
      for (const [name, path] of [["phone-today", "/en/dashboard"], ["phone-experiments", "/en/experiments"], ["phone-progress", "/en/progress"]]) {
        await p.goto(path)
        await settle(p)
        await p.screenshot({ path: `${OUT}/${name}${suffix}.png` })
      }
      await ctx.close()
    }
  }
})
