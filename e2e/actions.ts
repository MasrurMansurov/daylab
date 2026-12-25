import { expect, type Locator, type Page, type Request } from "@playwright/test"

/*
 * Waiting for a server action. "Wait for any POST with a next-action header" is a trap: a page
 * load starts its own actions (syncTimezone on the first full load after sign-in, analytics), the
 * test catches that response, moves on or navigates away, and the browser cancels the real
 * request (cheers.spec.ts failed 2 runs in 20 that way). These helpers wait only for the actions
 * started by the step itself.
 */

const isAction = (r: Request) => r.method() === "POST" && "next-action" in r.headers()

/** Runs `fn`, then waits until every server action started since `fn` began has answered (at least one). */
export async function actionsDuring(page: Page, fn: () => Promise<unknown>) {
  const started: Request[] = []
  const onRequest = (r: Request) => {
    if (isAction(r)) started.push(r)
  }
  page.on("request", onRequest)
  try {
    await fn()
    await expect.poll(() => started.length, { message: "no server action started" }).toBeGreaterThan(0)
    await Promise.all(started.map((r) => r.response()))
  } finally {
    page.off("request", onRequest)
  }
}

/**
 * Waits until the element answers taps itself: React is attached, and for a `data-early-tap`
 * element its key is ready (before that, the early-tap script holds the tap and replays it later,
 * see src/lib/early-tap-script.ts).
 */
export async function untilLive(target: Locator) {
  await expect
    .poll(() =>
      target.evaluate((el) => {
        const hydrated = Object.keys(el).some((k) => k.startsWith("__reactProps"))
        const key = el.closest("[data-early-tap]")?.getAttribute("data-early-tap")
        const ready = (window as unknown as { __earlyTapReady?: Record<string, boolean> }).__earlyTapReady
        return hydrated && (!key || !!ready?.[key])
      })
    )
    .toBe(true)
}

/** Clicks once the element is live, then waits for the server action(s) this click started. */
export async function clickAction(page: Page, target: Locator) {
  await untilLive(target)
  await actionsDuring(page, () => target.click())
}

/**
 * A habit for a test, through the "New habit" form (the one-tap starters on an empty Today are
 * tiny first habits now; tests that need a particular habit make it here). Waits for its card.
 */
export async function addHabit(page: Page, name: string, { mini }: { mini?: string } = {}) {
  await page.getByRole("button", { name: "New habit", exact: true }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Name").fill(name)
  if (mini) await dialog.getByLabel(/^Mini version/).fill(mini)
  await dialog.getByRole("button", { name: "Create habit" }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator("[data-habit-row] h3", { hasText: name }).first()).toBeVisible()
}
