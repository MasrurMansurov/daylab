import { expect, test, type Page, type Route } from "@playwright/test"

// Today's dialogs load their code on demand (src/components/lazy-dialog.tsx). A tap must never
// be lost: before the code arrives the dialog opens with a placeholder, and if the code can't
// load it says why and offers a way forward. Opens dialogs only — never saves anything.
const DEMO = { email: "demo@daylab.dev", password: "daylab-demo" }

let session: Awaited<ReturnType<import("@playwright/test").BrowserContext["storageState"]>>

test.beforeAll(async ({ browser }) => {
  // sign in once, in a separate context: the test pages start with an empty cache
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto("/login")
  await page.getByLabel("Email").fill(DEMO.email)
  await page.getByLabel("Password").fill(DEMO.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
  session = await ctx.storageState()
  await ctx.close()
})

// the app's service worker answers script requests itself, out of reach of page.route; block it,
// as on a first visit (once it has cached the dialog code, dialogs open even offline)
test.use({ storageState: async ({}, provide) => provide(session), serviceWorkers: "block" })

/**
 * Today, loaded and hydrated, with `onLaterChunk` handling the dialog code's requests.
 * (Routing is on from the start, which also turns off the HTTP cache.)
 */
async function todayWith(page: Page, onLaterChunk: (route: Route) => Promise<void>, path = "/dashboard", buttonText = "New habit") {
  let armed = false
  await page.route("**/_next/static/chunks/**/*.js", (route) => (armed ? onLaterChunk(route) : route.continue()))
  // by DOMContentLoaded the page has asked for all of its own scripts; the dialog code comes
  // later (on idle, right after hydration), so everything after this point is dialog code
  await page.goto(path, { waitUntil: "domcontentloaded" })
  armed = true
  if (path === "/dashboard") await expect(page.locator("[id^=habit-]").first()).toBeVisible()
  // hydrated: React is attached to the button
  await page.waitForFunction((text) => {
    const b = [...document.querySelectorAll("button")].find((x) => x.textContent?.includes(text))
    return !!b && Object.keys(b).some((k) => k.startsWith("__reactProps"))
  }, buttonText)
}

const dialog = (page: Page) => page.getByRole("dialog")

const openers = [
  { name: "new habit", open: (p: Page) => p.getByRole("button", { name: "New habit" }).click(), ready: (p: Page) => dialog(p).getByLabel("Name") },
  // Share moved from Today to Progress in the redesign
  { name: "share", path: "/progress", text: "Share", open: (p: Page) => p.getByRole("button", { name: "Share" }).click(), ready: (p: Page) => dialog(p).getByRole("heading", { name: "Share your progress" }) },
  {
    name: "edit habit",
    open: async (p: Page) => {
      await p.locator("[id^=habit-]").first().getByRole("button", { name: "Habit actions" }).click()
      await p.getByRole("menuitem", { name: "Edit" }).click()
    },
    ready: (p: Page) => dialog(p).getByLabel("Name"),
  },
]

for (const o of openers) {
  test(`${o.name}: a tap while the code is on its way opens the dialog at once`, async ({ page }) => {
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    await todayWith(
      page,
      async (route) => {
        await gate
        await route.continue()
      },
      "path" in o ? o.path : undefined,
      "text" in o ? o.text : undefined
    )
    await o.open(page)
    // at once: the placeholder, not silence
    await expect(dialog(page)).toBeVisible({ timeout: 1000 })
    await expect(dialog(page).getByRole("heading", { name: "Opening…" })).toBeVisible()
    release()
    // the real dialog takes its place, still open
    await expect(o.ready(page)).toBeVisible()
    await expect(dialog(page)).toHaveCount(1)
  })
}

test("new habit: when the code fails to load, it says so; Try again recovers", async ({ page }) => {
  let fail = true
  await todayWith(page, async (route) => (fail ? route.abort("failed") : route.continue()))
  await page.getByRole("button", { name: "New habit" }).click()
  await expect(dialog(page).getByRole("heading", { name: "This window didn't load" })).toBeVisible()
  await expect(dialog(page).getByRole("button", { name: "Reload the page" })).toBeVisible()
  fail = false
  await dialog(page).getByRole("button", { name: "Try again" }).click()
  await expect(dialog(page).getByLabel("Name")).toBeVisible()
})

test("new habit: offline, it says there's no connection and retries once back online", async ({ page, context }) => {
  let offline = true
  await todayWith(page, (route) => (offline ? route.abort("internetdisconnected") : route.continue()))
  await context.setOffline(true)
  await page.getByRole("button", { name: "New habit" }).click()
  await expect(dialog(page).getByRole("heading", { name: "No connection" })).toBeVisible()
  offline = false
  await context.setOffline(false) // fires "online": no tap needed
  await expect(dialog(page).getByLabel("Name")).toBeVisible()
})

// A slow phone shows Today's buttons a second or two before React attaches to them; a tap in
// that window used to vanish. Now it's remembered (src/components/early-tap.tsx).
const earlyTaps = [
  { name: "new habit", button: (p: Page) => p.getByRole("button", { name: "New habit" }), opened: (p: Page) => dialog(p) },
  { name: "share", path: "/progress", button: (p: Page) => p.getByRole("button", { name: "Share" }), opened: (p: Page) => dialog(p) },
  // on a phone the note lives in this menu
  { name: "habit menu", button: (p: Page) => p.locator("[id^=habit-]").first().getByRole("button", { name: "Habit actions" }), opened: (p: Page) => p.getByRole("menu") },
]

for (const e of earlyTaps) {
  test(`slow phone: ${e.name} tapped before the page comes alive still opens`, async ({ browser }) => {
    test.slow()
    const ctx = await browser.newContext({ storageState: session, serviceWorkers: "block", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
    await page.goto(("path" in e && e.path) || "/dashboard", { waitUntil: "commit" })
    const button = e.button(page)
    await button.waitFor()
    // the point of the test: React isn't attached yet
    expect(await button.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps")))).toBe(false)
    await button.tap({ force: true })
    await expect(button).toHaveAttribute("data-early-tapped", "")
    await expect(e.opened(page)).toBeVisible({ timeout: 15_000 })
    // no longer marked pressed (an open dialog hides the page from role queries, hence CSS)
    await expect(page.locator("[data-early-tapped]")).toHaveCount(0)
    await ctx.close()
  })
}
