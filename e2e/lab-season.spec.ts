import { expect, test, type Page } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"

import { en } from "../src/i18n/dictionaries/en"
import { ru } from "../src/i18n/dictionaries/ru"
import { analyze, assignment, pairs, PHONE_NIGHT, type Season } from "../src/lib/lab"
import { labCopy } from "../src/lib/lab-copy"
import { e2eSupabase } from "./local-db"
import { daytimeZone } from "./zones"

// The January experiment as a participant lives it, at today's real date. A person's experiment row
// carries their own season, and the app reads it before the protocol's dates, so moving the row
// moves the whole season: the days before it, night 1 tonight, the morning after, a missed morning,
// the sealed result and the kinds of result. The join window (open on 10 January, closed on the 11th)
// hangs on the real date and the protocol's constant: that one is rehearsed with a shifted clock.
//
// The experiment's screens follow the person's clock (src/lib/lab-day.ts: before 05:00 it is still
// last night), so each test runs in a zone where it is now the middle of the day: Dushanbe or
// Kuala Lumpur when they are, else a whole-hour zone at noon (e2e/zones.ts). Before-05:00 is
// e2e/lab-morning.spec.ts.
const DUSHANBE = daytimeZone("Asia/Dushanbe", "Asia/Kuala_Lumpur")
const KUALA_LUMPUR = daytimeZone("Asia/Kuala_Lumpur", "Asia/Dushanbe")
test.use({ timezoneId: DUSHANBE })

const dict = { en, ru }
type Lang = keyof typeof dict

function admin() {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false, autoRefreshToken: false } })
}

/** A calendar day `offset` days from today in `timeZone`. */
const day = (offset: number, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(Date.now() + offset * 86_400_000))

/**
 * A new account in the January experiment, signed in on `page`, whose 31-night season starts
 * `startOffset` days from today (joined two days before it, as on 30 December).
 */
async function participant(page: Page, { startOffset, lang = "en", timeZone = DUSHANBE }: { startOffset: number; lang?: Lang; timeZone?: string }) {
  const a = admin()
  const email = `e2e-season-${crypto.randomUUID()}@example.com`
  const password = `Str3ak!y-${crypto.randomUUID()}`
  const created = await a.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { day_start: { h: 0 } } })
  expect(created.error).toBeNull()
  const id = created.data.user!.id
  const start = day(startOffset, timeZone)
  const end = day(startOffset + 30, timeZone)
  const joinedOn = day(startOffset - 2, timeZone)
  // the database fills in the protocol's dates on insert; then the season moves
  const row = await a.from("experiments").insert({ user_id: id, protocol: "phone-night", joined_on: joinedOn }).select("id, seed").single()
  expect(row.error).toBeNull()
  const moved = await a.from("experiments").update({ season_start: start, season_end: end }).eq("id", row.data!.id)
  expect(moved.error).toBeNull()

  await page.goto(`/${lang}/login`)
  await page.getByLabel(/^(Email)$/).fill(email)
  await page.getByLabel(/^(Password|Пароль)$/).fill(password)
  await page.getByRole("button", { name: dict[lang].auth.submitSignIn, exact: true }).last().click()
  await expect(page).toHaveURL(new RegExp(`/${lang}/dashboard`))
  // the server decides "today" by the time-zone cookie, set after the first page
  await expect.poll(async () => decodeURIComponent((await page.context().cookies()).find((c) => c.name === "tz")?.value ?? "")).toBe(timeZone)

  const season: Season = { ...PHONE_NIGHT, start, end }
  const seed = row.data!.seed as string
  return {
    id,
    season,
    seed,
    nights: assignment(season, seed),
    /** energy (and mood) for the mornings `offsets` days from today */
    async rateDays(values: { offset: number; energy: number }[]) {
      const { error } = await a.from("daily_moods").upsert(values.map((v) => ({ user_id: id, day: day(v.offset, timeZone), mood: v.energy, energy: v.energy })))
      expect(error).toBeNull()
    },
    async ratings() {
      const { data } = await a.from("daily_moods").select("day, mood, energy").eq("user_id", id)
      return new Map((data ?? []).map((r) => [r.day as string, { mood: r.mood as number | null, energy: r.energy as number | null }]))
    },
    today: () => day(0, timeZone),
    cleanup: () => a.auth.admin.deleteUser(id),
  }
}

