import { expect, test, type Page } from "@playwright/test"

// The main navigation is on every screen of the app: the sidebar on a 1440px desktop, the tab bar
// on a phone — in view, not covered, all four sections, the current one marked, and still in view
// at the bottom of a long page. (Step 3's screenshots hid it on desktop and it went unnoticed:
// this is the check that catches a missing menu.) Runs in the desktop and the phone project.

async function signIn(page: Page) {
  await page.goto("/login")
  await page.getByLabel("Email").fill("demo@daylab.dev")
  await page.getByLabel("Password").fill("daylab-demo")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

const SCREENS: [string, string][] = [
  ["/dashboard", "Today"],
  ["/experiments", "Experiments"],
  ["/progress", "Progress"],
  ["/me", "Profile"],
  ["/friends", "Profile"],
  ["/settings", "Profile"],
  ["/archive", "Profile"],
  ["/wrapped", "Profile"],
  ["HABIT", "Today"],
]

async function expectNav(page: Page, current: string) {
  const nav = page.getByRole("navigation", { name: "Main" })
  await expect(nav).toHaveCount(1)
  await expect(nav).toBeVisible()
  const links = nav.getByRole("link")
  await expect(links).toHaveCount(4)
  for (const name of ["Today", "Experiments", "Progress", "Profile"]) {
    const link = nav.getByRole("link", { name, exact: true })
    await expect(link).toBeVisible()
    await expect(link).toBeInViewport({ ratio: 1 })
    // nothing on top of it: the point in its middle belongs to the link
    const onTop = await link.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return hit !== null && el.contains(hit)
    })
    expect(onTop, `"${name}" is covered`).toBe(true)
  }
  await expect(nav.getByRole("link", { name: current, exact: true })).toHaveAttribute("aria-current", "page")
}

test("the main navigation is on every screen of the app, in view and not covered", async ({ page, isMobile }) => {
  test.setTimeout(120_000)
  if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 })
  await signIn(page)
  const habit = await page.locator("[data-habit-row] h3 a, [data-slot=card] h3 a").first().getAttribute("href")

  for (const [path, current] of SCREENS) {
    await page.goto(path === "HABIT" ? habit! : path)
    // (Year in review is a story with no h1: wait for the page itself)
    await expect(page.getByRole("main")).toBeVisible()
    await page.waitForLoadState("networkidle")
    await expectNav(page, current)
    // the end of a long page: the sidebar stays put, the tab bar stays pinned
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expectNav(page, current)
  }
})
