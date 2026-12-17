import { expect, test, type Page } from "@playwright/test"

import { clickAction } from "./actions"

const TESTER = { email: "tester@streakly.dev", password: "streakly-tester" } // private profile

async function signIn(page: Page) {
  await page.goto("/login")
  await page.getByLabel("Email").fill(TESTER.email)
  await page.getByLabel("Password").fill(TESTER.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

test("anonymous visitors are asked to sign in to follow", async ({ page }) => {
  await page.goto("/u/demo")
  await expect(page.getByRole("link", { name: "Sign in to follow" })).toBeVisible()
  // inside #main: while a streamed part of the page is swapped in, React keeps a hidden copy outside it
  await expect(page.locator("#main").getByText(/\d+ followers? · \d+ following/)).toBeVisible()
})

test("follow a public profile, see their check-ins, unfollow", async ({ page }) => {
  await signIn(page)
  await page.goto("/friends")
  await expect(page.getByText("You're not following anyone yet")).toBeVisible()

  await page.getByRole("link", { name: "Try the demo profile" }).click()
  await expect(page).toHaveURL(/\/u\/demo$/)
  await clickAction(page, page.getByRole("button", { name: "Follow", exact: true }))
  await expect(page.getByRole("button", { name: "Following" })).toHaveAttribute("aria-pressed", "true")

  await page.goto("/friends")
  await expect(page.getByRole("link", { name: /Demo User/ }).first()).toBeVisible()
  // the feed: one row per person and day, their check-ins as chips
  await expect(page.locator("main section li li", { hasText: "Read 10 pages" }).first()).toBeVisible()

  // the row's "…" menu: start a pact or unfollow
  await page.getByRole("button", { name: /^Actions for Demo User/ }).click()
  await clickAction(page, page.getByRole("menuitem", { name: "Unfollow" }))
  await page.reload()
  await expect(page.getByText("You're not following anyone yet")).toBeVisible()
})
