import { expect, test, type Page } from "@playwright/test"

// Spanish behind its build flag (src/i18n/locales.ts). The default build has it off: the site is
// English + Russian as before and /es/… doesn't exist. `NEXT_PUBLIC_LOCALE_ES=1 npm run e2e --
// e2e/i18n-es.spec.ts` builds with it on (texts are still English until stage 2c).
const SPANISH = process.env.NEXT_PUBLIC_LOCALE_ES === "1"

/** The signed-in sections (the proxy's protected prefixes, plus Experiments). */
const PRIVATE = ["/dashboard", "/progress", "/settings", "/archive", "/habits", "/friends", "/me", "/wrapped", "/experiments"]

const languageButtons = async (page: Page, path: string) => {
  await page.setViewportSize({ width: 390, height: 844 }) // the footer's language buttons (phones)
  await page.goto(path)
  return page.getByRole("group", { name: "Language" }).getByRole("button").allTextContents()
}

test.describe("Spanish off (the default build)", () => {
  test.skip(SPANISH, "this build has Spanish on")

  test("/es/… doesn't exist: a 404, never a loop", async ({ page }) => {
    for (const path of ["/es", "/es/lab", "/es/lab/evening-walk", "/es/dashboard", "/es/me", "/es/guides", "/es/u/Demo"]) {
      const res = await page.goto(path)
      expect(res?.status(), path).toBe(404)
    }
  })

  test("a Spanish browser lands on English", async ({ browser }) => {
    for (const locale of ["es-ES", "es-MX", "es-419"]) {
      const ctx = await browser.newContext({ locale })
      const page = await ctx.newPage()
      await page.goto("/")
      await expect(page, locale).toHaveURL(/\/en$/)
      await ctx.close()
    }
  })

  test("no Spanish in the switcher, hreflang, sitemap or robots", async ({ page, request }) => {
    expect(await languageButtons(page, "/en")).toEqual(["English", "Русский"])
    const html = await (await request.get("/en/lab")).text()
    expect(html).not.toContain('hrefLang="es"')
    expect(await (await request.get("/sitemap.xml")).text()).not.toMatch(/\/es[/<"]/)
    expect(await (await request.get("/robots.txt")).text()).not.toContain("/es/")
  })
})

test.describe("Spanish on (NEXT_PUBLIC_LOCALE_ES=1)", () => {
  test.skip(!SPANISH, "Spanish is off in this build")

  test("every private section asks to sign in, and stays in Spanish", async ({ page }) => {
    for (const path of PRIVATE) {
      await page.goto(`/en${path}`)
      const english = new URL(page.url()).pathname
      await page.goto(`/es${path}`)
      // the same place as in English, in Spanish (/es/login for the protected ones)
      expect(new URL(page.url()).pathname, path).toBe(english.replace(/^\/en/, "/es"))
      if (path !== "/experiments") expect(new URL(page.url()).pathname, path).toBe("/es/login")
    }
  })

  test("Spanish pages open in Spanish's frame, and the language is in hreflang", async ({ page, request }) => {
    for (const path of ["/es", "/es/lab", "/es/lab/evening-walk", "/es/start", "/es/login", "/es/templates/sleep-schedule"]) {
      const res = await page.goto(path)
      expect(res?.status(), path).toBe(200)
      await expect(page.locator("html"), path).toHaveAttribute("lang", "es")
    }
    const html = await (await request.get("/en/lab")).text()
    expect(html).toMatch(/hrefLang="es" href="[^"]*\/es\/lab"/)
    expect(html).toMatch(/hrefLang="x-default" href="[^"]*\/en\/lab"/)
  })

  test("/es/guides is closed: a 404, not in hreflang or the sitemap, and nothing links to it", async ({ page, request }) => {
    for (const path of ["/es/guides", "/es/guides/does-this-habit-work", "/es/guides/how-late-can-you-drink-coffee"]) {
      expect((await page.goto(path))?.status(), path).toBe(404)
    }
    expect(await (await request.get("/en/guides/does-this-habit-work")).text()).not.toContain('hrefLang="es"')
    const sitemap = await (await request.get("/sitemap.xml")).text()
    expect(sitemap).toContain("/es/lab/evening-walk</loc>")
    expect(sitemap).not.toContain("/es/guides")
    // the footer and the templates' "how a fair test works" link only where the guides exist
    await page.goto("/es/templates/sleep-schedule")
    await expect(page.locator('a[href^="/es/guides"]')).toHaveCount(0)
    await page.goto("/en/templates/sleep-schedule")
    await expect(page.locator('a[href^="/en/guides"]').first()).toBeAttached()
  })

  test("every es-* browser lands on /es", async ({ browser }) => {
    for (const locale of ["es-ES", "es-MX", "es-419", "es-AR"]) {
      const ctx = await browser.newContext({ locale })
      const page = await ctx.newPage()
      await page.goto("/")
      await expect(page, locale).toHaveURL(/\/es$/)
      await ctx.close()
    }
  })

  test("the switcher offers Spanish, except on a page not in Spanish yet", async ({ page }) => {
    expect(await languageButtons(page, "/en")).toEqual(["English", "Русский", "Español"])
    expect(await languageButtons(page, "/en/guides")).toEqual(["English", "Русский"])
  })

  test("robots.txt keeps crawlers out of the Spanish app pages", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text()
    expect(robots).toContain("Disallow: /es/dashboard")
  })
})
