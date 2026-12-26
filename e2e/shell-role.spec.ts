import { expect, test, type Page } from "@playwright/test"

import { confirmEmailRequired, deleteAccount, newestLink, openEmailLink } from "./mail"

// The frame stays put between pages (the (shell) layout), so it has to follow who is signed in by
// itself: after signing in, signing out, starting as a guest and saving a guest's progress the menu
// is right at once — no reload by hand anywhere in these tests. Also: "Sign in" in the menu comes
// back to an experiment's, a challenge's or an invite's page, and an experiment's "Back" goes to the
// reader's Experiments.

const nav = (page: Page) => page.getByRole("navigation", { name: "Main" })
const sidebar = (page: Page) => page.locator("#sidebar")
const back = (page: Page) => page.getByRole("main").getByRole("link", { name: /^Back/ })

async function appMenu(page: Page) {
  await expect(nav(page).getByRole("link", { name: "Today", exact: true })).toBeVisible()
  await expect(nav(page).getByRole("link", { name: "Demo", exact: true })).toHaveCount(0)
}
async function visitorMenu(page: Page) {
  await expect(nav(page).getByRole("link", { name: "Demo", exact: true })).toBeVisible()
  await expect(nav(page).getByRole("link", { name: "Today", exact: true })).toHaveCount(0)
}
async function signInHere(page: Page) {
  await page.getByLabel("Email").fill("demo@daylab.dev")
  await page.getByLabel("Password").fill("daylab-demo")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
}
async function startAsGuest(page: Page) {
  await page.goto("/en/demo")
  await visitorMenu(page)
  await page.getByRole("button", { name: "Try without signing up" }).first().click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
}

test.beforeEach(({ isMobile }) => test.skip(isMobile, "the sidebar"))

test("Sign in from an experiment's page comes back to it: the app's menu, Back to Experiments", async ({ page }) => {
  await page.goto("/en/lab/phone-night")
  await visitorMenu(page)
  await expect(back(page)).toHaveAttribute("href", "/en/lab")
  const signIn = sidebar(page).getByRole("link", { name: "Sign in" })
  await expect(signIn).toHaveAttribute("href", "/en/login?next=%2Fen%2Flab%2Fphone-night")
  await signIn.click()
  await expect(page).toHaveURL(/\/en\/login\?next=/)
  await signInHere(page)
  await expect(page).toHaveURL(/\/en\/lab\/phone-night$/, { timeout: 15_000 })
  await appMenu(page)
  await expect(nav(page).getByRole("link", { name: "Experiments", exact: true })).toHaveAttribute("aria-current", "page")
  await expect(back(page)).toHaveAttribute("href", "/en/experiments")
})

test("Sign in on a challenge's and an invite's page comes back too; elsewhere it goes to the usual place", async ({ page }) => {
  for (const [path, href] of [
    ["/en/c/january-2027", "/en/login?next=%2Fen%2Fc%2Fjanuary-2027"],
    ["/en/i/ab12cd34", "/en/login?next=%2Fen%2Fi%2Fab12cd34"],
    ["/en/demo", "/en/login"],
    ["/en/lab", "/en/login"],
  ]) {
    await page.goto(path)
    await expect(sidebar(page).getByRole("link", { name: "Sign in" }), path).toHaveAttribute("href", href)
  }
  // the tab bar's "Sign in" on a phone does the same
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/en/lab/phone-night")
  await expect(nav(page).getByRole("link", { name: "Sign in", exact: true })).toHaveAttribute("href", "/en/login?next=%2Fen%2Flab%2Fphone-night")
})

test("signing out: the visitor's menu at once", async ({ page }) => {
  await page.goto("/en/login")
  await signInHere(page)
  await expect(page).toHaveURL(/\/en\/dashboard$/)
  await appMenu(page)
  await page.getByRole("button", { name: /Account menu/ }).click()
  await page.getByRole("menuitem", { name: "Sign out" }).click()
  await expect(page).toHaveURL(/\/en$/, { timeout: 15_000 })
  await visitorMenu(page)
  await expect(sidebar(page).getByRole("link", { name: "Sign in" })).toBeVisible()
  await expect(page.getByRole("button", { name: /Account menu/ })).toHaveCount(0)
})

test("starting without signing up: the app's menu on Today, the visitor's with a way back on public pages", async ({ page }) => {
  // from the landing, through /start
  await page.goto("/en")
  await visitorMenu(page)
  await page.getByRole("main").getByRole("link", { name: "Start without signing up" }).first().click()
  await expect(page).toHaveURL(/\/en\/start$/)
  await page.getByRole("button", { name: "Drink a glass of water" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
  await appMenu(page)
  // to a public page in the same tab: the visitor's menu, with the way back instead of Sign in
  await sidebar(page).getByRole("link", { name: "Daylab" }).click()
  await expect(page).toHaveURL(/\/en$/)
  await visitorMenu(page)
  await expect(sidebar(page).getByRole("link", { name: "Back to my habits" })).toBeVisible()
  await expect(sidebar(page).getByRole("link", { name: "Sign in" })).toHaveCount(0)
  await deleteAccount(page)
})

test("“Try without signing up” on the demo page: the app's menu at once", async ({ page }) => {
  await startAsGuest(page)
  await appMenu(page)
  await expect(sidebar(page).getByRole("link", { name: "Settings" })).toBeVisible()
  await deleteAccount(page)
  // deleting the account: a visitor again
  await visitorMenu(page)
})

test("a guest saves their progress: the account's menu at once", async ({ page }) => {
  test.setTimeout(90_000)
  await startAsGuest(page)
  await expect(page.getByRole("button", { name: /Account menu/ })).toHaveCount(0)
  await page.getByRole("main").getByRole("button", { name: "Save progress" }).first().click()
  const dialog = page.getByRole("dialog")
  const email = `e2e-shellrole-${Date.now()}@example.com`
  await dialog.getByLabel("Email").fill(email)
  await dialog.getByLabel("Password").fill(`Str3ak!y-${crypto.randomUUID()}`)
  await dialog.getByRole("button", { name: "Create account" }).click()
  if (await confirmEmailRequired()) {
    await expect(dialog.getByRole("heading", { name: "Check your inbox" })).toBeVisible({ timeout: 15_000 })
    await openEmailLink(page, await newestLink(email))
    await expect(page).toHaveURL(/\/en\/dashboard/, { timeout: 15_000 })
  } else {
    await expect(dialog).toHaveCount(0, { timeout: 15_000 })
  }
  await expect(page.getByRole("button", { name: /Account menu/ })).toBeVisible()
  // an account now: a public page keeps the app's menu (the free tools are Profile's)
  await nav(page).getByRole("link", { name: "Profile", exact: true }).click()
  await page.getByRole("main").getByRole("link", { name: "Habit templates", exact: true }).click()
  await expect(page).toHaveURL(/\/en\/templates$/)
  await appMenu(page)
  await expect(nav(page).getByRole("link", { name: "Profile", exact: true })).toHaveAttribute("aria-current", "page")
  await deleteAccount(page)
})
