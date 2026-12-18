import { expect, test, type BrowserContext, type Page, type Route } from "@playwright/test"

// The demo guest's "Save progress" dialog loads its code on demand (src/components/lazy-dialog.tsx)
// and must answer every tap: on a slow connection, when the code fails to load, and when the tap
// comes before the page is alive. Opens the dialog only; the guest is deleted at the end.
let guest: Awaited<ReturnType<BrowserContext["storageState"]>>

test.beforeAll(async ({ browser }) => {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto("/en/demo")
  await page.getByRole("button", { name: "Try without signing up" }).first().click()
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 })
  guest = await ctx.storageState()
  await ctx.close()
})

test.afterAll(async ({ browser }) => {
  // delete the guest (works like for an account)
  const ctx = await browser.newContext({ storageState: guest })
  const page = await ctx.newPage()
  await page.goto("/en/settings")
  const username = await page.getByLabel("Username").inputValue()
  await page.getByRole("button", { name: "Delete account…" }).click()
  const del = page.getByRole("dialog")
  await del.getByLabel("Username").fill(username)
  await del.getByRole("button", { name: "Delete forever" }).click()
  await expect(page).toHaveURL(/\/en$|\/$/, { timeout: 15_000 })
  await ctx.close()
})

// the service worker would answer script requests out of reach of page.route: block it (a first visit)
test.use({ storageState: async ({}, provide) => provide(guest), serviceWorkers: "block" })

const save = (page: Page) => page.getByRole("button", { name: "Save progress" })
const dialog = (page: Page) => page.getByRole("dialog")

/** Today as the guest, hydrated, with `onLaterChunk` handling the dialog code's requests. */
async function guestToday(page: Page, onLaterChunk: (route: Route) => Promise<void>) {
  let armed = false
  await page.route("**/_next/static/chunks/**/*.js", (route) => (armed ? onLaterChunk(route) : route.continue()))
  // by DOMContentLoaded the page has asked for its own scripts; the dialog code comes later
  await page.goto("/en/dashboard", { waitUntil: "domcontentloaded" })
  armed = true
  await expect(save(page)).toBeVisible()
  await expect.poll(() => save(page).evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps")))).toBe(true)
}

test("guest: a tap while the code is on its way opens the dialog at once", async ({ page }) => {
  let release!: () => void
  const gate = new Promise<void>((r) => (release = r))
  await guestToday(page, async (route) => {
    await gate
    await route.continue()
  })
  await save(page).click()
  await expect(dialog(page).getByRole("heading", { name: "Opening…" })).toBeVisible({ timeout: 1000 })
  release()
  await expect(dialog(page).getByLabel("Email")).toBeVisible()
  await expect(dialog(page)).toHaveCount(1)
})

test("guest: when the code fails to load, it says so; Try again recovers", async ({ page }) => {
  let fail = true
  await guestToday(page, async (route) => (fail ? route.abort("failed") : route.continue()))
  await save(page).click()
  await expect(dialog(page).getByRole("heading", { name: "This window didn't load" })).toBeVisible()
  await expect(dialog(page).getByRole("button", { name: "Reload the page" })).toBeVisible()
  fail = false
  await dialog(page).getByRole("button", { name: "Try again" }).click()
  await expect(dialog(page).getByLabel("Email")).toBeVisible()
})

test("guest, slow phone: Save progress tapped before the page comes alive still opens", async ({ browser }) => {
  test.slow()
  const ctx = await browser.newContext({ storageState: guest, serviceWorkers: "block", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
  await page.goto("/en/dashboard", { waitUntil: "commit" })
  await save(page).waitFor()
  expect(await save(page).evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps"))), "tap must land before hydration").toBe(false)
  await save(page).tap({ force: true })
  await expect(dialog(page).getByLabel("Email")).toBeVisible({ timeout: 20_000 })
  await expect(page.locator("[data-early-tapped]")).toHaveCount(0)
  await ctx.close()
})
