import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test"

// The menu is on every screen — the app's and the public pages — for an account, a demo guest and a
// visitor, at 320, 390, 768, 1024 and 1440px (and with the sidebar folded): one "Main" navigation,
// every item in view and not covered, the current one marked (and only it), still so at the bottom
// of a long page; on phones the tab bar doesn't cover the footer's last link. Also: the frame never
// flashes a visitor's menu for an account, nothing shifts while it loads, and a folded sidebar is
// folded from the first paint. (A missing menu once went unnoticed in screenshots: this catches it.)

const WIDTHS = [320, 390, 768, 1024, 1440] as const
const HEIGHT = 900
const APP = ["Today", "Experiments", "Progress", "Profile"]
const SITE_WIDE = ["Home", "Experiments", "Demo", "Templates"]
const siteOnPhone = (guest: boolean) => ["Home", "Experiments", "Demo", guest ? "My habits" : "Sign in"]

type Current = string | null | ((width: number) => string | null)
type Screen = { path: string; current: Current; app?: boolean }
const APP_SCREENS: Screen[] = [
  { path: "/en/dashboard", current: "Today", app: true },
  { path: "/en/experiments", current: "Experiments", app: true },
  { path: "/en/progress", current: "Progress", app: true },
  { path: "/en/me", current: "Profile", app: true },
  { path: "/en/friends", current: "Profile", app: true },
  // Settings has its own row at the bottom of the sidebar (marked there); on phones Profile is marked
  { path: "/en/settings", current: (w) => (w < 768 ? "Profile" : null), app: true },
  { path: "/en/archive", current: "Profile", app: true },
  { path: "HABIT", current: "Today", app: true },
]
/** public pages: the item an account sees marked, and the one a visitor (or a guest) sees */
const onPhones = (w: number, item: string | null) => (w < 768 && item === "Templates" ? null : item)
// for an account the pages Profile links to (the challenge, the free tools) mark Profile (founder, 27 Dec)
const PUBLIC: { path: string; account: string | null; visitor: string | null }[] = [
  { path: "/en?home", account: null, visitor: "Home" },
  { path: "/en/lab", account: "Experiments", visitor: "Experiments" },
  { path: "/en/lab/phone-night", account: "Experiments", visitor: "Experiments" },
  { path: "/en/demo", account: null, visitor: "Demo" },
  { path: "/en/templates", account: "Profile", visitor: "Templates" },
  { path: "/en/templates/drink-water", account: "Profile", visitor: "Templates" },
  { path: "/en/c/january-2027", account: "Profile", visitor: null },
  { path: "/en/habit-tracker-printable", account: "Profile", visitor: null },
  { path: "/en/year-in-pixels", account: "Profile", visitor: null },
  { path: "/en/u/demo", account: null, visitor: null },
  { path: "/en/privacy", account: null, visitor: null },
]

async function open(page: Page, path: string, habit?: string) {
  // no "networkidle": link prefetching keeps a page busy for seconds under a parallel run. The
  // menu's placeholder is aria-hidden, so the checks below wait for the real one on their own.
  await page.goto(path === "HABIT" ? habit! : path)
  await expect(page.locator("#main")).toBeVisible()
}

async function expectNav(page: Page, names: string[], current: string | null, where: string) {
  const nav = page.getByRole("navigation", { name: "Main" })
  await expect(nav, where).toHaveCount(1)
  const links = nav.getByRole("link")
  await expect(links, where).toHaveCount(names.length)
  for (const name of names) {
    const link = nav.getByRole("link", { name, exact: true })
    await expect(link, `${where}: "${name}"`).toBeInViewport({ ratio: 1 })
    const onTop = await link.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return hit !== null && el.contains(hit)
    })
    expect(onTop, `${where}: "${name}" is covered`).toBe(true)
  }
  // only the item one can see counts (Templates is not a tab on phones: none is marked there)
  await expect(nav.locator('[aria-current="page"]:visible'), where).toHaveCount(current ? 1 : 0)
  if (current) await expect(nav.getByRole("link", { name: current, exact: true }), where).toHaveAttribute("aria-current", "page")
}

