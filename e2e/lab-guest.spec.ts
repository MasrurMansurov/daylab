import { createClient } from "@supabase/supabase-js"
import { expect, test, type Page } from "@playwright/test"

import { confirmEmailRequired, deleteAccount, newestLink, openEmailLink } from "./mail"
import { e2eSupabase } from "./local-db"

// A guest who came for the experiment: save the progress on its page (no new sign-up — a guest
// already has a session, so "create an account" only bounced to Today), confirm the email when
// that's on, and land back on the experiment, ready to join.

const admin = () => {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false } })
}

test("guest → the experiment's page → save progress → (confirm the email) → join", async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto("/en/start")
  await page.getByRole("button", { name: "Drink a glass of water" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })

  await page.goto("/en/lab/phone-night")
  await expect(page.getByText("You're in guest mode. To join, save your progress as a free account: just an email, and your check-ins stay.")).toBeVisible()
  await expect(page.getByText(/demo account/i)).toHaveCount(0)
  await page.getByRole("button", { name: "Save progress" }).click()
  const dialog = page.getByRole("dialog")
  const email = `e2e-labguest-${Date.now()}@example.com`
  await dialog.getByLabel("Email").fill(email)
  await dialog.getByLabel("Password").fill(`Str3ak!y-${crypto.randomUUID()}`)
  await dialog.getByRole("button", { name: "Create account" }).click()

  if (await confirmEmailRequired()) {
    await expect(dialog.getByRole("heading", { name: "Check your inbox" })).toBeVisible({ timeout: 15_000 })
    // the link brings the person back to the experiment, not to Today
    await openEmailLink(page, await newestLink(email))
    await expect(page).toHaveURL(/\/en\/lab\/phone-night$/, { timeout: 15_000 })
  } else {
    await expect(dialog).toHaveCount(0, { timeout: 15_000 })
  }

  // an account now: joining is one tap
  await page.getByRole("button", { name: "Join the experiment" }).click()
  await expect(page.getByRole("button", { name: "Leave the experiment" })).toBeVisible()
  // the habit from before saving is still there
  await page.goto("/en/dashboard")
  await expect(page.locator("h3", { hasText: "Drink a glass of water" })).toBeVisible()

  await page.goto("/en/lab/phone-night")
  await page.getByRole("button", { name: "Leave the experiment" }).click()
  // leaving asks first (it deletes the nights and answers)
  await page.getByRole("dialog").getByRole("button", { name: "Leave and delete" }).click()
  await expect(page.getByRole("button", { name: "Join the experiment" })).toBeVisible()
  await deleteAccount(page)
})

async function signIn(page: Page) {
  await page.goto("/en/login")
  await page.getByLabel("Email").fill("tester@daylab.dev")
  await page.getByLabel("Password").fill("daylab-tester")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/en\/dashboard$/)
}

test("during an experiment: how many nights are rated, of about 20 — and nothing about the result", async ({ page }) => {
  test.slow()
  const a = admin()
  const { data: users } = await a.auth.admin.listUsers()
  const tester = users.users.find((u) => u.email === "tester@daylab.dev")!
  await signIn(page)
  await page.goto("/en/lab/screens-off")
  await page.getByRole("button", { name: "Join the experiment" }).click()
  await expect(page.getByRole("button", { name: "Leave the experiment" })).toBeVisible()
  const day = (d: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dushanbe" }).format(new Date(Date.now() - d * 86_400_000))
  try {
    // joined four days ago; the mornings after two of those nights rated
    // (a rolling season starts on the night of joining: move the whole season back too)
    const { error } = await a
      .from("experiments")
      .update({ joined_on: day(4), season_start: day(4), season_end: day(4 - 27) })
      .eq("user_id", tester.id)
      .eq("protocol", "screens-off")
    expect(error).toBeNull()
    // only these two ratings (other tests may have rated a morning for the tester)
    await a.from("daily_moods").delete().eq("user_id", tester.id)
    await a.from("daily_moods").upsert([3, 2].map((d) => ({ user_id: tester.id, day: day(d), energy: 4 })))
    await page.reload()
    const progress = page.locator("[data-lab-progress]")
    await expect(progress).toHaveText("Rated nights: 2 of ~20, about what a reliable answer needs.")
    // no hint of the answer anywhere while it runs
    await expect(page.getByText(/higher|lower|than after/i)).toHaveCount(0)
  } finally {
    await a.from("daily_moods").delete().eq("user_id", tester.id)
    await page.goto("/en/lab/screens-off")
    await page.getByRole("button", { name: "Leave the experiment" }).click()
    // leaving asks first (it deletes the nights and answers)
    await page.getByRole("dialog").getByRole("button", { name: "Leave and delete" }).click()
    await expect(page.getByRole("button", { name: "Join the experiment" })).toBeVisible()
  }
})

test("guest → the challenge's page → save progress → (confirm the email) → join with their habit", async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto("/en/start")
  await page.getByRole("button", { name: "Drink a glass of water" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
  // the sidebar's way back (a tab on phones) is quiet for a guest too: one green button per page
  await page.goto("/en/c/january-2027")
  const back = page.locator("#sidebar").getByRole("link", { name: /^(My habits|Back to my habits)$/ }).filter({ visible: true })
  await expect(back.first()).toBeVisible()
  expect(await back.first().getAttribute("class")).not.toMatch(/\bbg-primary\b/)

  await expect(page.getByText("You're in guest mode. To join, save your progress as a free account: just an email, and your check-ins stay.")).toBeVisible()
  await expect(page.getByText(/demo account/i)).toHaveCount(0)
  await page.getByRole("main").getByRole("button", { name: "Save progress" }).click()
  const dialog = page.getByRole("dialog")
  const email = `e2e-challengeguest-${Date.now()}@example.com`
  await dialog.getByLabel("Email").fill(email)
  await dialog.getByLabel("Password").fill(`Str3ak!y-${crypto.randomUUID()}`)
  await dialog.getByRole("button", { name: "Create account" }).click()

  if (await confirmEmailRequired()) {
    await expect(dialog.getByRole("heading", { name: "Check your inbox" })).toBeVisible({ timeout: 15_000 })
    await openEmailLink(page, await newestLink(email))
    await expect(page).toHaveURL(/\/en\/c\/january-2027$/, { timeout: 15_000 })
  } else {
    await expect(dialog).toHaveCount(0, { timeout: 15_000 })
  }

  // an account now: join with the habit started as a guest
  await page.getByRole("radio", { name: "Drink a glass of water" }).check({ force: true })
  await page.getByRole("button", { name: "Join the challenge" }).click()
  await expect(page.getByRole("button", { name: "Leave the challenge" })).toBeVisible()
  await page.getByRole("button", { name: "Leave the challenge" }).click()
  await expect(page.getByRole("button", { name: "Join the challenge" })).toBeVisible()
  await deleteAccount(page)
})
