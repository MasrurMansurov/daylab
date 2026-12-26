import { expect, test, type Locator } from "@playwright/test"

// Small design fixes from the December audit, checked on a 390px phone.
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

const box = async (l: Locator) => (await l.boundingBox())!

test("landing: one main and one second action; sign-in is a quiet link", async ({ page }) => {
  await page.goto("/en")
  const hero = page.locator("main section").first()
  await expect(hero.getByRole("link", { name: "Start without signing up" })).toBeVisible()
  await expect(hero.getByRole("link", { name: "Create an account" })).toBeVisible()
  await expect(hero.getByText("or look at an example with two months of data")).toHaveCount(0)
  // the example stays reachable, once, under the live demo
  await expect(page.getByRole("link", { name: /Open the full demo/ })).toHaveCount(1)
  // the sidebar's sign-in (the tab bar's on phones) isn't a second green button
  const signIn = page.locator("#sidebar").getByRole("link", { name: "Sign in" }).filter({ visible: true })
  await expect(signIn).toBeVisible()
  expect(await signIn.getAttribute("class")).not.toMatch(/\bbg-primary\b/)
})

test("/start: 'free, open source, no sign-up' comes before the choice", async ({ page }) => {
  await page.goto("/en/start")
  const trust = await box(page.getByText("Free, open source, no sign-up"))
  const first = await box(page.getByRole("button", { name: "Drink a glass of water" }))
  expect(trust.y).toBeLessThan(first.y)
})

test("Today, Progress and Settings fit a phone: no cut text, no colliding labels", async ({ page }) => {
  await page.goto("/en/start")
  await page.getByRole("button", { name: "Drink a glass of water" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })

  // the progress row says how far along, in full
  const row = page.getByRole("link", { name: /Your progress/ })
  await expect(row).toContainText("insights: 0 of 7 days")
  const cut = await row.locator("span").nth(1).evaluate((el) => el.scrollWidth > el.clientWidth)
  expect(cut).toBe(false)
  // with a habit on the screen, adding another is the quieter button
  expect(await page.getByRole("button", { name: "New habit", exact: true }).getAttribute("class")).not.toMatch(/\bbg-primary\b/)

  // the 30-day chart's dates don't run into each other
  await page.goto("/en/progress")
  const labels = page.locator("[data-slot=card]").filter({ hasText: "Last 30 days" }).locator("div[aria-hidden].h-4 > span") // the x axis
  await expect(labels.last()).toBeVisible()
  // (only the rendered ones: a hidden copy can sit in the stream for a moment)
  const boxes = (await Promise.all((await labels.all()).map((l) => l.boundingBox()))).filter((b) => b !== null)
  expect(boxes.length).toBeGreaterThan(2)
  const sorted = boxes.sort((a, b) => a.x - b.x)
  for (let i = 1; i < sorted.length; i++) expect(sorted[i].x, `label ${i}`).toBeGreaterThanOrEqual(sorted[i - 1].x + sorted[i - 1].width)

  // the settings index wraps instead of cutting its last item
  await page.goto("/en/settings")
  for (const link of await page.getByRole("navigation", { name: "Settings" }).getByRole("link").all()) {
    const b = await box(link)
    expect(b.x + b.width, await link.innerText()).toBeLessThanOrEqual(390)
  }
})
