import { createClient } from "@supabase/supabase-js"
import { expect, test } from "@playwright/test"

import { e2eSupabase } from "./local-db"

// Notifications speak the app's language: reminder_settings.locale (what send-reminders reads)
// follows the language the app is opened in and the language switcher — before, it stayed the
// one from the day reminders were switched on.

const admin = () => {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false } })
}

test("the reminders' language follows the app's", async ({ page }) => {
  const a = admin()
  const { data: users } = await a.auth.admin.listUsers()
  const tester = users.users.find((u) => u.email === "tester@daylab.dev")!
  const reminderLocale = async () =>
    (await a.from("reminder_settings").select("locale").eq("user_id", tester.id).single()).data?.locale
  // reminders switched on while the app was in English
  await a.from("reminder_settings").upsert({ user_id: tester.id, enabled: true, locale: "en", timezone: "Asia/Dushanbe" })

  try {
    await page.goto("/en/login")
    await page.getByLabel("Email").fill("tester@daylab.dev")
    await page.getByLabel("Password").fill("daylab-tester")
    await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
    await expect(page).toHaveURL(/\/en\/dashboard$/)

    // the app opened in Russian (a link, a bookmark): the reminders switch to Russian
    await page.goto("/ru/dashboard")
    await expect.poll(reminderLocale, { timeout: 10_000 }).toBe("ru")

    // the language switcher: back to English
    await page.getByRole("button", { name: /^Язык/ }).click()
    await page.getByRole("menuitem", { name: "English" }).click()
    await expect(page).toHaveURL(/\/en\/dashboard$/)
    await expect.poll(reminderLocale, { timeout: 10_000 }).toBe("en")
  } finally {
    await a.from("reminder_settings").delete().eq("user_id", tester.id)
  }
})