const copy = (lang: Lang) => ({ t: dict[lang], c: labCopy(dict[lang], PHONE_NIGHT) })

async function rateEnergy(page: Page, lang: Lang, level: number) {
  const { t } = copy(lang)
  await page.getByRole("radio", { name: `${t.feeling.energy}: ${t.feeling.energyScale[level - 1]}` }).first().click()
}

test("before the season: Today counts the days to the start", async ({ page }) => {
  const p = await participant(page, { startOffset: 1 })
  try {
    const { t, c } = copy("en")
    await page.goto("/en/dashboard")
    await expect(page.getByRole("main")).toContainText(t.lab.dashIn(c.short, 1))
  } finally {
    await p.cleanup()
  }
})

test("the first evening: Today says which night tonight is, by the person's own coin", async ({ browser }) => {
  const page = await (await browser.newContext({ timezoneId: KUALA_LUMPUR })).newPage()
  const p = await participant(page, { startOffset: 0, lang: "ru", timeZone: KUALA_LUMPUR })
  try {
    const { t, c } = copy("ru")
    await page.goto("/ru/dashboard")
    const main = page.getByRole("main")
    await expect(main).toContainText(t.lab.night(1, 31))
    // shown with a capital letter: "Сегодня телефон спит вне спальни"
    await expect(main).toContainText(new RegExp(c.tonight[p.nights[0]].replace(/ /g, "\\s+"), "i"))
  } finally {
    await p.cleanup()
  }
})

test("the morning after: the energy rating is saved for today and is the result of night 1", async ({ page }) => {
  const p = await participant(page, { startOffset: -1 })
  try {
    const { t } = copy("en")
    await page.goto("/en/dashboard")
    await expect(page.getByRole("main")).toContainText(t.lab.night(2, 31))
    await expect(page.getByRole("main")).toContainText(t.lab.rateMorning)
    await rateEnergy(page, "en", 4)
    await expect.poll(async () => (await p.ratings()).get(p.today())?.energy ?? null).toBe(4)
    const read = pairs(p.season, p.seed, day(-3, DUSHANBE), await p.ratings(), p.today())
    expect(read.map((x) => x.night)).toEqual([0])
    await page.reload()
    await expect(page.getByRole("main")).not.toContainText(t.lab.rateMorning)
    // "1 of 1 mornings so far rated": out of the mornings there have been
    await page.goto("/en/lab/phone-night")
    await expect(page.getByRole("main")).toContainText(t.lab.rated(1, 1).split(".")[0])
  } finally {
    await p.cleanup()
  }
})

test("a missed morning stays missed: Today asks only for this morning, and only this morning is saved", async ({ page }) => {
  const p = await participant(page, { startOffset: -3 })
  try {
    const { t } = copy("en")
    await p.rateDays([{ offset: -2, energy: 3 }]) // night 1's morning; night 2's (yesterday) is missed
    // three mornings so far (this one included), one rated
    await page.goto("/en/lab/phone-night")
    await expect(page.getByRole("main")).toContainText(t.lab.rated(1, 3).split(".")[0])
    await page.goto("/en/dashboard")
    await expect(page.getByRole("main")).toContainText(t.lab.rateMorning)
    await rateEnergy(page, "en", 4)
    await expect.poll(async () => [...(await p.ratings()).keys()].sort()).toEqual([day(-2, DUSHANBE), p.today()].sort())
  } finally {
    await p.cleanup()
  }
})

