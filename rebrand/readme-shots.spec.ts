import { writeFileSync } from "node:fs"
import { expect, test, type Browser, type BrowserContextOptions, type Page } from "@playwright/test"

/** The live site's demo account (DEMO_EMAIL / DEMO_PASSWORD): not written in the repository. */
function demoAccount() {
  const email = process.env.DEMO_EMAIL
  const password = process.env.DEMO_PASSWORD
  if (!email || !password) throw new Error("Set DEMO_EMAIL and DEMO_PASSWORD (the live demo account) to run this script")
  return { email, password }
}

// README screenshots (docs/screenshots/), same file names and sizes as before.
// Uses the public demo account and only reads (the check-in GIF is rebrand/checkin-gif.spec.ts,
// which runs against the local test database).
// Run: npx playwright test -c rebrand/playwright.config.ts readme-shots
const OUT = "docs/screenshots"
const INVITE = process.env.INVITE_CODE ?? "ho1b2rhy"

async function demo(browser: Browser, opts: BrowserContextOptions) {
  const ctx = await browser.newContext({ reducedMotion: "reduce", ...opts })
  const p = await ctx.newPage()
  await p.goto("/en/login")
  await p.getByLabel("Email").fill(demoAccount().email)
  await p.getByLabel("Password").fill(demoAccount().password)
  await p.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(p).toHaveURL(/dashboard/)
  return { ctx, p }
}
const settle = async (p: Page) => {
  await p.waitForLoadState("networkidle").catch(() => {})
  await p.waitForTimeout(400)
}

test("readme", async ({ browser }) => {
  test.setTimeout(10 * 60_000)
  for (const scheme of ["light", "dark"] as const) {
    const { ctx, p } = await demo(browser, { viewport: { width: 1280, height: 800 }, colorScheme: scheme })
    await settle(p)
    await p.screenshot({ path: `${OUT}/dashboard-${scheme}.png` })
    if (scheme === "light") {
      await p.goto("/en/progress"); await settle(p)
      await p.screenshot({ path: `${OUT}/progress.png`, fullPage: true })
      await p.goto("/en/leaderboard"); await settle(p)
      await p.screenshot({ path: `${OUT}/leaderboard.png` })
      await p.goto("/en/lab/phone-night"); await settle(p)
      await p.screenshot({ path: `${OUT}/lab.png` })
      const card = await p.request.get("/api/share-card?period=month&locale=en")
      writeFileSync(`${OUT}/share-card.png`, await card.body())
    } else {
      await p.goto("/en/u/demo"); await settle(p)
      await p.screenshot({ path: `${OUT}/public-profile.png` })
    }
    await ctx.close()
  }
  // phone: Today and the year recap (390 × 844 at 2×)
  const phone = await demo(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark", isMobile: true, hasTouch: true })
  await settle(phone.p)
  await phone.p.screenshot({ path: `${OUT}/mobile.png` })
  await phone.p.goto("/en/wrapped"); await settle(phone.p)
  await phone.p.screenshot({ path: `${OUT}/wrapped.png` })
  await phone.ctx.close()
  // an invite, as someone without an account sees it
  const visitor = await browser.newContext({ viewport: { width: 540, height: 560 }, colorScheme: "light", reducedMotion: "reduce" })
  const v = await visitor.newPage()
  await v.goto(`/en/i/${INVITE}`); await settle(v)
  await v.screenshot({ path: `${OUT}/invite.png` })
  await visitor.close()
})
