import { createClient } from "@supabase/supabase-js"
import { expect, test, type Page } from "@playwright/test"

import { e2eSupabase } from "./local-db"
import { newestLink, oldStyleLink } from "./mail"

// Spanish behind its build flag (src/i18n/locales.ts). The default build has it off: the site is
// English + Russian as before and /es/… doesn't exist. `NEXT_PUBLIC_LOCALE_ES=1 npm run e2e --
// e2e/i18n-es.spec.ts` builds with it on (Spanish texts since stage 2c).
const SPANISH = process.env.NEXT_PUBLIC_LOCALE_ES === "1"

/** The signed-in sections (the proxy's protected prefixes, plus Experiments). */
const PRIVATE = ["/dashboard", "/progress", "/settings", "/archive", "/habits", "/friends", "/me", "/wrapped", "/experiments"]

const admin = () => {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false } })
}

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

  test("no Spanish page links to /es/guides (the founder's decision 5), on every page of the sitemap", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text()
    const pages = [...sitemap.matchAll(/<loc>[^<]*?(\/es(?:\/[^<]*)?)<\/loc>/g)].map((m) => m[1])
    expect(pages.length).toBeGreaterThan(10)
    for (const path of pages) {
      const html = await (await request.get(path)).text()
      expect(html, path).not.toContain('href="/es/guides')
    }
  })

  test("a guest who starts in Spanish has Spanish in the account's metadata (for the emails)", async ({ page }) => {
    const since = new Date()
    await page.goto("/es/start")
    await page.getByRole("button", { name: "Beber un vaso de agua" }).click()
    await page.getByRole("button", { name: "Saltar" }).click()
    await expect(page).toHaveURL(/\/es\/dashboard$/, { timeout: 20_000 })
    const { data } = await admin().auth.admin.listUsers({ perPage: 200 })
    const guest = data.users.filter((u) => u.is_anonymous && new Date(u.created_at) >= since)
    expect(guest.length).toBeGreaterThan(0)
    expect(guest.at(-1)?.user_metadata?.daylab_locale).toBe("es")
  })

  test("choosing Spanish in Settings writes it into the account (and back), not on every app open", async ({ page }) => {
    const a = admin()
    const tester = async () => {
      const { data } = await a.auth.admin.listUsers({ perPage: 200 })
      return data.users.find((u) => u.email === "tester@daylab.dev")!
    }
    await page.goto("/en/login")
    await page.getByLabel("Email").fill("tester@daylab.dev")
    await page.getByLabel("Password").fill("daylab-tester")
    await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
    await expect(page).toHaveURL(/\/en\/dashboard$/)
    // opening the app doesn't touch the account
    expect((await tester()).user_metadata?.daylab_locale).toBeUndefined()

    await page.goto("/en/settings")
    await page.getByRole("radiogroup", { name: "Language" }).getByRole("radio", { name: "Español" }).click()
    await expect(page).toHaveURL(/\/es\/settings/)
    await expect.poll(async () => (await tester()).user_metadata?.daylab_locale).toBe("es")
    // the page is in Spanish now
    await page.getByRole("radiogroup", { name: "Idioma" }).getByRole("radio", { name: "English" }).click()
    await expect(page).toHaveURL(/\/en\/settings/)
    await expect.poll(async () => (await tester()).user_metadata?.daylab_locale).toBe("en")
  })

  // /auth/callback writes the page's language into an account that has none (an OAuth sign-up:
  // Google can't carry our metadata). Google can't run locally, so the same branch through a
  // link of the old kind, which also comes back through /auth/callback?code=…
  test("an account without a language gets the page's language once it comes back through /auth/callback", async ({ page }) => {
    const a = admin()
    const email = `e2e-es-callback-${Date.now()}@example.com`
    const { data } = await a.auth.admin.createUser({ email, password: "Es-callback-Pass-1", email_confirm: true })
    try {
      expect(data.user!.user_metadata?.daylab_locale).toBeUndefined()
      await page.goto("/es/login")
      await page.getByRole("button", { name: "¿Olvidaste tu contraseña?" }).click()
      await page.getByLabel("Correo electrónico").fill(email)
      await page.getByRole("button", { name: "Enviar enlace" }).click()
      await page.goto(oldStyleLink(await newestLink(email), "recovery"))
      await expect(page).toHaveURL(/\/es\/reset$/)
      const { data: after } = await a.auth.admin.getUserById(data.user!.id)
      expect(after.user?.user_metadata?.daylab_locale).toBe("es")
    } finally {
      await a.auth.admin.deleteUser(data.user!.id)
    }
  })

  test("robots.txt keeps crawlers out of the Spanish app pages", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text()
    expect(robots).toContain("Disallow: /es/dashboard")
  })
})

// The language is written with updateUser({ data: { daylab_locale } }): Supabase merges user
// metadata, so the day's start (day_start, set the same way) stays. Local stack, whatever the flag.
test("writing the language into user metadata keeps what's already there", async () => {
  const a = admin()
  const email = `locale-merge-${Date.now()}@daylab.dev`
  const password = "locale-merge-pass-1"
  const { data: created, error } = await a.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { day_start: 4 } })
  expect(error).toBeNull()
  try {
    const { url, key } = e2eSupabase()
    const user = createClient(url, key, { auth: { persistSession: false } })
    expect((await user.auth.signInWithPassword({ email, password })).error).toBeNull()
    expect((await user.auth.updateUser({ data: { daylab_locale: "es" } })).error).toBeNull()
    const { data } = await a.auth.admin.getUserById(created.user!.id)
    expect(data.user?.user_metadata).toMatchObject({ day_start: 4, daylab_locale: "es" })
  } finally {
    await a.auth.admin.deleteUser(created.user!.id)
  }
})

// public/sw.js is the same file in every build: a page it has never seen, opened offline, gets
// "no connection" in Spanish under /es/… and the old English + Russian page everywhere else.
test("offline: a page never opened gets the old offline page, in Spanish under /es/…", async ({ page, context }) => {
  await page.goto("/en/lab")
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload() // now the service worker answers this tab's navigations
  try {
    await context.setOffline(true)
    await page.goto("/en/templates/journaling")
    await expect(page.getByRole("heading", { name: "You're offline · Нет сети" })).toBeVisible()
    await expect(page.locator("html")).not.toHaveAttribute("lang", /./)
    await page.goto("/es/templates/journaling")
    await expect(page.getByRole("heading", { name: "Sin conexión" })).toBeVisible()
    await expect(page.getByText("Abre Daylab una vez con conexión y la próxima vez funcionará sin ella.")).toBeVisible()
    await expect(page.locator("html")).toHaveAttribute("lang", "es")
  } finally {
    await context.setOffline(false)
  }
})
