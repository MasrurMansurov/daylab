import { createClient } from "@supabase/supabase-js"
import { expect, test, type Page } from "@playwright/test"

import { e2eSupabase } from "./local-db"

// The first minute for someone new (/start): a tiny habit, one optional step, the check-in
// button; nothing asked on day one; the save offer from the third day.

const admin = () => {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false } })
}

/** the guest behind this browser (its session cookie) */
async function guestId(page: Page) {
  const cookie = (await page.context().cookies()).find((c) => /^sb-[^-]+-auth-token/.test(c.name))!
  const raw = decodeURIComponent(cookie.value).replace(/^base64-/, "")
  const session = JSON.parse(Buffer.from(raw, "base64").toString("utf8")) as { user: { id: string } }
  return session.user.id
}

const card = (page: Page, name: string) => page.locator("[data-habit-row]", { has: page.locator("h3", { hasText: name }) })

test("a newcomer: a tiny habit, checked off within a minute, nothing asked", async ({ page }) => {
  const started = Date.now()
  await page.goto("/en/start")
  await expect(page.getByRole("heading", { level: 1, name: "Which habit shall we start with?" })).toBeVisible()
  await expect(page.getByText("Free, open source, no sign-up")).toBeVisible()
  // six tiny ones and one's own
  for (const name of ["Drink a glass of water", "Stretch for 1 minute", "Read 1 page", "Do 5 squats", "Take 3 deep breaths", "Write 1 line about the day"]) {
    await expect(page.getByRole("button", { name })).toBeVisible()
  }
  await expect(page.getByRole("button", { name: "My own habit" })).toBeVisible()

  // one step: after what (optional) — skipped here
  await page.getByRole("button", { name: "Drink a glass of water" }).click()
  await expect(page.getByRole("heading", { name: "“Drink a glass of water”: after what?" })).toBeVisible()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })

  const water = card(page, "Drink a glass of water")
  const check = water.getByRole("button", { name: 'Mark "Drink a glass of water" as done today' })
  const box = (await check.boundingBox())!
  // (rounded: the browser reports 47.99998 now and then)
  expect(Math.round(box.width)).toBeGreaterThanOrEqual(48)
  expect(Math.round(box.height)).toBeGreaterThanOrEqual(48)

  // day one asks for nothing: a quiet line about the data, no offer, no share, no invite
  await expect(page.getByText(/^Guest mode: your data stays while you check in\. With no check-ins it's deleted on /)).toBeVisible()
  await expect(page.getByText(/Your guest data will be deleted/)).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Share" })).toHaveCount(0)
  // no row of zeros under the habit in the first days
  await expect(page.getByText("Best streak", { exact: true })).toHaveCount(0)
  // the six days before the habit existed aren't misses: a faint dot, no cell
  await expect(water.getByRole("button", { name: /before this habit started$/ })).toHaveCount(6)

  // the button's name says what a tap does, so after the tap it is found by its place
  const cell = water.locator("button[aria-pressed]").first()
  await check.click()
  await expect(cell).toHaveAttribute("aria-pressed", "true")
  expect(Date.now() - started).toBeLessThan(60_000)
  // the first check-in: a small moment and the one rule
  const first = page.getByRole("status").filter({ hasText: "Your first check-in" })
  await expect(first).toContainText("Tomorrow is day two.")
  await expect(first).toContainText("One rule: don't miss twice")
  // the card says it: no "first step" achievement toast on top
  await expect(page.getByText("Achievement earned: First step")).toHaveCount(0)
  await expect(page.getByText("Invite a friend")).toHaveCount(0)

  // undo right there
  await first.getByRole("button", { name: "Undo the check-in" }).click()
  await expect(cell).toHaveAttribute("aria-pressed", "false")
  await expect(first).toHaveCount(0)
  // checked again: an ordinary check-in now, with undo in the toast (the first week)
  await check.click()
  await expect(cell).toHaveAttribute("aria-pressed", "true")
  await expect(first).toHaveCount(0)
  await page.getByRole("button", { name: "Undo", exact: true }).click()
  await expect(cell).toHaveAttribute("aria-pressed", "false")
  // and kept
  await check.click()
  await expect(cell).toHaveAttribute("aria-pressed", "true")
  await page.reload()
  await expect(card(page, "Drink a glass of water").locator("button[aria-pressed]").first()).toHaveAttribute("aria-pressed", "true")

  // the first screen was counted (time to the first check-in starts there)
  const { data } = await admin().from("events").select("props").eq("user_id", await guestId(page)).eq("name", "onboarding_started")
  expect(data).toHaveLength(1)
  expect(data![0].props).toMatchObject({ starter: "water", cue: false, guest: true })
  expect(data![0].props.ms).toBeGreaterThan(0)
})

