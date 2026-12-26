import { expect, test } from "@playwright/test"

import { clickAction, addHabit } from "./actions"

test("mini version keeps the streak and can be upgraded to full", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("Email").fill("tester@daylab.dev")
  await page.getByLabel("Password").fill("daylab-tester")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await addHabit(page, "Read 10 pages", { mini: "1 page" })
  const card = page.locator("[data-habit-row]", { has: page.locator("h3", { hasText: "Read 10 pages" }) })
  await expect(card).toBeVisible()

  try {
    // the mini version is in the habit's "…" menu now (redesign: the row keeps to the essentials)
    await card.getByRole("button", { name: "Habit actions" }).click()
    await clickAction(page, page.getByRole("menuitem", { name: 'Mark the mini version of "Read 10 pages" (1 page) as done today' }))
    await expect(card.getByText("1 day")).toBeVisible() // counts for the streak
    await expect(card.getByText("Mini version done", { exact: false })).toBeVisible()
    await page.reload()
    await expect(card.getByText("Mini version done", { exact: false })).toBeVisible() // persisted

    // tap the circle → full check-in
    await clickAction(page, card.getByRole("button", { name: 'Mark "Read 10 pages" as done today' }))
    await expect(card.getByRole("button", { name: 'Mark "Read 10 pages" as not done today' })).toBeVisible()
    // other background actions (time zone, push sync) may answer first: re-check after reloads
    await expect(async () => {
      await page.reload()
      await expect(card.getByText("Mini version done", { exact: false })).toHaveCount(0, { timeout: 2_000 })
    }).toPass({ timeout: 15_000 })
  } finally {
    await card.getByRole("button", { name: "Habit actions" }).click()
    await page.getByRole("menuitem", { name: "Delete" }).click()
    await page.getByRole("button", { name: "Delete", exact: true }).click()
    await expect(page.getByRole("button", { name: "My own habit" })).toBeVisible()
  }
})