/** At the bottom of the page: the menu is still there, and on phones the footer's last link isn't under the tab bar. */
async function atTheBottom(page: Page, names: string[], current: string | null, where: string, width: number) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expectNav(page, names, current, `${where} (bottom)`)
  const last = page.locator("footer").getByRole("link", { name: "GitHub" })
  if (width < 768 && (await last.count())) {
    const clear = await last.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return hit !== null && el.contains(hit)
    })
    expect(clear, `${where}: the footer's last link is under the tab bar`).toBe(true)
  }
}

async function context(browser: Browser): Promise<BrowserContext> {
  return browser.newContext({ timezoneId: "Asia/Dushanbe", viewport: { width: 1440, height: HEIGHT } })
}
async function fold(page: Page, folded: boolean) {
  await page.evaluate((f) => (f ? localStorage.setItem("daylab:sidebar", "collapsed") : localStorage.removeItem("daylab:sidebar")), folded)
}

async function signIn(page: Page) {
  await page.goto("/en/login")
  await page.getByLabel("Email").fill("demo@daylab.dev")
  await page.getByLabel("Password").fill("daylab-demo")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

/** Every width, plus the folded sidebar at 1024 and 1440 for the first screens of the list. */
type Sweep = { path: string; names: (width: number) => string[]; current: Current }
const currentAt = (s: Sweep, width: number) => (typeof s.current === "function" ? s.current(width) : s.current)

async function sweep(page: Page, screens: Sweep[], habit?: string) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: HEIGHT })
    for (const s of screens) {
      await open(page, s.path, habit)
      const where = `${s.path} @${width}`
      await expectNav(page, s.names(width), currentAt(s, width), where)
      await atTheBottom(page, s.names(width), currentAt(s, width), where, width)
    }
  }
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: HEIGHT })
    await fold(page, true)
    for (const s of screens.slice(0, 3)) {
      await open(page, s.path, habit)
      await expectNav(page, s.names(width), currentAt(s, width), `${s.path} @${width} folded`)
    }
    await fold(page, false)
  }
}

test("an account: the app's four sections on every screen, public pages included", async ({ browser, isMobile }) => {
  test.skip(isMobile, "the widths are set by the test")
  test.setTimeout(6 * 60_000)
  const page = await (await context(browser)).newPage()
  await signIn(page)
  const habit = (await page.locator("[data-habit-row] h3 a").first().getAttribute("href"))!
  await sweep(
    page,
    [...APP_SCREENS.map((s) => ({ path: s.path, names: () => APP, current: s.current })), ...PUBLIC.map((p) => ({ path: p.path, names: () => APP, current: p.account }))],
    habit
  )
})

test("a visitor: Home, Experiments, Demo, Templates (on phones the fourth tab is Sign in)", async ({ browser, isMobile }) => {
  test.skip(isMobile, "the widths are set by the test")
  test.setTimeout(5 * 60_000)
  const page = await (await context(browser)).newPage()
  await sweep(page, PUBLIC.map((p) => ({ path: p.path, names: (w: number) => (w < 768 ? siteOnPhone(false) : SITE_WIDE), current: (w: number) => onPhones(w, p.visitor) })))
})

