import { createClient } from "@supabase/supabase-js"
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test"

import { e2eSupabase } from "./local-db"
import { inbox, newestLink, openEmailLink } from "./mail"

// The domain move (src/lib/domain-move.ts), on one local build: localhost:3200 is the new
// address, old.localhost:3200 the old one — two different sites to the browser, as in production.
// "Signed in on the old address" is made the way people have it: a session cookie there (copied
// from a sign-in on the new address into another browser, which then forgets the original).

const NEW = "http://localhost:3200"
const OLD = "http://old.localhost:3200"
const DEMO = { email: "demo@daylab.dev", password: "daylab-demo" }
const TESTER = { email: "tester@daylab.dev", password: "daylab-tester" }

async function signIn(page: Page, who: { email: string; password: string }) {
  await page.goto(`${NEW}/en/login`)
  await page.getByLabel("Email").fill(who.email)
  await page.getByLabel("Password").fill(who.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/en\/dashboard$/)
}

/** A browser that used Daylab on the old address: the session cookies of `from`, moved to old.localhost. */
async function onOldAddress(browser: Browser, from: BrowserContext, extra: Parameters<Browser["newContext"]>[0] = {}) {
  const cookies = (await from.cookies(NEW)).map((c) => ({ ...c, domain: "old.localhost" }))
  await from.close() // the original browser is gone: only the old address uses this session now
  const ctx = await browser.newContext(extra)
  await ctx.addCookies(cookies)
  return ctx
}

const admin = () => {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false } })
}

test("search engines and new visitors get a permanent redirect; the old address's service worker and APIs stay", async ({ request }) => {
  for (const path of ["/", "/en/u/demo", "/ru/lab/phone-night", "/robots.txt", "/sitemap.xml"]) {
    const res = await request.get(`${OLD}${path}`, { maxRedirects: 0 })
    expect(res.status(), path).toBe(308)
    expect(res.headers().location, path).toBe(`${NEW}${path}`)
  }
  // an email link of the new kind works anywhere: on to the new address, query and all
  const link = await request.get(`${OLD}/auth/confirm?token_hash=abc&type=email`, { maxRedirects: 0 })
  expect(link.headers().location).toBe(`${NEW}/auth/confirm?token_hash=abc&type=email`)
  // kept: the service worker (pushes to old subscriptions) and the one-tap check-in API
  const sw = await request.get(`${OLD}/sw.js`, { maxRedirects: 0 })
  expect(sw.status()).toBe(200)
  expect(await sw.text()).toContain('addEventListener("push"')
  expect((await request.post(`${OLD}/api/checkin`, { maxRedirects: 0, data: {} })).status()).not.toBe(308)
})

test("signed in on the old address: lands signed in on the new one, the code never shows", async ({ browser }) => {
  const first = await browser.newContext()
  await signIn(await first.newPage(), DEMO)
  const old = await onOldAddress(browser, first)
  const page = await old.newPage()
  const handoffRequests: { url: string; referer?: string }[] = []
  page.on("request", (r) => {
    if (r.url().startsWith(`${NEW}/en/handoff`)) handoffRequests.push({ url: r.url(), referer: r.headers().referer })
  })

  await page.goto(`${OLD}/en/progress`)
  await expect(page).toHaveURL(`${NEW}/en/progress`, { timeout: 20_000 })
  await expect(page.getByRole("link", { name: /Today/ }).first()).toBeVisible() // the app, signed in

  // the code travelled in the fragment: not in the request, no Referer, gone from the address bar
  expect(handoffRequests.length).toBeGreaterThan(0)
  for (const r of handoffRequests) {
    expect(r.url).not.toContain("#")
    expect(r.referer ?? "").toBe("")
  }
  expect(page.url()).not.toContain("#")

  // the same account on the new address
  await page.goto(`${NEW}/en/settings`)
  await expect(page.getByLabel("Username")).toHaveValue("demo")
  // and the old address keeps its own session (old notifications' one-tap check-ins need it)
  expect((await old.cookies(OLD)).some((c) => /^sb-[^-]+-auth-token/.test(c.name))).toBe(true)
  await old.close()
})

