import { expect, test, type Page } from "@playwright/test"

import { clickAction } from "./actions"

// Plan 2.5.1: steps inside a habit. All steps = a full check-in, some = mini
// (the streak goes on), none = nothing. One tap on the check-in still does it all. The steps are
// on the habit's page (redesign); Today's row check-in still ticks them all.

async function signIn(page: Page) {
  await page.goto("/login")
  await page.getByLabel("Email").fill("demo@daylab.dev")
  await page.getByLabel("Password").fill("daylab-demo")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

test("a habit with steps: partial = mini, all = done, one tap does everything", async ({ page }) => {
  test.setTimeout(90_000)
  await signIn(page)
  const name = `E2E steps ${Date.now()}`
  const card = page.locator("[data-habit-row]", { has: page.locator("h3", { hasText: name }) })
  // the steps live on the habit's page now (redesign: Today's row keeps to check-in, name, streak and week)
  const today = page.getByRole("region", { name: "Today" })
  const step = (title: string) => today.getByRole("checkbox", { name: new RegExp(`^${title}:`) })
  const openPage = async () => {
    await page.goto("/dashboard")
    await card.getByRole("link", { name }).click()
    await expect(today).toBeVisible()
  }

  await page.getByRole("button", { name: "New habit" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Name").fill(name)
  for (const [i, title] of ["Water", "Stretch", "Shower"].entries()) {
    await dialog.getByRole("button", { name: "Add a step" }).click()
    await dialog.getByLabel(`Step ${i + 1}`, { exact: true }).fill(title)
  }
  await dialog.getByRole("button", { name: "Create habit" }).click()
  await expect(card).toBeVisible()

  try {
    await openPage()
    await expect(today.getByText("0/3 steps")).toBeVisible()

    // one step → a mini check-in (the streak goes on)
    await clickAction(page, step("Water"))
    await expect(step("Water")).toHaveAttribute("aria-checked", "true")
    await page.reload()
    await expect(today.getByText("1/3 steps")).toBeVisible()
    await expect(today.getByText("Mini version done", { exact: false })).toBeVisible()
    await expect(today.getByRole("button", { name: `Mark "${name}" as done today` })).toBeVisible()

    // all steps → done in full
    await clickAction(page, step("Stretch"))
    await clickAction(page, step("Shower"))
    await page.reload()
    await expect(today.getByText("3/3 steps")).toBeVisible()
    await expect(today.getByRole("button", { name: `Mark "${name}" as not done today` })).toBeVisible()

    // the steps fold away once everything is done — open them, untick one → back to mini
    await today.getByRole("button", { name: /3\/3 steps/ }).click()
    await clickAction(page, step("Stretch"))
    await page.reload()
    await expect(today.getByText("2/3 steps")).toBeVisible()
    await expect(today.getByRole("button", { name: `Mark "${name}" as done today` })).toBeVisible()

    // one tap does everything — on Today's row: every step ticked; tap again on the habit's page: cleared
    await page.goto("/dashboard")
    await clickAction(page, card.getByRole("button", { name: `Mark "${name}" as done today` }))
    await openPage()
    await expect(today.getByText("3/3 steps")).toBeVisible()
    await clickAction(page, today.getByRole("button", { name: `Mark "${name}" as not done today` }))
    await page.reload()
    await expect(today.getByText("0/3 steps")).toBeVisible()

    // edit: rename, reorder, remove — the steps keep their identity
    await page.goto("/dashboard")
    await card.getByRole("button", { name: "Habit actions" }).click()
    await page.getByRole("menuitem", { name: "Edit" }).click()
    const edit = page.getByRole("dialog")
    await expect(edit.getByLabel("Step 1", { exact: true })).toHaveValue("Water")
    await edit.getByLabel("Step 1", { exact: true }).fill("Glass of water")
    await edit.getByRole("button", { name: "Move “Shower” up" }).click()
    await edit.getByRole("button", { name: "Remove step “Stretch”" }).click()
    await edit.getByRole("button", { name: "Save", exact: true }).click()
    await expect(edit).toHaveCount(0)
    await openPage()
    await expect(today.getByText("0/2 steps")).toBeVisible()
    await expect(today.getByRole("checkbox").nth(0)).toHaveAccessibleName(/^Glass of water:/)
    await expect(today.getByRole("checkbox").nth(1)).toHaveAccessibleName(/^Shower:/)
  } finally {
    await page.goto("/dashboard")
    await card.getByRole("button", { name: "Habit actions" }).click()
    await page.getByRole("menuitem", { name: "Delete" }).click()
    await page.getByRole("button", { name: "Delete", exact: true }).click()
    await expect(card).toHaveCount(0)
  }
})
