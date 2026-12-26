import { expect, test, type Page } from "@playwright/test"

import { clickAction } from "./actions"

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

test("Profile shows earned and locked achievements", async ({ page }) => {
  await signIn(page, "demo@daylab.dev", "daylab-demo")
  // the achievements moved from Progress to Profile (redesign: not on the main screens)
  await page.goto("/me")
  await expect(page.getByText("Achievements", { exact: true })).toBeVisible()
  await expect(page.getByText(/\d of 8 earned/)).toBeVisible()
  // comeback bonus: returning after a miss is an achievement of its own
  await expect(page.getByRole("listitem", { name: /^Comeback:/ })).toBeVisible()
  await expect(page.getByRole("listitem", { name: /^Never miss twice:/ })).toBeVisible()
  await expect(page.getByRole("listitem", { name: /One week: Earned/ })).toBeVisible()
  await expect(page.getByRole("listitem", { name: /Hundred days: \d+\/100/ })).toBeVisible()
})

test("public profile shows earned badges only", async ({ page }) => {
  await page.goto("/u/demo")
  await expect(page.getByRole("listitem", { name: /One week: Earned/ })).toBeVisible()
  await expect(page.getByRole("listitem", { name: /Hundred days/ })).toHaveCount(0)
})

test("first check-in unlocks 'First step' (told by the first check-in card, not a second toast)", async ({ page }) => {
  await signIn(page, "tester@daylab.dev", "daylab-tester")
  const name = `E2E first ${Date.now()}`
  await page.getByRole("button", { name: "New habit", exact: true }).click()
  await page.getByLabel("Name").fill(name)
  await page.getByRole("button", { name: "Create habit" }).click()
  await expect(page.locator("[data-habit-row] h3", { hasText: name })).toBeVisible()

  await clickAction(page, page.getByRole("button", { name: `Mark "${name}" as done today` }))
  // the first check-in ever has its own card; the achievement is earned without a toast on top
  await expect(page.getByRole("status").filter({ hasText: "Your first check-in" })).toBeVisible()
  await expect(page.getByText("Achievement earned: First step")).toHaveCount(0)
  await page.goto("/me")
  await expect(page.getByRole("listitem", { name: /First step: Earned/ })).toBeVisible()
  await page.goto("/dashboard")

  // clean up: deleting the habit removes its check-ins too
  const card = page.locator("[data-habit-row]", { has: page.locator("h3", { hasText: name }) })
  await card.getByRole("button", { name: "Habit actions" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Delete", exact: true }).click()
  await expect(page.getByRole("button", { name: "My own habit" })).toBeVisible()
})
