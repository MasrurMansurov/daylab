import { expect, test, type Browser, type Page } from "@playwright/test"

import { clickAction } from "./actions"

// Growth plan 3.1: a high five from the friends feed, seen by the friend on Today.

const DEMO = { email: "demo@streakly.dev", password: "streakly-demo" } // public, checks in every day
const TESTER = { email: "tester@streakly.dev", password: "streakly-tester" } // private profile, "E2E Tester"

async function signedIn(browser: Browser, user: { email: string; password: string }): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  await page.goto("/login")
  await page.getByLabel("Email").fill(user.email)
  await page.getByLabel("Password").fill(user.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)
  return page
}

test("a high five in the feed reaches the friend, and can be taken back", async ({ browser }) => {
  test.slow()
  const tester = await signedIn(browser, TESTER)
  const demo = await signedIn(browser, DEMO)

  await tester.goto("/u/demo")
  await clickAction(tester, tester.getByRole("button", { name: "Follow", exact: true }))
  // the button stays disabled until the server has answered
  await expect(tester.getByRole("button", { name: "Following" })).toBeEnabled()

  try {
    await tester.goto("/friends")
    const five = () => tester.getByRole("button", { name: "High five to Demo User" }).first()
    await expect(five()).toHaveAttribute("aria-pressed", "false")
    await clickAction(tester, five())
    await expect(five()).toHaveAttribute("aria-pressed", "true")
    // saved, not just optimistic
    await tester.reload()
    await expect(five()).toHaveAttribute("aria-pressed", "true")

    // the friend sees who — even though the sender's profile is private
    // (the newest name comes first; real people may have sent high fives too)
    await demo.goto("/dashboard")
    await expect(demo.getByText(/^E2E Tester( and .+)? gave you a high five$/)).toBeVisible()

    // tap again: taken back
    await clickAction(tester, five())
    await tester.reload()
    await expect(five()).toHaveAttribute("aria-pressed", "false")
    await demo.reload()
    await expect(demo.getByText(/^E2E Tester( and .+)? gave you a high five$/)).toHaveCount(0)
  } finally {
    // never leave a high five behind, even if a step above failed
    await tester.goto("/friends")
    const left = tester.getByRole("button", { name: "High five to Demo User", pressed: true })
    if (await left.count()) {
      await clickAction(tester, left.first())
    }
    await tester.goto("/u/demo")
    await clickAction(tester, tester.getByRole("button", { name: "Following" }))
    await expect(tester.getByRole("button", { name: "Follow", exact: true })).toBeEnabled()
  }
})
