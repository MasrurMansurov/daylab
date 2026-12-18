import { expect, test } from "@playwright/test"

/** The live site's demo account (DEMO_EMAIL / DEMO_PASSWORD): not written in the repository. */
function demoAccount() {
  const email = process.env.DEMO_EMAIL
  const password = process.env.DEMO_PASSWORD
  if (!email || !password) throw new Error("Set DEMO_EMAIL and DEMO_PASSWORD (the live demo account) to run this script")
  return { email, password }
}

// Full-page screenshots of the key routes at 375 / 768 / 1440, light and dark.
// SHOTS_OUT=after (default) | before; SHOTS_ONLY=comma-separated route filter; SHOTS_WIDTHS=375,1440
const OUT = `rebrand/screenshots/${process.env.SHOTS_OUT ?? "after"}`
const PUBLIC = ["/en", "/ru", "/en/login", "/en/lab", "/en/lab/phone-night", "/en/templates", "/en/demo", "/en/u/demo", "/en/year-in-pixels", "/en/c/january-2027", "/en/privacy", "/en/leaderboard", "/en/no-such-page"]
const APP = ["/en/dashboard", "/en/progress", "/en/friends", "/en/me", "/en/settings", "/en/archive", "HABIT"]
const WIDTHS = (process.env.SHOTS_WIDTHS ?? "375,768,1440").split(",").map(Number)
const SCHEMES = (process.env.SHOTS_SCHEMES ?? "light,dark").split(",") as ("light" | "dark")[]
const ONLY = process.env.SHOTS_ONLY?.split(",")
const want = (r: string) => !ONLY || ONLY.some((o) => r.includes(o))
const name = (r: string) => r.replace(/^\//, "").replace(/\//g, "_") || "root"

test("shots", async ({ browser }) => {
  for (const scheme of SCHEMES) {
    for (const w of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme, reducedMotion: "reduce" })
      const p = await ctx.newPage()
      for (const r of PUBLIC.filter(want)) {
        await p.goto(r)
        await p.waitForLoadState("networkidle").catch(() => {})
        await p.screenshot({ path: `${OUT}/${name(r)}-${w}-${scheme}.png`, fullPage: true })
      }
      if (APP.some(want)) {
        await p.goto("/en/login")
        await p.getByLabel("Email").fill(demoAccount().email)
        await p.getByLabel("Password").fill(demoAccount().password)
        await p.getByRole("button", { name: "Sign in", exact: true }).last().click()
        await expect(p).toHaveURL(/dashboard/)
        for (const r of APP.filter(want)) {
          if (r === "HABIT") {
            await p.goto("/en/dashboard")
            const href = await p.locator('a[href*="/habits/"]').first().getAttribute("href")
            if (!href) continue
            await p.goto(href)
          } else await p.goto(r)
          await p.waitForLoadState("networkidle").catch(() => {})
          await p.screenshot({ path: `${OUT}/app_${name(r === "HABIT" ? "/en/habit" : r)}-${w}-${scheme}.png`, fullPage: true })
        }
      }
      await ctx.close()
    }
  }
})
