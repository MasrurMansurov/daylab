import { expect, test } from "@playwright/test"

// The January experiment's page is where the post and the letters lead: on a phone, joining is on
// the first screen, without scrolling; "nobody has joined yet" is never said.

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

for (const [lang, signUp, nobody] of [
  ["ru", "Создать аккаунт и участвовать", "Пока никто не присоединился"],
  ["en", "Create an account to join", "Nobody has joined yet"],
] as const) {
  test(`/${lang}/lab/phone-night on a phone: joining on the first screen (${lang})`, async ({ page }) => {
    await page.goto(`/${lang}/lab/phone-night`)
    const join = page.getByRole("button", { name: signUp }).or(page.getByRole("link", { name: signUp }))
    await expect(join).toBeVisible()
    // in the first screen as it opens, whole, no scrolling
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await expect(join).toBeInViewport({ ratio: 1 })
    await expect(page.getByText(nobody)).toHaveCount(0)
  })
}

test("a guest on a phone: saving and joining is on the first screen too", async ({ page }) => {
  await page.goto("/en/start")
  await page.getByRole("button", { name: "Read 1 page" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
  await page.goto("/en/lab/phone-night")
  const save = page.getByRole("region", { name: "Join the experiment" }).getByRole("button").first()
  await expect(save).toBeVisible()
  await expect(save).toBeInViewport({ ratio: 1 })
})