test("the result stays sealed until the last morning is rated, then opens; the day after, it opens by itself", async ({ browser }) => {
  const { t, c } = copy("en")
  // the last night was yesterday: this morning is the last one
  const page = await (await browser.newContext({ timezoneId: DUSHANBE })).newPage()
  const last = await participant(page, { startOffset: -31 })
  // the last night was two days ago, and its morning (yesterday) was never rated
  const page2 = await (await browser.newContext({ timezoneId: DUSHANBE })).newPage()
  const after = await participant(page2, { startOffset: -32 })
  try {
    await last.rateDays(Array.from({ length: 20 }, (_, i) => ({ offset: -1 - i, energy: 3 })))
    await page.goto("/en/lab/phone-night")
    await expect(page.getByRole("main")).toContainText(c.sealedUntil)
    await expect(page.getByRole("main")).not.toContainText(t.lab.resultTitle)
    await page.goto("/en/dashboard")
    await rateEnergy(page, "en", 3)
    await expect.poll(async () => (await last.ratings()).get(last.today())?.energy ?? null).toBe(3)
    await page.goto("/en/lab/phone-night")
    await expect(page.getByRole("main")).toContainText(t.lab.resultTitle)

    await after.rateDays(Array.from({ length: 20 }, (_, i) => ({ offset: -2 - i, energy: 3 })))
    await page2.goto("/en/lab/phone-night")
    await expect(page2.getByRole("main")).toContainText(t.lab.resultTitle)
  } finally {
    await last.cleanup()
    await after.cleanup()
  }
})

/** The result sentence for a level, as a pattern (the numbers vary). */
function resultPattern(lang: Lang, level: string) {
  const { t, c } = copy(lang)
  // the page sets non-breaking spaces after short words (typo()): any space matches
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+")
  const fill = (s: string) => new RegExp(esc(s).replaceAll("§", "[−\\-+]?[\\d.,]+"))
  if (level === "notEnough") return fill(c.result.notEnough(0, 0).replace(/\d+/g, "§"))
  if (level === "clear") return new RegExp(`${fill(c.result.clear("§", "§", true)).source}|${fill(c.result.clear("§", "§", false)).source}`)
  if (level === "same") return fill(t.lab.result.same)
  if (level === "unclear") return fill(t.lab.result.unclear("§", "§"))
  return fill(t.lab.result.early)
}

for (const { name, lang, timeZone, value } of [
  // higher energy after the phone-outside nights
  { name: "a clear difference", lang: "en" as Lang, timeZone: DUSHANBE, value: (cond: string, i: number) => (cond === "B" ? [4, 4, 5, 4][i % 4] : [3, 3, 2, 3][i % 4]) },
  // the same mornings either way
  { name: "about the same", lang: "ru" as Lang, timeZone: KUALA_LUMPUR, value: (_: string, i: number) => [3, 3, 4, 3, 3][i % 5] },
  // a wide spread either way
  { name: "no clear difference", lang: "en" as Lang, timeZone: KUALA_LUMPUR, value: (_: string, i: number) => [1, 5, 2, 4, 5, 1, 3][i % 7] },
  // only four mornings
  { name: "too few rated mornings", lang: "ru" as Lang, timeZone: DUSHANBE, value: (_: string, i: number) => (i < 4 ? 3 : null) },
]) {
  test(`the result: ${name}, exactly as the analysis says (${lang.toUpperCase()}, ${timeZone})`, async ({ browser }) => {
    const page = await (await browser.newContext({ timezoneId: timeZone })).newPage()
    // the season ended two days ago, so the result is open
    const p = await participant(page, { startOffset: -32, lang, timeZone })
    try {
      const values = p.nights
        .map((cond, night) => ({ offset: -31 + night, energy: value(cond, night) }))
        .filter((v): v is { offset: number; energy: number } => v.energy != null)
      await p.rateDays(values)
      const want = analyze(p.season, p.seed, pairs(p.season, p.seed, day(-34, timeZone), await p.ratings(), p.today()))
      await page.goto(`/${lang}/lab/phone-night`)
      await expect(page.getByRole("main")).toContainText(copy(lang).t.lab.resultTitle)
      await expect(page.getByRole("main")).toContainText(resultPattern(lang, want.level))
    } finally {
      await p.cleanup()
    }
  })
}
