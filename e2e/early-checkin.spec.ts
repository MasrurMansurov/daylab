import { expect, test, type Page } from "@playwright/test"

// On a slow phone a habit's cell is on screen a second or two before React attaches to it.
// A tap in that window used to vanish; now it's remembered and counts exactly once
// (src/lib/early-tap-script.ts). Uses a temporary habit of the private tester account.
const TESTER = { email: "tester@streakly.dev", password: "streakly-tester" }

const cellOf = (page: Page, id: string) => page.locator(`#${id} button[aria-pressed][aria-label^="Mark"]`).first()

test("slow phone: a check-in tapped before the page comes alive is saved once", async ({ browser }) => {
  test.slow()
  const desk = await (await browser.newContext()).newPage()
  await desk.goto("/login")
  await desk.getByLabel("Email").fill(TESTER.email)
  await desk.getByLabel("Password").fill(TESTER.password)
  await desk.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(desk).toHaveURL(/\/dashboard$/)

  const name = `E2E early tap ${Date.now()}`
  const card = desk.locator("[id^=habit-]", { has: desk.locator("h3", { hasText: name }) })
  await desk.getByRole("button", { name: "New habit" }).click()
  await desk.getByLabel("Name").fill(name)
  await desk.getByRole("button", { name: "Create habit" }).click()
  await expect(card).toBeVisible()
  const id = (await card.getAttribute("id"))!
  const habitId = id.replace(/^habit-/, "")

  try {
    const phone = await browser.newContext({
      storageState: await desk.context().storageState(),
      serviceWorkers: "block",
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const page = await phone.newPage()
    const cdp = await phone.newCDPSession(page)
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
    // server actions that carry this habit's id: the check-in (and an undo, if it ran twice)
    const toggles: string[] = []
    page.on("request", (r) => {
      if (r.method() === "POST" && "next-action" in r.headers() && r.postData()?.includes(habitId)) toggles.push(r.url())
    })

    await page.goto("/dashboard", { waitUntil: "commit" })
    const cell = cellOf(page, id)
    await cell.waitFor()
    expect(await cell.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps"))), "tap must land before hydration").toBe(false)
    await cell.tap({ force: true })
    await expect(cell).toHaveAttribute("data-early-tapped", "")
    await expect(cell).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 })
    await expect(cell).not.toHaveAttribute("data-early-tapped")
    // let anything that would fire twice fire
    await page.waitForLoadState("networkidle")
    await page.waitForTimeout(1500)
    expect(toggles, "exactly one check-in request").toHaveLength(1)
    await phone.close()

    // saved, and still done
    await desk.reload()
    await expect(cellOf(desk, id)).toHaveAttribute("aria-pressed", "true")
  } finally {
    await desk.goto("/dashboard")
    if (await card.count()) {
      await card.getByRole("button", { name: "Habit actions" }).click()
      await desk.getByRole("menuitem", { name: "Delete" }).click()
      await desk.getByRole("button", { name: "Delete", exact: true }).click()
      await expect(card).toHaveCount(0)
    }
  }
})