test("a cue and one's own habit; reduced motion keeps the moment, without confetti", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" })
  const page = await ctx.newPage()
  await page.goto("/en/start")
  await page.getByRole("button", { name: "My own habit" }).click()
  await page.getByLabel("Your habit").fill("Floss one tooth")
  await page.getByRole("button", { name: "Next" }).click()
  await page.getByRole("button", { name: "After brushing my teeth" }).click()
  await page.getByRole("button", { name: "Add the habit" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
  const floss = card(page, "Floss one tooth")
  // the plan is on the habit's page now (Today's row keeps to check-in, name, streak and week)
  await floss.getByRole("link", { name: "Floss one tooth" }).click()
  await expect(page.getByText("When: after brushing my teeth")).toBeVisible()
  await page.goBack()

  await floss.getByRole("button", { name: 'Mark "Floss one tooth" as done today' }).click()
  const first = page.getByRole("status").filter({ hasText: "Your first check-in" })
  await expect(first).toBeVisible()
  await expect(first.locator(".animate-confetti")).toHaveCount(0)
  await first.getByRole("button", { name: "Got it" }).click()
  await expect(first).toHaveCount(0)
  await ctx.close()
})

test("the third day: the save offer, with the date the guest data goes", async ({ page }) => {
  await page.goto("/en/start")
  await page.getByRole("button", { name: "Read 1 page" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
  await expect(page.getByText(/^Guest mode: your data stays while you check in\. With no check-ins it's deleted on /)).toBeVisible()

  // two days later (the account's first day moved back)
  const { error } = await admin().from("profiles").update({ created_at: new Date(Date.now() - 2 * 86_400_000).toISOString() }).eq("id", await guestId(page))
  expect(error).toBeNull()
  await page.reload()
  // the day the nightly cleanup (03:45 UTC) really deletes it: 7 days after the last activity
  // (here: the habit, made just now — the account itself was moved back), in the test's zone
  const { data: habit } = await admin().from("habits").select("created_at").eq("user_id", await guestId(page)).single()
  const due = Date.parse(habit!.created_at) + 7 * 86_400_000
  const run = new Date(due)
  run.setUTCHours(3, 45, 0, 0)
  if (run.getTime() <= due) run.setUTCDate(run.getUTCDate() + 1)
  const tz = "Asia/Dushanbe"
  const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d)
  const daysLeft = Math.round((Date.parse(ymd(run)) - Date.parse(ymd(new Date()))) / 86_400_000)
  const on = new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "long", day: "numeric" }).format(run)
  await expect(page.getByText(`With no check-ins, your guest data will be deleted in ${daysLeft} days, on ${on}`, { exact: true })).toBeVisible()
  await expect(page.getByText("Each check-in moves the date; an account keeps everything: just an email.")).toBeVisible()
  await expect(page.getByRole("button", { name: "Save progress" })).toBeVisible()
  await expect(page.getByText(/^Guest mode/)).toHaveCount(0)

  // the big offer is for Today only: Progress, Friends and the Profile keep the quiet line
  for (const path of ["/en/progress", "/en/friends", "/en/me"]) {
    await page.goto(path)
    await expect(page.getByText(/^Guest mode: your data stays while you check in\. With no check-ins it's deleted on /), path).toBeVisible()
    await expect(page.getByText(/^With no check-ins, your guest data will be deleted/), path).toHaveCount(0)
    // saving stays one tap away
    await expect(page.getByRole("button", { name: "Save progress" }), path).toBeVisible()
  }
})

test("notifications: our screen first, the browser's prompt only from its button", async ({ page }) => {
  await page.addInitScript(() => {
    let state: NotificationPermission = "default"
    ;(window as unknown as { asked: number }).asked = 0
    Object.defineProperty(Notification, "permission", { get: () => state })
    Notification.requestPermission = async () => {
      ;(window as unknown as { asked: number }).asked++
      state = "denied"
      return state
    }
  })
  await page.goto("/login")
  await page.getByLabel("Email").fill("tester@daylab.dev")
  await page.getByLabel("Password").fill("daylab-tester")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)

  const name = `E2E primer ${Date.now()}`
  await page.getByRole("button", { name: "New habit", exact: true }).click()
  await page.getByLabel("Name").fill(name)
  await page.getByRole("dialog").getByLabel(/^Reminder/).fill("07:45")
  await page.getByRole("button", { name: "Create habit" }).click()

  const primer = page.getByRole("dialog", { name: "Send you reminders?" })
  await expect(primer).toContainText("One notification at 07:45, and only if something for today is still unchecked.")
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0)
  // "Not now" spends nothing
  await primer.getByRole("button", { name: "Not now" }).click()
  await expect(primer).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0)

  // the same from settings: the switch opens our screen; "Allow" asks the browser
  await page.goto("/settings")
  await page.getByRole("switch", { name: "Daily reminder" }).click()
  await expect(page.getByRole("dialog", { name: "Send you reminders?" })).toBeVisible()
  await page.getByRole("button", { name: "Allow notifications" }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(1)

  // clean up the habit
  await page.goto("/dashboard")
  const c = card(page, name)
  await c.getByRole("button", { name: "Habit actions" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Delete", exact: true }).click()
  await expect(c).toHaveCount(0)
})

test("a guest's reminder time: no permission asked, an account explained", async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { asked: number }).asked = 0
    Object.defineProperty(Notification, "permission", { get: () => "default" })
    Notification.requestPermission = async () => ((window as unknown as { asked: number }).asked++, "denied")
  })
  await page.goto("/en/start")
  await page.getByRole("button", { name: "Read 1 page" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
  await page.getByRole("button", { name: "New habit", exact: true }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Name").fill("Stretch for 1 minute")
  await dialog.getByLabel(/^Reminder/).fill("08:30")
  await expect(dialog.getByText("Notifications start once you save your progress as an account.")).toBeVisible()
  await dialog.getByRole("button", { name: "Create habit" }).click()
  await expect(page.getByText("Reminders come with an account")).toBeVisible()
  await expect(page.getByRole("dialog", { name: "Send you reminders?" })).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0)
})

test.describe("iPhone, Safari, not on the Home Screen", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1" })
  test("a reminder time: how to add Daylab to the Home Screen, no permission prompt", async ({ page }) => {
    await page.addInitScript(() => {
      // Safari in a tab has no web push at all
      delete (window as unknown as { PushManager?: unknown }).PushManager
      ;(window as unknown as { asked: number }).asked = 0
      Notification.requestPermission = async () => ((window as unknown as { asked: number }).asked++, "denied")
    })
    await page.goto("/login")
    await page.getByLabel("Email").fill("tester@daylab.dev")
    await page.getByLabel("Password").fill("daylab-tester")
    await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
    await expect(page).toHaveURL(/\/dashboard$/)

    const name = `E2E ios ${Date.now()}`
    await page.getByRole("button", { name: "New habit", exact: true }).click()
    await page.getByLabel("Name").fill(name)
    await page.getByRole("dialog").getByLabel(/^Reminder/).fill("08:30")
    await page.getByRole("button", { name: "Create habit" }).click()
    const ios = page.getByRole("dialog", { name: "Reminders on iPhone" })
    await expect(ios).toContainText("08:30 is saved. Safari sends notifications only to Daylab on the Home Screen.")
    await expect(ios.getByRole("listitem")).toHaveText([
      "Tap Share at the bottom of Safari: the square with an arrow up.",
      "Choose “Add to Home Screen”, then Add.",
      "Open Daylab from the new icon, sign in and turn on reminders in settings.",
    ])
    await ios.getByRole("button", { name: "Got it" }).click()
    expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0)

    // settings say the same, and the switch stays off
    await page.goto("/settings")
    await expect(page.getByText("Choose “Add to Home Screen”, then Add.")).toBeVisible()
    await expect(page.getByRole("switch", { name: "Daily reminder" })).toBeDisabled()

    await page.goto("/dashboard")
    const c = card(page, name)
    await c.getByRole("button", { name: "Habit actions" }).click()
    await page.getByRole("menuitem", { name: "Delete" }).click()
    await page.getByRole("button", { name: "Delete", exact: true }).click()
    await expect(c).toHaveCount(0)
  })
})

test.describe("the Home Screen app on iPhone, nobody signed in", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148" })
  test("says how to bring over what was checked in in Safari, until closed", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "standalone", { get: () => true })
    })
    // the app's start page is Today: with nobody signed in it opens the sign-in page
    await page.goto("/en/dashboard")
    await expect(page).toHaveURL(/\/en\/login$/)
    const note = page.getByRole("status").filter({ hasText: "Checked in from Safari?" })
    await expect(note).toHaveText("Checked in from Safari? Save your progress there and sign in here, and everything comes along.")
    await note.getByRole("button", { name: "Close" }).click()
    await expect(note).toHaveCount(0)
    await page.reload()
    await expect(page.getByText("Checked in from Safari?")).toHaveCount(0)
  })
  test("not in Safari itself", async ({ page }) => {
    await page.goto("/en/login")
    await expect(page.getByLabel("Email")).toBeVisible()
    await expect(page.getByText("Checked in from Safari?")).toHaveCount(0)
  })
})
