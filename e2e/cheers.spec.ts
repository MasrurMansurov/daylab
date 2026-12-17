import { expect, test, type Browser, type Locator, type Page, type Request } from "@playwright/test"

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

// Click, then wait for the server action(s) *this click* started. A fresh page load starts its
// own action (syncTimezone, on the first full load after sign-in); waiting for "any action"
// used to catch that one, the test navigated away, and the browser cancelled the real request.
async function clickAction(page: Page, target: Locator) {
  // a tap before hydration does nothing, so wait until React is attached to the button
  await expect.poll(() => target.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps")))).toBe(true)
  const started: Request[] = []
  const onRequest = (r: Request) => {
    if (r.method() === "POST" && "next-action" in r.headers()) started.push(r)
  }
  page.on("request", onRequest)
  try {
    await target.click()
    await expect.poll(() => started.length).toBeGreaterThan(0)
    await Promise.all(started.map((r) => r.response()))
  } finally {
    page.off("request", onRequest)
  }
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