test("a guest with check-ins and an unsent offline check-in keeps all of it", async ({ browser }) => {
  test.setTimeout(90_000)
  // a guest on the (would-be old) address, with one check-in saved and one still queued offline
  const first = await browser.newContext()
  const guest = await first.newPage()
  await guest.goto(`${NEW}/en/demo`)
  await guest.getByRole("button", { name: "Try without signing up" }).first().click()
  await expect(guest).toHaveURL(/\/dashboard$/, { timeout: 20_000 })
  const cards = guest.locator("[id^=habit-]").filter({ has: guest.locator('button[aria-pressed="false"][aria-label^="Mark"]') })
  const savedId = (await cards.nth(0).getAttribute("id"))!
  const queuedId = (await cards.nth(1).getAttribute("id"))!
  const cell = (p: Page, id: string) => p.locator(`#${id} button[aria-pressed][aria-label^="Mark"]`).first()
  await cell(guest, savedId).click()
  await expect(cell(guest, savedId)).toHaveAttribute("aria-pressed", "true")
  await guest.waitForLoadState("networkidle")
  await first.setOffline(true)
  await cell(guest, queuedId).click()
  const queue = await guest.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith("daylab:offline:")))
  expect(queue.length).toBe(1)
  await guest.evaluate(() => localStorage.setItem("daylab:reminder-sound", "off"))
  await first.setOffline(false)

  // what the old address would hold: the session cookie, the queue and a setting in its storage
  const old = await onOldAddress(browser, first)
  await old.addInitScript(
    ({ entries }) => {
      if (location.host === "old.localhost:3200" && !sessionStorage.getItem("seeded")) {
        for (const [k, v] of entries) localStorage.setItem(k, v)
        localStorage.setItem("daylab:reminder-sound", "off")
        sessionStorage.setItem("seeded", "1")
      }
    },
    { entries: queue }
  )
  const page = await old.newPage()
  await page.goto(`${OLD}/en/dashboard`)
  await expect(page).toHaveURL(`${NEW}/en/dashboard`, { timeout: 20_000 })

  // the same guest, the saved check-in, the queued one sent, the setting carried over
  await expect(page.getByText(/^With no check-ins, your guest data will be deleted in \d+ days/)).toBeVisible()
  await expect(cell(page, savedId)).toHaveAttribute("aria-pressed", "true")
  await expect(cell(page, queuedId)).toHaveAttribute("aria-pressed", "true")
  // (the redesign removed the companion and its switch: the chime is the per-device setting now)
  expect(await page.evaluate(() => localStorage.getItem("daylab:reminder-sound"))).toBe("off")
  await page.reload()
  await expect(cell(page, queuedId)).toHaveAttribute("aria-pressed", "true") // saved, not just shown
  // the old address let go of the guest session (only one place may use its refresh token)
  expect((await old.cookies(OLD)).some((c) => /^sb-[^-]+-auth-token/.test(c.name))).toBe(false)
  await old.close()
})

test("an email sent before the move, with the old address in it, still works", async ({ browser }) => {
  // an account, and a reset email whose link points at the old address (as emails sent before the move do)
  const email = `e2e-move-${Date.now()}@example.com`
  const a = admin()
  await a.auth.admin.createUser({ email, password: `Str3ak!y-${crypto.randomUUID()}`, email_confirm: true })
  const asker = await (await browser.newContext()).newPage()
  await asker.goto(`${NEW}/en/login`)
  await asker.getByRole("button", { name: "Forgot password?" }).click()
  await asker.getByLabel("Email").fill(email)
  await asker.getByRole("button", { name: "Send link" }).click()
  await expect(asker.getByText("Check your inbox")).toBeVisible()
  const link = (await newestLink(email, (await inbox(email)).length)).replaceAll(NEW, OLD).replaceAll(encodeURIComponent(NEW), encodeURIComponent(OLD))
  expect(link.startsWith(`${OLD}/auth/confirm`)).toBe(true)

  const reader = await (await browser.newContext()).newPage()
  await openEmailLink(reader, link)
  await expect(reader).toHaveURL(/^http:\/\/localhost:3200\/en\/reset$/)
  await expect(reader.getByText(`For ${email}.`)).toBeVisible()
  const { data } = await a.auth.admin.listUsers()
  const user = data.users.find((u) => u.email === email)
  if (user) await a.auth.admin.deleteUser(user.id)
})

