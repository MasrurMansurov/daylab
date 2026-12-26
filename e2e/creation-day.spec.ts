import { createClient } from "@supabase/supabase-js"
import { expect, test, type Page } from "@playwright/test"

import { e2eSupabase } from "./local-db"

// A habit's creation time is stored in UTC. Just after local midnight east of Greenwich it's still
// the day before in UTC, and the app used to cut the day out of that UTC timestamp: the day before
// the habit existed showed as a miss and the 30-day rate counted it (50% after the first check-in).
// The creation day is the owner's own day, by the same rule as "today".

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

const dayIn = (timeZone: string, at = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(at)

/** 00:01 on `day` in `timeZone`, as a UTC timestamp */
function justAfterMidnight(day: string, timeZone: string): string {
  const guess = Date.parse(`${day}T00:01:00Z`)
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(guess))
  const part = (type: string) => parts.find((p) => p.type === type)!.value
  const wall = Date.parse(`${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:00Z`)
  return new Date(guess - (wall - guess)).toISOString()
}

for (const timeZone of ["Asia/Kuala_Lumpur", "Asia/Dushanbe"]) {
  test.describe(timeZone, () => {
    test.use({ timezoneId: timeZone })

    test(`created at 00:01 in ${timeZone}: the day before isn't a miss, the rate is 100%`, async ({ page }) => {
      await page.goto("/en/start")
      await page.getByRole("button", { name: "Read 1 page" }).click()
      await page.getByRole("button", { name: "Skip" }).click()
      await expect(page).toHaveURL(/\/en\/dashboard$/, { timeout: 20_000 })
      // the server reads the time zone from the cookie the page sets
      await expect.poll(async () => decodeURIComponent((await page.context().cookies()).find((c) => c.name === "tz")?.value ?? "")).toBe(timeZone)

      // the habit was created at 00:01 today, local time: in UTC that's still yesterday
      const today = dayIn(timeZone)
      const createdAt = justAfterMidnight(today, timeZone)
      expect(createdAt.slice(0, 10) < today).toBe(true)
      const { data, error } = await admin()
        .from("habits")
        .update({ created_at: createdAt })
        .eq("user_id", await guestId(page))
        .eq("name", "Read 1 page")
        .select("id")
      expect(error).toBeNull()
      expect(data).toHaveLength(1)

      await page.reload()
      const card = page.locator("[data-slot=card]", { has: page.locator("h3", { hasText: "Read 1 page" }) })
      // all six days before today come before the habit — yesterday too (it used to be five)
      await expect(card.getByRole("button", { name: /before this habit started$/ })).toHaveCount(6)

      await card.getByRole("button", { name: 'Mark "Read 1 page" as done today' }).click()
      await expect(card.locator("button[aria-pressed]").first()).toHaveAttribute("aria-pressed", "true")
      // saved, not only shown: it's still there after a reload
      await expect(async () => {
        await page.reload()
        await expect(card.locator("button[aria-pressed]").first()).toHaveAttribute("aria-pressed", "true", { timeout: 2_000 })
      }).toPass({ timeout: 15_000 })

      await page.goto(`/en/habits/${data![0].id}`)
      const since = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${today}T00:00:00Z`))
      await expect(page.getByText(`since ${since}`)).toBeVisible()
      const rate = page.locator("dl > div", { has: page.getByText("30-day completion", { exact: true }) }).locator("dd")
      await expect(rate).toHaveText("100%")
    })
  })
}
