import { expect, test } from "@playwright/test"

import { clickAction } from "./actions"

test("customize the profile look with a live preview", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("Email").fill("tester@streakly.dev")
  await page.getByLabel("Password").fill("streakly-tester")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto("/settings")
  const card = page.locator("#appearance")
  // surprise rewards are never shown before someone has them (no locked tiles)
  await expect(card.getByRole("radio", { name: "Aurora" })).toBeVisible()
  await expect(card.getByRole("radio", { name: "Harbor" })).toHaveCount(0)
  await expect(card.getByRole("radio", { name: "Indigo" })).toHaveCount(0)
  await card.getByRole("radio", { name: "Ocean" }).click()
  await card.getByRole("radio", { name: "Rose" }).click()
  await card.getByRole("radio", { name: "Ring" }).click()
  await card.getByLabel("Status").fill("Testing everything")
  await card.getByLabel("Pronouns").fill("they/them")

  // a bad link is rejected by the server
  await card.getByLabel("Links 1").fill("javascript:alert(1)")
  await clickAction(page, card.getByRole("button", { name: "Save look" }))
  await expect(page.getByText(/isn't a valid https link/)).toBeVisible()

  await card.getByLabel("Links 1").fill("github.com/streakly-tester")
  // the preview updates live
  await expect(card.getByText("Testing everything")).toBeVisible()
  await expect(card.getByRole("link", { name: "github.com/streakly-tester" })).toBeVisible()
  await clickAction(page, card.getByRole("button", { name: "Save look" }))
  await expect(page.getByText("Profile look saved")).toBeVisible()

  try {
    await page.reload()
    await expect(card.getByLabel("Status")).toHaveValue("Testing everything")
    await expect(card.getByRole("radio", { name: "Rose" })).toHaveAttribute("aria-checked", "true")
    await expect(card.getByRole("link", { name: "github.com/streakly-tester" })).toHaveAttribute("rel", /nofollow noopener noreferrer ugc/)
  } finally {
    // back to the defaults
    await card.getByRole("radio", { name: "Aurora" }).click()
    await card.getByRole("radio", { name: "Emerald" }).click()
    await card.getByRole("radio", { name: "None", exact: true }).first().click()
    await card.getByLabel("Status").fill("")
    await card.getByLabel("Pronouns").fill("")
    await card.getByLabel("Links 1").fill("")
    await clickAction(page, card.getByRole("button", { name: "Save look" }))
  }
})
