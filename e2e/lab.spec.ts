import { expect, test, type Browser, type Page } from "@playwright/test"

// Lab, the January pilot: the page, joining, the Today line, leaving.
// The season has dates; the test doesn't assume any — it reads today where the tests run.

const TESTER = { email: "tester@daylab.dev", password: "daylab-tester" }
const URL = "/en/lab/phone-night"
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dushanbe" }).format(new Date())
const JOIN_UNTIL = "2027-01-10"

async function signedIn(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  await page.goto("/login")
  await page.getByLabel("Email").fill(TESTER.email)
  await page.getByLabel("Password").fill(TESTER.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
  return page
}

test("signed out: the question, both kinds of nights, the honest note and a way in", async ({ page }) => {
  await page.goto(URL)
  await expect(page.getByRole("heading", { level: 1, name: "Phone out of the bedroom: more energy in the morning?" })).toBeVisible()
  await expect(page.getByText("Phone outside the bedroom", { exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "What it can and can't tell you" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Create an account to join" })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/lab\/phone-night$/)
  // the challenge and the experiment point to each other
  await expect(page.getByRole("link", { name: "Also in January: never miss twice" })).toBeVisible()
})

test("Russian: written natively", async ({ page }) => {
  await page.goto("/ru/lab/phone-night")
  await expect(page.getByRole("heading", { level: 1, name: "Телефон ночует вне спальни: больше ли энергии утром?" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Создать аккаунт и участвовать" })).toBeVisible()
})

test("join, see it on Today, leave", async ({ browser }) => {
  test.skip(TODAY > JOIN_UNTIL, "joining closed on 10 January")
  test.slow()
  const page = await signedIn(browser)

  await page.goto(URL)
  await page.getByRole("button", { name: "Join the experiment" }).click()
  try {
    await expect(page.getByRole("button", { name: "Leave the experiment" })).toBeVisible()

    // Today: before the season a countdown, during it tonight's condition (the tester has no habits: the line sits under the templates)
    await page.goto("/en/dashboard")
    await expect(page.locator('a[href$="/lab/phone-night"]').first()).toContainText(/January experiment: starts|Night \d+ of 31/)
    // with no habits at all, the morning energy rating is still there: it is the experiment's result
    // (during the season, between midnight and 05:00 in Dushanbe, the note that it opens at 5:00 instead)
    await expect(page.getByRole("radiogroup", { name: "Energy" }).or(page.getByText("You can rate your morning after 5:00"))).toBeVisible()
  } finally {
    await page.goto(URL)
    await page.getByRole("button", { name: "Leave the experiment" }).click()
    // leaving asks first (it deletes the nights and answers)
    await page.getByRole("dialog").getByRole("button", { name: "Leave and delete" }).click()
    await expect(page.getByRole("button", { name: "Join the experiment" })).toBeVisible()
  }
})
