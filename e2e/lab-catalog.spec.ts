import { expect, test, type Browser, type Page } from "@playwright/test"

// Lab, stage 2: the catalog, a rolling experiment that starts tonight,
// and "one experiment at a time".

const TESTER = { email: "tester@daylab.dev", password: "daylab-tester" }

async function signedIn(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  await page.goto("/login")
  await page.getByLabel("Email").fill(TESTER.email)
  await page.getByLabel("Password").fill(TESTER.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
  return page
}

test("the catalog lists every experiment, each a question, in both languages", async ({ page }) => {
  await page.goto("/en/lab")
  await expect(page.getByRole("heading", { level: 1, name: "Experiments on yourself" })).toBeVisible()
  const rows = page.locator("main ul > li a")
  await expect(rows).toHaveCount(6)
  for (const text of await rows.allInnerTexts()) expect(text).toContain("?")
  await page.goto("/ru/lab")
  await expect(page.getByRole("heading", { level: 1, name: "Опыты на себе" })).toBeVisible()
})

test("a rolling experiment starts tonight; meanwhile the January one says: one at a time", async ({ browser }) => {
  test.slow()
  const page = await signedIn(browser)

  await page.goto("/en/lab/three-lines")
  await expect(page.getByRole("heading", { level: 1, name: /Three lines about the day before bed/ })).toBeVisible()
  await expect(page.getByText("28 nights from the night you join")).toBeVisible()
  await page.getByRole("button", { name: "Join the experiment" }).click()
  try {
    // the coin decides what tonight is
    await expect(page.getByText(/Night 1 of 28 · tonight: (as usual|three lines about the day)/)).toBeVisible()

    // Today shows tonight's condition of this experiment
    await page.goto("/en/dashboard")
    await expect(page.getByRole("region", { name: "Experiments" })).toContainText("Night 1 of 28")
    await expect(page.locator('a[href$="/lab/three-lines"]').first()).toBeVisible()

    // the January experiment can't overlap it
    await page.goto("/en/lab/phone-night")
    await expect(page.getByText(/You're in another experiment, “Three lines about the day before bed/)).toBeVisible()
    await expect(page.getByRole("button", { name: "Join the experiment" })).toHaveCount(0)

    // the catalog says which one is running
    await page.goto("/en/lab")
    await expect(page.getByText(/You're in “Three lines experiment” until/)).toBeVisible()
  } finally {
    await page.goto("/en/lab/three-lines")
    await page.getByRole("button", { name: "Leave the experiment" }).click()
    // leaving asks first (it deletes the nights and answers)
    await page.getByRole("dialog").getByRole("button", { name: "Leave and delete" }).click()
    await expect(page.getByRole("button", { name: "Join the experiment" })).toBeVisible()
  }
})
