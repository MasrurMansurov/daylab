import { expect, test, type Page } from "@playwright/test"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"

import { en } from "../src/i18n/dictionaries/en"
import { formatDay } from "../src/i18n"
import { PHONE_NIGHT } from "../src/lib/lab"
import { labCopy } from "../src/lib/lab-copy"
import { e2eSupabase } from "./local-db"
import { daytimeZone } from "./zones"

// The end of an experiment and leaving it, at today's real date (the season moves with the row, as
// in lab-season.spec.ts): leaving asks first; between the last night and the result there's no
// "leave" and no note about tonight's night; on the last morning, once it's rated, Experiments puts
// the run with the results and says honestly from which day the next one can start.
const ZONE = daytimeZone("Asia/Dushanbe", "Asia/Kuala_Lumpur")
test.use({ timezoneId: ZONE })

const admin = () => {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false, autoRefreshToken: false } })
}
const day = (offset: number) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date(Date.now() + offset * 86_400_000))

/** A January participant whose 31-night season started `startOffset` days from today, signed in. */
async function participant(page: Page, startOffset: number) {
  const a = admin()
  const email = `e2e-end-${crypto.randomUUID()}@example.com`
  const password = `Str3ak!y-${crypto.randomUUID()}`
  const created = await a.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { day_start: { h: 0 } } })
  expect(created.error).toBeNull()
  const id = created.data.user!.id
  const row = await a.from("experiments").insert({ user_id: id, protocol: "phone-night", joined_on: day(startOffset - 2) }).select("id").single()
  expect(row.error).toBeNull()
  expect((await a.from("experiments").update({ season_start: day(startOffset), season_end: day(startOffset + 30) }).eq("id", row.data!.id)).error).toBeNull()
  await page.goto("/en/login")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: en.auth.submitSignIn, exact: true }).last().click()
  await expect(page).toHaveURL(/\/en\/dashboard/)
  await expect.poll(async () => decodeURIComponent((await page.context().cookies()).find((c) => c.name === "tz")?.value ?? "")).toBe(ZONE)
  const own: SupabaseClient = createClient(e2eSupabase().url, e2eSupabase().key, { auth: { persistSession: false } })
  expect((await own.auth.signInWithPassword({ email, password })).error).toBeNull()
  return {
    id,
    experimentId: row.data!.id as string,
    own,
    rate: async (offsets: number[]) => {
      const { error } = await a.from("daily_moods").upsert(offsets.map((o) => ({ user_id: id, day: day(o), energy: 3 + (o % 2) })))
      expect(error).toBeNull()
    },
    cleanup: () => a.auth.admin.deleteUser(id),
  }
}

const main = (page: Page) => page.getByRole("main")

test("leaving asks first, with the focus on staying; leaving deletes the nights and answers, not the morning ratings", async ({ page }) => {
  const me = await participant(page, -5) // night 6 tonight
  try {
    await me.rate([-4, -3, -2, -1])
    const a = admin()
    expect((await a.from("experiment_nights").insert({ experiment_id: me.experimentId, night: day(-2), followed: true })).error).toBeNull()

    await page.goto("/en/lab/phone-night")
    await main(page).getByRole("button", { name: en.lab.leave }).click()
    const dialog = page.getByRole("dialog", { name: en.lab.leaveTitle })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText(en.lab.leaveText)).toBeVisible()
    await expect(dialog.getByRole("button", { name: en.lab.leaveStay })).toBeFocused()
    // Enter on the focused button stays
    await page.keyboard.press("Enter")
    await expect(dialog).toBeHidden()
    expect((await a.from("experiments").select("id").eq("id", me.experimentId)).data).toHaveLength(1)

    await main(page).getByRole("button", { name: en.lab.leave }).click()
    await page.getByRole("dialog").getByRole("button", { name: en.lab.leaveConfirm }).click()
    await expect(page.getByText(en.lab.left)).toBeVisible()
    expect((await a.from("experiments").select("id").eq("id", me.experimentId)).data).toEqual([])
    expect((await a.from("experiment_nights").select("night").eq("experiment_id", me.experimentId)).data).toEqual([])
    expect((await a.from("daily_moods").select("day").eq("user_id", me.id)).data).toHaveLength(4)
  } finally {
    await me.cleanup()
  }
})

test("after the last night, before the result: no leaving, no note about tonight's night", async ({ page }) => {
  // during the season both are there (reminders are off for a new account)
  const during = await participant(page, -5)
  try {
    await page.goto("/en/lab/phone-night")
    await expect(main(page).getByText(en.lab.remindersOff)).toBeVisible()
    await expect(main(page).getByRole("button", { name: en.lab.leave })).toBeVisible()
  } finally {
    await during.cleanup()
  }
  await page.context().clearCookies()

  const last = await participant(page, -31) // the last night was last night; this morning isn't rated
  try {
    await last.rate([-20, -10, -1])
    await page.goto("/en/lab/phone-night")
    await expect(main(page).getByText(en.lab.seasonOver)).toBeVisible()
    await expect(main(page).getByText(en.lab.resultTitle)).toHaveCount(0)
    await expect(main(page).getByText(en.lab.remindersOff)).toHaveCount(0)
    await expect(main(page).getByRole("button", { name: en.lab.leave })).toHaveCount(0)
  } finally {
    await last.cleanup()
  }
})

test("the last morning, once rated: Experiments shows the result with the results, and the next one from tomorrow", async ({ page }) => {
  const me = await participant(page, -31)
  try {
    const e = en.experiments
    await me.rate([...Array.from({ length: 30 }, (_, i) => -30 + i)]) // every morning but this one
    await page.goto("/en/experiments")
    await expect(main(page).getByRole("heading", { name: e.now })).toBeVisible() // still sealed: it holds "Now"

    await me.rate([0])
    await page.goto("/en/experiments")
    await expect(main(page).getByRole("heading", { name: e.now })).toHaveCount(0)
    await expect(main(page).getByText(e.noResults)).toHaveCount(0)
    const results = main(page).getByRole("region", { name: e.results })
    await expect(results).toContainText(labCopy(en, PHONE_NIGHT).title)
    const tomorrow = formatDay("en", day(1), { day: "numeric", month: "long" })
    await expect(main(page).getByText(e.startsFrom(tomorrow))).toBeVisible()
    await expect(main(page).getByRole("button", { name: en.lab.join, exact: true })).toHaveCount(0)
    await expect(main(page).getByText(`· ${e.fromDate(tomorrow)}`).first()).toBeVisible()
    await expect(main(page).getByText(e.afterCurrent)).toHaveCount(0)

    // and the database indeed takes the next season only from tomorrow (one at a time)
    const now = await me.own.from("experiments").insert({ protocol: "screens-off", joined_on: day(0) })
    expect(now.error?.code).toBe("23P01")
  } finally {
    await me.cleanup()
  }
})
