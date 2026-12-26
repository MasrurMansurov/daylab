import { expect, test, type Browser, type Page } from "@playwright/test"

// Growth plan 4.2: the open January challenge — one public link, join with a daily habit.

const TESTER = { email: "tester@daylab.dev", password: "daylab-tester" } // private profile, "E2E Tester"
const URL = "/en/c/january-2027"
/** today where the tests run (playwright.config.ts) — the challenge has dates, the test must not */
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dushanbe" }).format(new Date())

async function signedIn(browser: Browser, user: { email: string; password: string }): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  await page.goto("/login")
  await page.getByLabel("Email").fill(user.email)
  await page.getByLabel("Password").fill(user.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
  return page
}

test("signed out: the page explains the rule and asks for an account", async ({ page }) => {
  await page.goto(URL)
  await expect(page.getByRole("heading", { level: 1, name: "January: never miss twice" })).toBeVisible()
  // in main: while the page streams, a hidden copy of the same block sits outside it for a moment
  const main = page.getByRole("main")
  await expect(main.getByText("1–31 January 2027")).toBeVisible()
  await expect(main.getByText("Vacation days and repaired days are not misses.")).toBeVisible()
  await expect(page.getByRole("link", { name: "Create an account to join" })).toHaveAttribute("href", /\/login\?signup=1/)
  // indexable, with hreflang
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/c\/january-2027$/)
})

test("never says nobody has joined: no count at zero, an empty board says when it fills up, RU and EN", async ({ page }) => {
  for (const [path, nobody, starts] of [
    [URL, /nobody/i, "The board fills up from 1 January."],
    ["/ru/c/january-2027", /никто не присоединился|пока никого/i, "Счёт начнётся 1 января."],
  ] as const) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible()
    await expect(page.getByText(nobody), path).toHaveCount(0)
    const board = page.locator("section[aria-labelledby=board]")
    if (TODAY < "2027-01-01" && (await board.locator("ol li").count()) === 0) {
      await expect(board.getByText(starts), path).toBeVisible()
      // the header line has the dates and the countdown, and no count at zero
      await expect(page.getByRole("main").locator("header p").first(), path).not.toContainText(/·\s*$/)
    }
  }
})

test("Russian: the same page, written natively", async ({ page }) => {
  await page.goto("/ru/c/january-2027")
  await expect(page.getByRole("heading", { level: 1, name: "Январь: не пропускай дважды" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Создать аккаунт и участвовать" })).toBeVisible()
})

test("an unknown open challenge shows the not-found page, kept out of search", async ({ page }) => {
  // streamed pages answer 200 and render the not-found page (the same as /templates/<unknown>)
  await page.goto("/en/c/not-a-challenge")
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible()
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/)
})

test("join with a new daily habit, appear on the board as 'You', see it on Today, leave", async ({ browser }) => {
  test.skip(TODAY > "2027-01-31", "the January challenge has ended: joining is closed")
  test.slow()
  const page = await signedIn(browser, TESTER)

  // Profile announces it under "Together" (from a month before the start; it was on Today before the redesign)
  await page.goto("/en/me")
  const line = page.locator('a[href$="/c/january-2027"]')
  await expect(line).toContainText("Open challenge for January")

  await page.goto(URL)
  await page.getByRole("radio", { name: "A new daily habit" }).check({ force: true }) // visually hidden radio, the row is the target
  await page.getByRole("textbox", { name: "Name of the new habit" }).fill("E2E January habit")
  await expect(page.getByText("The board never shows which habit you picked.")).toBeVisible() // consent, next to the button
  await page.getByRole("button", { name: "Join the challenge" }).click()

  try {
    await expect(page.getByRole("button", { name: "Leave the challenge" })).toBeVisible()
    const board = page.locator("section[aria-labelledby=board]")
    await expect(board.getByText("You", { exact: true })).toBeVisible()
    // the habit's name is mine to see only — never on the board
    await expect(board.getByText("E2E January habit")).toHaveCount(0)

    await page.goto("/en/me")
    // before 1 January "starts in N days", during it "N days so far"
    await expect(line).toContainText("January challenge:")
    await page.goto("/en/dashboard")
    await expect(page.getByText("E2E January habit")).toBeVisible() // a normal habit on Today

    await page.goto(URL)
    await page.getByRole("button", { name: "Leave the challenge" }).click()
    await expect(page.getByRole("button", { name: "Join the challenge" })).toBeVisible()
  } finally {
    // leaving keeps the habit: delete it, so the next tests start with an empty Today (they pick templates)
    await page.goto("/en/dashboard")
    const card = page.locator("[data-habit-row]", { has: page.locator("h3", { hasText: "E2E January habit" }) })
    await card.getByRole("button", { name: "Habit actions" }).click()
    await page.getByRole("menuitem", { name: "Delete" }).click()
    await page.getByRole("button", { name: "Delete", exact: true }).click()
    await expect(page.getByRole("button", { name: "My own habit" })).toBeVisible()
  }
})
