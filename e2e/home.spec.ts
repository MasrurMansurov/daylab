import { expect, test } from "@playwright/test"

// The landing page is for people who don't have Daylab yet.

test("signed in: the site and the logo open Today; ?home still shows the landing page", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("Email").fill("demo@daylab.dev")
  await page.getByLabel("Password").fill("daylab-demo")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/dashboard$/)

  const res = await page.goto("/en")
  await expect(page).toHaveURL(/\/en\/dashboard$/)
  // a per-person redirect must never be cached by the CDN or the browser
  const hop = await res!.request().redirectedFrom()!.response()
  expect(hop!.status()).toBe(307)
  expect(hop!.headers()["cache-control"]).toContain("no-store")

  // the logo inside the app goes straight to Today
  await page.goto("/en/progress")
  await page.getByRole("link", { name: "Daylab" }).first().click()
  await expect(page).toHaveURL(/\/en\/dashboard$/)

  // "About Daylab" opens the landing page on purpose
  await page.goto("/en?home")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Does this habit actually work for you?")
})

test("signed out: the landing page as usual", async ({ page }) => {
  const res = await page.goto("/en")
  expect(res!.status()).toBe(200)
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Does this habit actually work for you?")
})

test("the landing page shows no unfilled placeholder, RU and EN", async ({ page }) => {
  for (const path of ["/en", "/ru"]) {
    await page.goto(path)
    await expect(page.locator("body"), path).toContainText(/Daylab/)
    await expect(page.locator("body"), path).not.toContainText("${")
  }
})

test("what you can test: January's experiment comes first while one can join, then it's gone", async ({ page }) => {
  // the server decides by the visitor's day: UTC before the time-zone cookie is set, then Dushanbe (playwright.config.ts)
  const days = ["UTC", "Asia/Dushanbe"].map((timeZone) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date()))
  const open = days.every((d) => d <= "2027-01-10")
  test.skip(!open && days.some((d) => d <= "2027-01-10"), "the last day to join is ending in one of the two time zones")

  for (const [path, name] of [
    ["/en", "January: the phone sleeps outside the bedroom · join by 10 January"],
    ["/ru", "Январь: телефон ночует вне спальни · запись до 10 января"],
  ] as const) {
    await page.goto(path)
    const list = page.getByRole("list").filter({ has: page.locator('a[href$="/lab/screens-off"]') })
    if (open) {
      await expect(list.getByRole("link").first(), path).toHaveAccessibleName(name)
      await expect(list.getByRole("link").first(), path).toHaveAttribute("href", `${path}/lab/phone-night`)
    } else {
      await expect(list.locator('a[href$="/lab/phone-night"]'), path).toHaveCount(0)
    }
    await expect(list.getByRole("link"), path).toHaveCount(open ? 6 : 5)
  }
})

test("private pages ask to sign in", async ({ page }) => {
  for (const path of ["/en/me", "/en/wrapped"]) {
    await page.goto(path)
    await expect(page, path).toHaveURL(/\/en\/login$/)
  }
})

test("landing: no comparison, the freeze explained once, an example that isn't January's, one closing action", async ({ page }) => {
  await page.goto("/en")
  await expect(page.getByText("Typical tracker")).toHaveCount(0)
  await expect(page.getByText(/Often limited to 3/)).toHaveCount(0)
  // the freeze is explained in one place, with its condition
  await expect(page.getByRole("main").getByText(/freeze/i)).toHaveCount(1)
  await expect(page.getByText(/two a month for every daily habit/)).toBeVisible()
  // the example result is the evening walk, not the January experiment (it hasn't started), and says
  // that "no clear difference" is a common answer
  await expect(page.getByText("points of morning mood")).toBeVisible()
  await expect(page.getByText("Often the answer is different: “no clear difference”. That’s a result too.")).toBeVisible()
  await expect(page.getByText("points of morning energy")).toHaveCount(0)

  const closing = page.getByRole("region", { name: "Who builds Daylab" })
  await expect(closing.getByRole("link", { name: "Start without signing up" })).toHaveAttribute("href", "/en/start")
  await expect(closing.getByRole("link", { name: "Report a bug or idea" })).toHaveAttribute("href", /github\.com\/MasrurMansurov\/daylab\/issues\/new$/)
  await expect(closing.getByRole("link", { name: "Or create an account right away" })).toHaveAttribute("href", "/en/login?signup=1")

  await page.goto("/ru")
  await expect(page.getByRole("region", { name: "Кто делает Daylab" }).getByText("Масрур Мансуров")).toBeVisible()
})

test("the closing button leads to the first habit; a guest on the site gets a way back", async ({ page }) => {
  await page.goto("/en")
  await page.getByRole("region", { name: "Who builds Daylab" }).getByRole("link", { name: "Start without signing up" }).click()
  await expect(page).toHaveURL(/\/en\/start$/)
  await page.getByRole("button", { name: "Drink a glass of water" }).click()
  await page.getByRole("button", { name: "Skip" }).click()
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 })

  // a demo guest is not redirected away from the landing page — and sees it as a visitor
  await page.goto("/en")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Does this habit actually work for you?")
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Today" })).toHaveCount(0)
  // the main button now leads back too (decided in the browser: the landing stays one cached page)
  // (the hero's and the closing one)
  for (const link of await page.getByRole("main").getByRole("link", { name: "Back to my habits" }).all()) {
    await expect(link).toHaveAttribute("href", "/en/dashboard")
  }
  // the sidebar's way back (the tab bar's "My habits" on phones)
  await page.locator("#sidebar").getByRole("link", { name: /^(My habits|Back to my habits)$/ }).filter({ visible: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
})