test("signed in as someone else on the new address: nothing is overwritten, the person chooses", async ({ browser }) => {
  test.setTimeout(90_000)
  const first = await browser.newContext()
  await signIn(await first.newPage(), DEMO)
  const ctx = await onOldAddress(browser, first) // demo on the old address
  const page = await ctx.newPage()
  await signIn(page, TESTER) // tester on the new one, same browser

  await page.goto(`${OLD}/en/dashboard`)
  const choice = page.locator('[data-move-state="conflict"]')
  await expect(choice).toContainText("On this address you're signed in as tester@daylab.dev. The old address sent demo@daylab.dev.", { timeout: 20_000 })
  await choice.getByRole("button", { name: "Stay as tester@daylab.dev" }).click()
  await expect(page).toHaveURL(`${NEW}/en/dashboard`)
  await page.goto(`${NEW}/en/settings`)
  await expect(page.getByLabel("Username")).not.toHaveValue("demo")

  // again, and this time switch
  await page.goto(`${OLD}/en/dashboard`)
  await expect(choice).toBeVisible({ timeout: 20_000 })
  await choice.getByRole("button", { name: "Sign in as demo@daylab.dev" }).click()
  await expect(page).toHaveURL(`${NEW}/en/dashboard`)
  await page.goto(`${NEW}/en/settings`)
  await expect(page.getByLabel("Username")).toHaveValue("demo")
  await ctx.close()
})

test("a code works once, for two minutes; unclaimed ones are cleaned up", async ({ browser }) => {
  const first = await browser.newContext()
  await signIn(await first.newPage(), DEMO)
  const old = await onOldAddress(browser, first)
  const start = async () => {
    const res = await old.request.post(`${OLD}/api/handoff`, { data: { storage: { "daylab:reminder-sound": "off" } }, headers: { Origin: OLD } })
    expect(res.status()).toBe(200)
    return ((await res.json()) as { code: string }).code
  }
  const claim = async (code: string) => {
    const fresh = await browser.newContext()
    const res = await fresh.request.post(`${NEW}/api/handoff/claim`, { data: { code }, headers: { Origin: NEW } })
    const body = (await res.json()) as { status: string }
    await fresh.close()
    return body.status
  }

  // once
  const code = await start()
  expect(await claim(code)).toBe("ok")
  expect(await claim(code)).toBe("expired")

  // not after its two minutes
  const late = await start()
  const a = admin()
  await a.from("domain_handoffs").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).neq("id", "")
  expect(await claim(late)).toBe("expired")

  // unclaimed rows go: the next hand-over clears expired ones (the cron job does it every 5 minutes too)
  await start()
  const { data: rows } = await a.from("domain_handoffs").select("expires_at")
  expect(rows!.every((r) => new Date(r.expires_at as string).getTime() > Date.now())).toBe(true)
  // another site can't start a hand-over for this browser
  expect((await old.request.post(`${OLD}/api/handoff`, { data: { storage: {} }, headers: { Origin: "https://evil.example" } })).status()).toBe(403)
  await old.close()
})

test("the installed app on the old address asks to be installed again, then moves on a tap", async ({ browser }) => {
  const first = await browser.newContext()
  await signIn(await first.newPage(), DEMO)
  const old = await onOldAddress(browser, first)
  // the Home Screen app: display-mode standalone
  await old.addInitScript(() => {
    const real = window.matchMedia.bind(window)
    window.matchMedia = (q: string) => (q.includes("display-mode: standalone") ? ({ ...real(q), matches: true } as MediaQueryList) : real(q))
  })
  const page = await old.newPage()
  await page.goto(`${OLD}/en/dashboard`)
  const screen = page.locator('[data-move-state="app"]')
  await expect(screen).toContainText("Daylab has moved to localhost:3200")
  await expect(screen).toContainText("Install the app again from there, then remove this icon.")
  await page.waitForTimeout(500)
  await expect(page).toHaveURL(`${OLD}/en/dashboard`) // nothing happens without a tap
  await screen.getByRole("button", { name: "Open localhost:3200" }).click()
  await expect(page).toHaveURL(`${NEW}/en/dashboard`, { timeout: 20_000 })
  await old.close()
})

test("if Supabase doesn't answer during the claim, nothing is decided and the code still works", async ({ browser }) => {
  const first = await browser.newContext()
  await signIn(await first.newPage(), DEMO)
  const old = await onOldAddress(browser, first)
  const page = await old.newPage()
  // the first claim gets the server's "unavailable" answer (as when Supabase is down)
  let failed = false
  await page.route(`${NEW}/api/handoff/claim`, async (route) => {
    if (failed) return route.continue()
    failed = true
    await route.fulfill({ status: 503, json: { status: "unavailable" } })
  })
  await page.goto(`${OLD}/en/progress`)
  const screen = page.locator('[data-move-state="unavailable"]')
  await expect(screen).toContainText("Couldn't move your data just now.", { timeout: 20_000 })
  expect(page.url()).not.toContain("#") // the code still left the address bar
  await screen.getByRole("button", { name: "Try again" }).click()
  await expect(page).toHaveURL(`${NEW}/en/progress`)
  await page.goto(`${NEW}/en/settings`)
  await expect(page.getByLabel("Username")).toHaveValue("demo")
  await old.close()
})
