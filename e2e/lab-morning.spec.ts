import { expect, test, type Browser, type Page } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"

import { en } from "../src/i18n/dictionaries/en"
import { ru } from "../src/i18n/dictionaries/ru"
import { assignment, PHONE_NIGHT, type Season } from "../src/lib/lab"
import { labCopy } from "../src/lib/lab-copy"
import { addHabit } from "./actions"
import { e2eSupabase } from "./local-db"
import { daytimeZone, etcZoneAt } from "./zones"

// A running experiment between midnight and 05:00 (src/lib/lab-day.ts): the night under way is still
// last night's — its condition, "Night N of M" — on Today, Experiments and the experiment's page; the
// morning can't be rated yet, not on the screen and not on the server; without an experiment nothing
// changes. At the real date: each test runs in a zone where the clock now shows the hour it needs.

const dict = { en, ru }
type Lang = keyof typeof dict
const NIGHT = etcZoneAt(2) // 02:xx now
const DAY = daytimeZone("Asia/Dushanbe", "Asia/Kuala_Lumpur")

function admin() {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false, autoRefreshToken: false } })
}
const day = (offset: number, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(Date.now() + offset * 86_400_000))
const any = (s: string) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+"), "i")

/** A signed-in account; in the January experiment when `startOffset` is given (its season starts that many days from today). */
async function person(browser: Browser, { timeZone, lang = "en", startOffset, dayStart = 0 }: { timeZone: string; lang?: Lang; startOffset?: number; dayStart?: number }) {
  const a = admin()
  const email = `e2e-morning-${crypto.randomUUID()}@example.com`
  const password = `Str3ak!y-${crypto.randomUUID()}`
  const created = await a.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { day_start: { h: dayStart } } })
  expect(created.error).toBeNull()
  const id = created.data.user!.id
  let season: Season | null = null
  let seed = ""
  if (startOffset !== undefined) {
    const row = await a.from("experiments").insert({ user_id: id, protocol: "phone-night", joined_on: day(startOffset - 2, timeZone) }).select("id, seed").single()
    expect(row.error).toBeNull()
    season = { ...PHONE_NIGHT, start: day(startOffset, timeZone), end: day(startOffset + 30, timeZone) }
    seed = row.data!.seed as string
    expect((await a.from("experiments").update({ season_start: season.start, season_end: season.end }).eq("id", row.data!.id)).error).toBeNull()
  }
  const page: Page = await (await browser.newContext({ timezoneId: timeZone })).newPage()
  await page.goto(`/${lang}/login`)
  await page.getByLabel(/^(Email)$/).fill(email)
  await page.getByLabel(/^(Password|Пароль)$/).fill(password)
  await page.getByRole("button", { name: dict[lang].auth.submitSignIn, exact: true }).last().click()
  await expect(page).toHaveURL(new RegExp(`/${lang}/dashboard`))
  await expect.poll(async () => decodeURIComponent((await page.context().cookies()).find((c) => c.name === "tz")?.value ?? "")).toBe(timeZone)
  const ratings = async () => (await a.from("daily_moods").select("day, energy").eq("user_id", id)).data ?? []
  return { page, id, season, nights: season ? assignment(season, seed) : [], ratings, cleanup: () => a.auth.admin.deleteUser(id) }
}

test("before 05:00 in a running season: last night everywhere, no scales, and when the morning opens (RU)", async ({ browser }) => {
  const t = ru
  const c = labCopy(t, PHONE_NIGHT)
  // the season began three days ago by the calendar: by the experiment's date it is still night 3
  const p = await person(browser, { timeZone: NIGHT, lang: "ru", startOffset: -3 })
  try {
    const night3 = [t.lab.night(3, 31), c.tonight[p.nights[2]]]
    await p.page.goto("/ru/dashboard")
    const main = p.page.getByRole("main")
    for (const s of night3) await expect(main).toContainText(any(s))
    await expect(main).not.toContainText(t.lab.night(4, 31))
    await expect(main).toContainText(t.feeling.morningAfter("5:00"))
    await expect(main.getByRole("radiogroup", { name: t.feeling.energy })).toHaveCount(0)
    await expect(main).not.toContainText(t.lab.rateMorning)

    await p.page.goto("/ru/lab/phone-night")
    for (const s of night3) await expect(p.page.getByRole("main")).toContainText(any(s))
    await p.page.goto("/ru/experiments")
    for (const s of night3) await expect(p.page.getByRole("main")).toContainText(any(s))
  } finally {
    await p.cleanup()
  }
})

