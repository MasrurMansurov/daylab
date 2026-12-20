import { expect, test, type Browser, type Page } from "@playwright/test"

import { e2eSupabase } from "./local-db"

import { confirmEmailRequired, deleteAccount, inbox, newestLink, oldStyleLink, openEmailLink, signUpAndConfirm } from "./mail"

// Email links with Supabase's "Confirm email" on (npm run e2e) or off (-- --confirm-email=off):
// sign-up, signing in before confirming, sending the email again, an outdated link, a password
// reset, a link opened in another browser, and a demo guest saving their progress.
// Every test makes its own account and deletes it at the end.

const password = () => `Str3ak!y-${crypto.randomUUID()}`
const address = (what: string) => `e2e-${what}-${Date.now()}@example.com`

async function signInWith(browser: Browser, email: string, pass: string) {
  const page = await (await browser.newContext()).newPage()
  await page.goto("/en/login")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(pass)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  return page
}

async function askForReset(page: Page, email: string) {
  await page.goto("/en/login")
  await page.getByRole("button", { name: "Forgot password?" }).click()
  await expect(page.getByText("Reset your password")).toBeVisible()
  await page.getByLabel("Email").fill(email)
  await page.getByRole("button", { name: "Send link" }).click()
  await expect(page.getByText(`If ${email} has an account, a link to set a new password is on its way.`, { exact: false })).toBeVisible()
}


// the guest line: the save offer, or the quiet "guest mode" line (samples gone once saving starts)
const GUEST_LINE = /^(With no check-ins, your guest data will be deleted in \d+ days|Guest mode: your data stays while you check in)/

