import { expect, test } from "@playwright/test"

// The companion cell (option B of the rebrand): shown in a few quiet places,
// switched off per device in Settings — and then gone before the first paint.
test("the companion can be switched off and stays off after a reload", async ({ page }) => {
  await page.goto("/en/no-such-page")
  const character = page.locator("main [data-day-character]")
  await expect(character).toBeVisible()

  await page.goto("/en/login")
  await page.getByLabel("Email").fill("demo@daylab.dev")
  await page.getByLabel("Password").fill("daylab-demo")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto("/en/settings")
  const toggle = page.getByRole("switch", { name: "The little cell" })
  await expect(toggle).toBeChecked()
  await toggle.click()
  try {
    await expect(toggle).not.toBeChecked()
    await page.goto("/en/no-such-page")
    await expect(character).toBeHidden()
    await page.reload()
    await expect(character).toBeHidden()
  } finally {
    // the switch is device-local, but leave the browser as we found it
    await page.goto("/en/settings")
    await page.getByRole("switch", { name: "The little cell" }).click()
    await expect(page.getByRole("switch", { name: "The little cell" })).toBeChecked()
  }
})
