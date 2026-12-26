import { expect, test, type Page } from "@playwright/test"

async function signIn(page: Page) {
  await page.goto("/login")
  await page.getByLabel("Email").fill("demo@daylab.dev")
  await page.getByLabel("Password").fill("daylab-demo")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

test("one main navigation: four sections — the sidebar on desktop, the tab bar on phones", async ({ page, isMobile }) => {
  await signIn(page)

  // exactly one "Main" landmark in the page — the sidebar or the tab bar, never both
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1)
  const nav = page.getByRole("navigation", { name: "Main" })
  await expect(nav.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page")
  // the redesign: Today · Experiments · Progress · Profile everywhere; no Friends or Leaderboard item
  await expect(nav.getByRole("link")).toHaveCount(4)
  await expect(nav.getByRole("link", { name: "Leaderboard" })).toHaveCount(0)
  await expect(nav.getByRole("link", { name: "Friends" })).toHaveCount(0)
  await expect(nav.getByRole("link", { name: "Profile" })).toBeVisible()

  await nav.getByRole("link", { name: "Experiments" }).click()
  await expect(page).toHaveURL(/\/experiments$/)
  await expect(page.getByRole("heading", { level: 1, name: "Experiments" })).toBeVisible()
  await expect(nav.getByRole("link", { name: "Experiments" })).toHaveAttribute("aria-current", "page")

  await nav.getByRole("link", { name: "Progress" }).click()
  await expect(page).toHaveURL(/\/progress$/)
  await expect(page.getByRole("heading", { level: 1, name: "Progress" })).toBeVisible()
  await expect(nav.getByRole("link", { name: "Progress" })).toHaveAttribute("aria-current", "page")

  // friends (with pacts and challenges) live in Profile; the leaderboard only by its address
  await page.goto("/me")
  await page.getByRole("link", { name: /^Friends/ }).click()
  await expect(page).toHaveURL(/\/friends$/)
  await expect(nav.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page")
  await page.goto("/leaderboard")
  await expect(page.getByRole("heading", { level: 1, name: "Leaderboard" })).toBeVisible()

  await page.goto("/progress")
  if (isMobile) {
    // the tab bar never covers the end of the page
    const padding = await page.evaluate(() => parseFloat(getComputedStyle(document.body).paddingBottom))
    expect(padding).toBeGreaterThanOrEqual(64)
    // Profile: archive, settings, tools and sign-out in one place
    await nav.getByRole("link", { name: "Profile" }).click()
    await expect(page).toHaveURL(/\/me$/)
    await expect(nav.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page")
    await page.getByRole("link", { name: /^Settings/ }).click()
    await expect(page).toHaveURL(/\/settings$/)
    await expect(nav.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page")
  } else {
    // desktop: the personal things are in the account menu at the bottom of the sidebar
    await page.getByRole("button", { name: /Account menu/ }).click()
    await expect(page.getByRole("menuitem", { name: "Archive" })).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Settings" })).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Today" })).toHaveCount(0)
    await page.getByRole("menuitem", { name: "Profile" }).click()
    await expect(page).toHaveURL(/\/me$/)
  }
})

// The skip link is a plain <a href="#main">: it must work before the page comes alive too
// (a slow phone, a keyboard user who starts at once). What counts is where the next Tab goes —
// into the page, past the header — not the "#main" in the address bar, which Next.js may
// rewrite when the page comes alive (that made the old check flaky under load).
for (const js of [false, true]) {
  test(`the first Tab reaches the skip link, and the next Tab is in the page (${js ? "after" : "before"} the page comes alive)`, async ({ browser, isMobile }) => {
    test.skip(isMobile, "keyboard")
    const ctx = await browser.newContext({ javaScriptEnabled: js })
    const page = await ctx.newPage()
    await page.goto("/en/templates")
    if (js) await page.waitForLoadState("load")
    await page.keyboard.press("Tab")
    const skip = page.getByRole("link", { name: "Skip to content" })
    await expect(skip).toBeFocused()
    await skip.press("Enter")
    await page.keyboard.press("Tab")
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest("#main"))).toBe(true)
    await ctx.close()
  })
}