test("sign-up: confirm first, send again, an old link explains itself, the newest one signs you in", async ({ page }) => {
  test.skip(!(await confirmEmailRequired()), '"Confirm email" is off')
  const email = address("signup")
  const pass = password()
  await page.goto("/en/login")
  await page.getByRole("tab", { name: "Sign up" }).click()
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(pass)
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page.getByText("Check your inbox")).toBeVisible()
  const first = await newestLink(email, 1)

  // signing in before confirming: say what to do, offer the email again
  await page.getByRole("button", { name: "Back to sign in" }).click()
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(pass)
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  const notice = page.getByRole("alert").filter({ hasText: "Confirm your email first" })
  await expect(notice).toContainText(`We sent a link to ${email}.`)
  await page.waitForTimeout(1100) // the local Supabase sends at most one email a second per address
  await notice.getByRole("button", { name: "Send the email again" }).click()
  await expect(page.getByText("Sent. Only the newest link works.")).toBeVisible()
  const newest = await newestLink(email, 2)
  expect(newest).not.toBe(first)

  // the first link no longer works, and the page says why
  await openEmailLink(page, first)
  // (Supabase also leaves its own #error=… fragment on the URL)
  await expect(page).toHaveURL(/\/en\/login\?error=otp_expired(#.*)?$/)
  await expect(page.getByText("This link has expired or was already used.", { exact: false })).toBeVisible()

  // the newest one confirms and signs in
  await openEmailLink(page, newest)
  await expect(page.getByText("Email confirmed. Welcome to Daylab.")).toBeVisible()
  await expect(page).toHaveURL(/\/en\/dashboard$/) // the notice cleans up the address bar
  await deleteAccount(page)
})

test("forgot password: the emailed link sets a new password, the old one stops working", async ({ page, browser }) => {
  test.setTimeout(90_000)
  const email = address("reset")
  const oldPass = password()
  await page.goto("/en/login")
  await page.getByRole("tab", { name: "Sign up" }).click()
  await signUpAndConfirm(page, email, oldPass)

  const visitor = await (await browser.newContext()).newPage()
  await askForReset(visitor, email)
  const before = (await inbox(email)).length
  await openEmailLink(visitor, await newestLink(email, before))
  await expect(visitor).toHaveURL(/\/en\/reset$/)
  await expect(visitor.getByText(`For ${email}.`)).toBeVisible()
  const newPass = password()
  await visitor.getByLabel("New password").fill(newPass)
  await visitor.getByRole("button", { name: "Save password" }).click()
  await expect(visitor.getByText("Password saved. You're signed in.")).toBeVisible()
  await expect(visitor).toHaveURL(/\/en\/dashboard$/)

  const withOld = await signInWith(browser, email, oldPass)
  await expect(withOld.getByText("Invalid email or password")).toBeVisible()
  const withNew = await signInWith(browser, email, newPass)
  await expect(withNew).toHaveURL(/\/en\/dashboard$/)
  await deleteAccount(withNew)
})

test("the main case: a reset asked for in the installed app, the link opened in Safari", async ({ page, browser }) => {
  test.setTimeout(90_000)
  const email = address("elsewhere")
  await page.goto("/en/login")
  await page.getByRole("tab", { name: "Sign up" }).click()
  await signUpAndConfirm(page, email, password())

  // "the app on the Home Screen" and "Safari" are two browsers: iOS keeps their storage apart
  const homeScreenApp = await (await browser.newContext()).newPage()
  await askForReset(homeScreenApp, email)
  const link = await newestLink(email, (await inbox(email)).length)
  expect(new URL(link).pathname).toBe("/auth/confirm")

  const safari = await (await browser.newContext()).newPage()
  await openEmailLink(safari, link)
  await expect(safari).toHaveURL(/\/en\/reset$/)
  const newPass = password()
  await safari.getByLabel("New password").fill(newPass)
  await safari.getByRole("button", { name: "Save password" }).click()
  await expect(safari).toHaveURL(/\/en\/dashboard$/)

  // back in the app: the new password works there
  await homeScreenApp.goto("/en/login")
  await homeScreenApp.getByLabel("Email").fill(email)
  await homeScreenApp.getByLabel("Password").fill(newPass)
  await homeScreenApp.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(homeScreenApp).toHaveURL(/\/en\/dashboard$/)

  // the same link again: used, and the page says so
  const again = await (await browser.newContext()).newPage()
  await openEmailLink(again, link)
  await expect(again.getByText("This link has expired or was already used.", { exact: false })).toBeVisible()
  // /reset without a reset session explains instead of showing a form
  await again.goto("/en/reset")
  await expect(again.getByText("This link no longer works")).toBeVisible()
  // the browser that signed up was signed out by the reset (it ends every other session, and
  // pages ask Supabase each time): clean up from the app, signed in with the new password
  await deleteAccount(homeScreenApp)
})

test("links of the old kind (emails sent before the templates changed) still work", async ({ page, browser }) => {
  test.setTimeout(90_000)
  const email = address("oldlink")
  await page.goto("/en/login")
  await page.getByRole("tab", { name: "Sign up" }).click()
  await signUpAndConfirm(page, email, password())

  // asked and opened in the same browser: works as before
  const same = await (await browser.newContext()).newPage()
  await askForReset(same, email)
  await same.goto(oldStyleLink(await newestLink(email, (await inbox(email)).length), "recovery"))
  await expect(same).toHaveURL(/\/en\/reset$/)
  await expect(same.getByText(`For ${email}.`)).toBeVisible()

  // opened in another browser: the old link can't sign in there, and says what to do
  const asked = await (await browser.newContext()).newPage()
  await asked.waitForTimeout(1100) // the local Supabase sends at most one email a second per address
  await askForReset(asked, email)
  const other = await (await browser.newContext()).newPage()
  await other.goto(oldStyleLink(await newestLink(email, (await inbox(email)).length), "recovery"))
  await expect(other.getByText("This link was opened in a different browser.", { exact: false })).toBeVisible()
  await deleteAccount(page)
})

test("a demo guest saves their progress: their habit and check-in survive until the email is confirmed", async ({ page, browser }) => {
  test.setTimeout(90_000)
  await page.goto("/en/demo")
  await page.getByRole("button", { name: "Try without signing up" }).first().click()
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 })

  // the guest's own habit, checked in today
  const name = `E2E own ${Date.now()}`
  await page.getByRole("button", { name: "New habit" }).click()
  await page.getByLabel("Name").fill(name)
  await page.getByRole("button", { name: "Create habit" }).click()
  const cell = page.getByRole("button", { name: `Mark "${name}" as done today` })
  await cell.click()
  const done = page.getByRole("button", { name: `Mark "${name}" as not done today` })
  await expect(done).toHaveAttribute("aria-pressed", "true")

  const email = address("guest")
  const pass = password()
  await page.getByRole("button", { name: "Save progress" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Email").fill(email)
  await dialog.getByLabel("Password").fill(pass)
  await dialog.getByRole("button", { name: "Create account" }).click()

  if (await confirmEmailRequired()) {
    await expect(dialog.getByRole("heading", { name: "Check your inbox" })).toBeVisible({ timeout: 15_000 })
    await expect(dialog).toContainText(`Open the link we sent to ${email}.`)
    await page.waitForTimeout(1100)
    await dialog.getByRole("button", { name: "Send the email again" }).click()
    await expect(page.getByText("Sent. Only the newest link works.")).toBeVisible()
    const link = await newestLink(email, 2)

    // not confirmed yet: still the demo, and the habit and check-in are all there
    await page.reload()
    await expect(page.getByText(GUEST_LINE)).toBeVisible()
    await expect(done).toHaveAttribute("aria-pressed", "true")

    await openEmailLink(page, link)
    await expect(page.getByText("Email confirmed. Your progress is saved to your account.")).toBeVisible({ timeout: 15_000 })
  } else {
    await expect(page.getByText(/Your account is ready/)).toBeVisible({ timeout: 15_000 })
  }
  await expect(page.getByText(GUEST_LINE)).toHaveCount(0)
  await expect(done).toHaveAttribute("aria-pressed", "true")

  // the account works on its own: email and password, in a fresh browser
  const fresh = await signInWith(browser, email, pass)
  await expect(fresh).toHaveURL(/\/en\/dashboard$/)
  await expect(fresh.getByRole("button", { name: `Mark "${name}" as not done today` })).toHaveAttribute("aria-pressed", "true")
  await deleteAccount(fresh)
})

test("a guest opens the confirmation link on another device: it signs in there, with the demo's data", async ({ page, browser }) => {
  test.skip(!(await confirmEmailRequired()), '"Confirm email" is off')
  test.setTimeout(90_000)
  await page.goto("/en/demo")
  await page.getByRole("button", { name: "Try without signing up" }).first().click()
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 })
  const name = `E2E phone ${Date.now()}`
  await page.getByRole("button", { name: "New habit" }).click()
  await page.getByLabel("Name").fill(name)
  await page.getByRole("button", { name: "Create habit" }).click()
  await page.getByRole("button", { name: `Mark "${name}" as done today` }).click()
  await expect(page.getByRole("button", { name: `Mark "${name}" as not done today` })).toHaveAttribute("aria-pressed", "true")

  const email = address("phone")
  const pass = password()
  await page.getByRole("button", { name: "Save progress" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Email").fill(email)
  await dialog.getByLabel("Password").fill(pass)
  await dialog.getByRole("button", { name: "Create account" }).click()
  await expect(dialog.getByRole("heading", { name: "Check your inbox" })).toBeVisible({ timeout: 15_000 })

  // the email is opened on the phone: the link signs in there, with everything from the demo
  const phone = await (await browser.newContext()).newPage()
  await openEmailLink(phone, await newestLink(email))
  await expect(phone.getByText("Email confirmed. Your progress is saved to your account.")).toBeVisible({ timeout: 15_000 })
  await expect(phone).toHaveURL(/\/en\/dashboard$/)
  await expect(phone.getByRole("button", { name: `Mark "${name}" as not done today` })).toHaveAttribute("aria-pressed", "true")
  await expect(phone.getByText(GUEST_LINE)).toHaveCount(0)
  // and email + password work too
  const laptop = await (await browser.newContext()).newPage()
  await laptop.goto("/en/login")
  await laptop.getByLabel("Email").fill(email)
  await laptop.getByLabel("Password").fill(pass)
  await laptop.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(laptop).toHaveURL(/\/en\/dashboard$/)
  await deleteAccount(phone)
})

test("a mail scanner opening the link first doesn't use it up", async ({ page, browser }) => {
  const email = address("scanner")
  await page.goto("/en/login")
  await page.getByRole("tab", { name: "Sign up" }).click()
  await signUpAndConfirm(page, email, password())
  const asked = await (await browser.newContext()).newPage()
  await askForReset(asked, email)
  const link = await newestLink(email, (await inbox(email)).length)

  // the scanner: fetches the link and follows every redirect, twice for good measure
  for (let i = 0; i < 2; i++) {
    const res = await asked.request.get(link)
    expect(res.ok()).toBe(true)
    expect(new URL(res.url()).pathname).toBe("/en/confirm")
  }

  // the person, afterwards: the link still works
  const person = await (await browser.newContext()).newPage()
  await openEmailLink(person, link)
  await expect(person).toHaveURL(/\/en\/reset$/)
  await expect(person.getByText(`For ${email}.`)).toBeVisible()
  await deleteAccount(page)
})

test("after a password reset, another device is signed out", async ({ page, browser }) => {
  const email = address("devices")
  await page.goto("/en/login")
  await page.getByRole("tab", { name: "Sign up" }).click()
  await signUpAndConfirm(page, email, password()) // "the laptop", signed in

  const { url, key } = e2eSupabase()
  const renew = (refreshToken: string) =>
    fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
  // the laptop's session, from its cookie (whole or in chunks .0, .1 …; not the PKCE verifier)
  const cookies = (await page.context().cookies()).filter((c) => /^sb-[^-]+-auth-token(\.\d+)?$/.test(c.name))
  const raw = cookies.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true })).map((c) => c.value).join("")
  const session = JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64").toString("utf8")) as { refresh_token: string }
  // control: before the reset it renews (and hands out the token the laptop would use next)
  const before = await renew(session.refresh_token)
  expect(before.status, "the laptop's session renews before the reset").toBe(200)
  const nextToken = ((await before.json()) as { refresh_token: string }).refresh_token

  const phone = await (await browser.newContext()).newPage()
  await askForReset(phone, email)
  await openEmailLink(phone, await newestLink(email, (await inbox(email)).length))
  await phone.getByLabel("New password").fill(password())
  await phone.getByRole("button", { name: "Save password" }).click()
  await expect(phone).toHaveURL(/\/en\/dashboard$/)

  // after it: the laptop can't renew any more (its current access token runs out within the hour)
  expect((await renew(nextToken)).status, "the laptop's session renews after the reset").toBe(400)
  // and the laptop is out: opening Today (the page asks Supabase while it renders) leads to sign-in
  await page.goto("/en/dashboard")
  await expect(page).toHaveURL(/\/en\/login$/)
  // the phone, where the password was reset, stays signed in
  await phone.reload()
  await expect(phone).toHaveURL(/\/en\/dashboard$/)
  await deleteAccount(phone)
})
