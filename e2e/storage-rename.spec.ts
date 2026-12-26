import { expect, test } from "@playwright/test"

import { OLD_STORAGE_PREFIX as OLD, STORAGE_PREFIX as NEW } from "../src/lib/storage-rename-script"
import { untilLive } from "./actions"

// What a browser saved under the product's old name survives the rename
// (src/lib/storage-rename-script.ts): an unsent offline check-in is still sent, and a setting
// is honoured before the first paint. Uses the demo account; the check-in is undone at the end.

test("an offline check-in saved under the old name is still sent, and settings still apply", async ({ page }) => {
  await page.goto("/en/login")
  await page.getByLabel("Email").fill("demo@daylab.dev")
  await page.getByLabel("Password").fill("daylab-demo")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)

  // a habit not done today
  const card = page.locator("[id^=habit-]").filter({ has: page.locator('button[aria-pressed="false"][aria-label^="Mark"]') }).first()
  const id = (await card.getAttribute("id"))!
  const habitId = id.replace(/^habit-/, "")
  const today = await page.evaluate(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dushanbe" }).format(new Date()))

  // what the old version left behind: a queued check-in, the companion switched off, a session flag
  await page.evaluate(
    ({ OLD, habitId, today }) => {
      localStorage.setItem(`${OLD}offline:demo`, JSON.stringify([{ habitId, date: today, done: true }]))
      localStorage.setItem(`${OLD}reminder-sound`, "off")
      sessionStorage.setItem(`${OLD}tz-synced`, "Asia/Dushanbe")
    },
    { OLD, habitId, today }
  )

  await page.reload()
  // the setting moved to the new name (the companion switch is gone: the chime is the device setting now)
  expect(await page.evaluate((k) => localStorage.getItem(k), `${NEW}reminder-sound`)).toBe("off")
  // the queued check-in was sent: saved on the server, still there after another reload
  const cell = page.locator(`#${id} button[aria-pressed][aria-label^="Mark"]`).first()
  await expect(cell).toHaveAttribute("aria-pressed", "true")
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), `${NEW}offline:demo`)).toBeNull() // sent, so emptied
  await page.reload()
  await expect(cell).toHaveAttribute("aria-pressed", "true")

  // nothing left under the old name; the rest under the new one
  const keys = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)])
  expect(keys.filter((k) => k.startsWith(OLD))).toEqual([])
  expect(keys).toContain(`${NEW}reminder-sound`)

  // restore the demo
  await page.evaluate((k) => localStorage.removeItem(k), `${NEW}reminder-sound`)
  await untilLive(cell)
  await cell.click()
  await expect(cell).toHaveAttribute("aria-pressed", "false")
  await page.waitForLoadState("networkidle")
})
