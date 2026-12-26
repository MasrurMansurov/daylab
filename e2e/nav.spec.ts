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
    // the tab bar never covers the end of the page (scrolled again while the page streams in)
    await expect
      .poll(() =>
        page.evaluate(() => {
          window.scrollTo(0, document.documentElement.scrollHeight)
          const bar = document.querySelector("nav[data-tabbar]")!.getBoundingClientRect().top
          return document.getElementById("main")!.getBoundingClientRect().bottom <= bar + 1
        })
      )
      .toBe(true)
    // Profile: archive, settings, tools and sign-out in one place
    await nav.getByRole("link", { name: "Profile" }).click()
    await expect(page).toHaveURL(/\/me$/)
    await expect(nav.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page")
    await page.getByRole("link", { name: /^Settings/ }).click()
    await expect(page).toHaveURL(/\/settings$/)
    await expect(nav.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page")
  } else {
    // desktop: Settings is a row at the bottom of the sidebar, and on /settings it is the marked one (not Profile)
    const settings = page.locator("#sidebar").getByRole("link", { name: "Settings" })
    await settings.click()
    await expect(page).toHaveURL(/\/settings$/)
    await expect(settings).toHaveAttribute("aria-current", "page")
    await expect(nav.getByRole("link", { name: "Profile" })).not.toHaveAttribute("aria-current", "page")
    // one way back, above the title, to the parent
    await page.getByRole("main").getByRole("link", { name: "Back: Profile" }).click()
    await expect(page).toHaveURL(/\/me$/)
    // the account menu holds only what the sidebar doesn't: who is signed in, and signing out
    await page.getByRole("button", { name: /Account menu/ }).click()
    await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible()
    for (const twice of ["Profile", "Settings", "Archive", "Today"]) await expect(page.getByRole("menuitem", { name: twice })).toHaveCount(0)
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

// inside the app there is no footer row any more: its links (the free tools and the fine print) are in Profile
test("the app has no footer: its links are in Profile", async ({ page }) => {
  await signIn(page)
  await expect(page.locator("footer")).toHaveCount(0)
  await page.goto("/me")
  const main = page.getByRole("main")
  for (const name of ["Habit templates", "Printable tracker", "Year in pixels", "Privacy", "Terms", "GitHub"]) {
    await expect(main.getByRole("link", { name, exact: true }), name).toBeVisible()
  }
})