test("the season's first day from midnight: night 1 (not 'starts tomorrow'), the morning still after 5:00", async ({ browser }) => {
  const t = en
  const c = labCopy(t, PHONE_NIGHT)
  // as at 00:30 on 1 January: the night under way (yesterday's) isn't the experiment's
  const p = await person(browser, { timeZone: NIGHT, startOffset: 0 })
  try {
    await p.page.goto("/en/dashboard")
    const main = p.page.getByRole("main")
    await expect(main).toContainText(t.lab.night(1, 31))
    await expect(main).toContainText(any(c.tonight[p.nights[0]]))
    await expect(main).not.toContainText(t.lab.dashIn(c.short, 1))
    await expect(main).toContainText(t.feeling.morningAfter("5:00"))
    await expect(main.getByRole("radiogroup", { name: t.feeling.energy })).toHaveCount(0)
  } finally {
    await p.cleanup()
  }
})

test("from 05:00: the night of the day and the scales back; the rating is saved for today", async ({ browser }) => {
  const t = en
  const c = labCopy(t, PHONE_NIGHT)
  const p = await person(browser, { timeZone: DAY, startOffset: -3 })
  try {
    await p.page.goto("/en/dashboard")
    const main = p.page.getByRole("main")
    await expect(main).toContainText(t.lab.night(4, 31))
    await expect(main).toContainText(any(c.tonight[p.nights[3]]))
    await expect(main).not.toContainText(t.feeling.morningAfter("5:00"))
    await main.getByRole("radio", { name: `${t.feeling.energy}: ${t.feeling.energyScale[3]}` }).click()
    await expect.poll(async () => (await p.ratings()).map((r) => `${r.day}:${r.energy}`)).toEqual([`${day(0, DAY)}:4`])
  } finally {
    await p.cleanup()
  }
})

test("the server refuses a rating before 05:00 from a page opened earlier, and saves nothing", async ({ browser }) => {
  const t = en
  const p = await person(browser, { timeZone: DAY, startOffset: -3 })
  try {
    // the page was opened in the evening (the scales are there)...
    await p.page.goto("/en/dashboard")
    const energy = p.page.getByRole("main").getByRole("radio", { name: `${t.feeling.energy}: ${t.feeling.energyScale[3]}` })
    await expect(energy).toBeVisible()
    // ...and it is past midnight now (the server reads the clock from the time-zone cookie)
    await p.page.context().addCookies([{ name: "tz", value: encodeURIComponent(NIGHT), domain: "localhost", path: "/" }])
    await energy.click()
    await expect(p.page.getByText(t.feeling.morningAfter("5:00"))).toBeVisible()
    await expect(energy).toHaveAttribute("aria-checked", "false")
    await p.page.waitForTimeout(500)
    expect(await p.ratings()).toEqual([])
  } finally {
    await p.cleanup()
  }
})

test("without an experiment nothing changes before 05:00: the scales are there and the rating is saved", async ({ browser }) => {
  const t = en
  const p = await person(browser, { timeZone: NIGHT })
  try {
    // the mood card shows once there is a habit (a brand-new account sees the starters first)
    await addHabit(p.page, "E2E: read 10 pages")
    await p.page.goto("/en/dashboard")
    const main = p.page.getByRole("main")
    await expect(main).not.toContainText(t.feeling.morningAfter("5:00"))
    await main.getByRole("radio", { name: `${t.feeling.energy}: ${t.feeling.energyScale[3]}` }).click()
    await expect.poll(async () => (await p.ratings()).map((r) => `${r.day}:${r.energy}`)).toEqual([`${day(0, NIGHT)}:4`])
  } finally {
    await p.cleanup()
  }
})

test("a day that starts at 06:00 keeps its hour: at 05:xx the morning opens after 6:00", async ({ browser }) => {
  test.skip(new Date().getUTCMinutes() >= 55, "too close to the hour: the clock would pass 06:00 during the test")
  const t = ru
  const p = await person(browser, { timeZone: etcZoneAt(5), lang: "ru", startOffset: -3, dayStart: 6 })
  try {
    await p.page.goto("/ru/dashboard")
    await expect(p.page.getByRole("main")).toContainText(t.feeling.morningAfter("6:00"))
  } finally {
    await p.cleanup()
  }
})