test("a demo guest: the app's menu inside the app, the visitor's on public pages with a way back", async ({ browser, isMobile }) => {
  test.skip(isMobile, "the widths are set by the test")
  test.setTimeout(5 * 60_000)
  const page = await (await context(browser)).newPage()
  await page.goto("/en/start")
  await page.getByRole("button", { name: "Drink a glass of water" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
  await sweep(page, [
    { path: "/en/dashboard", names: () => APP, current: "Today" },
    { path: "/en/progress", names: () => APP, current: "Progress" },
    ...PUBLIC.slice(0, 5).map((p) => ({ path: p.path, names: (w: number) => (w < 768 ? siteOnPhone(true) : SITE_WIDE), current: (w: number) => onPhones(w, p.visitor) })),
  ])
  // the sidebar's way back (wide screens) and the tab's (phones) both lead to the guest's habits
  await page.setViewportSize({ width: 1440, height: HEIGHT })
  await open(page, "/en/lab")
  await expect(page.locator("#sidebar").getByRole("link", { name: "Back to my habits" })).toHaveAttribute("href", "/en/dashboard")
})

test("an account never sees the visitor's menu while a page loads, and nothing shifts", async ({ browser, isMobile }) => {
  test.skip(isMobile, "desktop widths")
  const ctx = await context(browser)
  const page = await ctx.newPage()
  await signIn(page)
  await ctx.addInitScript(() => {
    const w = window as unknown as { __visitorMenu: boolean; __cls: number }
    w.__visitorMenu = false
    w.__cls = 0
    new MutationObserver(() => {
      const nav = document.querySelector('nav[aria-label="Main"]')
      if (nav && /\b(Demo|Sign in|Templates)\b/.test(nav.textContent ?? "")) w.__visitorMenu = true
    }).observe(document, { childList: true, subtree: true, characterData: true })
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.__cls += e.value
    }).observe({ type: "layout-shift", buffered: true })
  })
  for (const folded of [false, true]) {
    await fold(page, folded)
    for (const path of ["/en/lab/phone-night", "/en?home", "/en/dashboard", "/en/templates"]) {
      await page.goto(path)
      await page.waitForLoadState("load")
      await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1)
      await page.waitForTimeout(500) // late shifts, if any, have to happen inside the window
      const { visitor, cls } = await page.evaluate(() => {
        const w = window as unknown as { __visitorMenu: boolean; __cls: number }
        return { visitor: w.__visitorMenu, cls: w.__cls }
      })
      expect(visitor, `${path}: a visitor's menu showed for an account`).toBe(false)
      expect(cls, `${path}${folded ? " folded" : ""}: layout shift`).toBeLessThanOrEqual(0.01)
    }
  }
})

test("a folded sidebar is folded from the first paint, remembered, and the button says so", async ({ browser, isMobile }) => {
  test.skip(isMobile, "desktop widths")
  const page = await (await context(browser)).newPage()
  await page.goto("/en/lab")
  const toggle = page.locator("#sidebar").getByRole("button", { name: "Collapse the sidebar" })
  await expect(toggle).toHaveAttribute("aria-expanded", "true")
  // open: a row like the others, "Collapse" written next to the icon
  await expect(toggle).toHaveText("Collapse")
  await expect(toggle.getByText("Collapse", { exact: true })).toBeVisible()
  await toggle.click()
  await expect(page.locator("#sidebar").getByRole("button", { name: "Expand the sidebar" })).toHaveAttribute("aria-expanded", "false")
  // folded: the icon alone, its name in the rail's tooltip
  await page.locator("#sidebar").getByRole("button", { name: "Expand the sidebar" }).hover()
  await expect(page.locator("[data-slot=tooltip-content]").filter({ hasText: "Expand the sidebar" })).toBeVisible()
  expect(Math.round((await page.locator("#sidebar").boundingBox())!.width)).toBe(64)
  // a new page: the width is right before any script of the app runs
  const widths: number[] = []
  page.on("domcontentloaded", async () => widths.push(await page.evaluate(() => document.getElementById("sidebar")!.getBoundingClientRect().width)))
  await page.goto("/en/demo")
  await expect.poll(() => widths.length).toBeGreaterThan(0)
  expect(Math.round(widths[0])).toBe(64)
  // folded: the names are still there for screen readers, and a tooltip when the keyboard gets there
  const demo = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Demo", exact: true })
  await expect(demo).toHaveAccessibleName("Demo")
  await page.locator("#sidebar a").first().focus() // the logo, then Home, Experiments, Demo
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab")
  await expect(demo).toBeFocused()
  await expect(page.locator("[data-slot=tooltip-content]").filter({ hasText: "Demo" })).toBeVisible()
  await page.locator("#sidebar").getByRole("button", { name: "Expand the sidebar" }).click()
  expect(Math.round((await page.locator("#sidebar").boundingBox())!.width)).toBe(248)
})
