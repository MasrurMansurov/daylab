import { expect, test, type Page } from "@playwright/test"

import { confirmEmailRequired, deleteAccount, newestLink, openEmailLink } from "./mail"

// The most common way in from the post: someone without a session opens the experiment's (or the
// challenge's) page, signs up from there — and the confirmation link brings them back to that page,
// ready to join, not to Today. The same for "I have an account" and for sending the email again.

const address = (what: string) => `e2e-join-${what}-${Date.now()}@example.com`
const password = () => `Str3ak!y-${crypto.randomUUID()}`

async function signUpFrom(page: Page, path: string, email: string) {
  await page.goto(path)
  await page.getByRole("main").getByRole("link", { name: /^(Create an account to join|Создать аккаунт и участвовать)$/ }).click()
  await expect(page).toHaveURL(/\/login\?signup=1&next=/)
  await expect(page.getByRole("tab", { name: /^(Sign up|Регистрация)$/ })).toHaveAttribute("aria-selected", "true")
  await page.getByLabel(/^(Email)$/).fill(email)
  await page.getByLabel(/^(Password|Пароль)$/).fill(password())
  await page.getByRole("button", { name: /^(Create account|Создать аккаунт)$/ }).click()
}

for (const { name, path, join, leave } of [
  { name: "experiment", path: "/en/lab/phone-night", join: "Join the experiment", leave: "Leave the experiment" },
  { name: "challenge", path: "/ru/c/january-2027", join: "Участвовать", leave: "Выйти из челленджа" },
]) {
  test(`no session → the ${name}'s page → sign up → (the email link) → back on that page → join`, async ({ page }) => {
    test.setTimeout(90_000)
    const email = address(name)
    await signUpFrom(page, path, email)
    if (await confirmEmailRequired()) {
      await expect(page.getByText(/^(Check your inbox|Проверьте почту)$/)).toBeVisible({ timeout: 15_000 })
      // (openEmailLink knows only the English "Continue")
      await page.goto(await newestLink(email))
      await page.getByRole("button", { name: /^(Continue|Продолжить)$/ }).click()
    }
    await expect(page).toHaveURL(new RegExp(`${path}$`), { timeout: 15_000 })

    if (name === "challenge") {
      // a brand-new account has no habit yet: join with a new one
      const fresh = page.getByRole("radio", { name: "Новая ежедневная привычка" })
      if (await fresh.count()) await fresh.check({ force: true })
      await page.getByRole("textbox", { name: "Название новой привычки" }).fill("E2E: не пропускать дважды")
    }
    await page.getByRole("main").getByRole("button", { name: join, exact: true }).click()
    await expect(page.getByRole("main").getByRole("button", { name: leave })).toBeVisible()
    await page.getByRole("main").getByRole("button", { name: leave }).click()
    // leaving an experiment asks first (it deletes the nights and answers); a challenge doesn't
    if (name === "experiment") await page.getByRole("dialog").getByRole("button", { name: "Leave and delete" }).click()
    await expect(page.getByRole("main").getByRole("button", { name: join, exact: true })).toBeVisible()
    await deleteAccount(page)
  })
}

test("the email sent again also comes back to the experiment's page", async ({ page }) => {
  test.skip(!(await confirmEmailRequired()), '"Confirm email" is off')
  test.setTimeout(90_000)
  const email = address("resend")
  await signUpFrom(page, "/en/lab/phone-night", email)
  await expect(page.getByText("Check your inbox")).toBeVisible({ timeout: 15_000 })
  const first = await newestLink(email, 1)
  await page.waitForTimeout(1100) // the local Supabase sends at most one email a second per address
  await page.getByRole("button", { name: "Send the email again" }).click()
  const newest = await newestLink(email, 2)
  expect(newest).not.toBe(first)
  await openEmailLink(page, newest)
  await expect(page).toHaveURL(/\/en\/lab\/phone-night$/, { timeout: 15_000 })
  await deleteAccount(page)
})

test("“I have an account” from the experiment's page signs in back to it; a foreign next is ignored", async ({ page, browser }) => {
  test.setTimeout(90_000)
  const email = address("signin")
  const pass = password()
  // an account to sign in with (signed up the ordinary way, from the login page)
  await page.goto("/en/login?signup=1")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(pass)
  await page.getByRole("button", { name: "Create account" }).click()
  if (await confirmEmailRequired()) {
    await expect(page.getByText("Check your inbox")).toBeVisible({ timeout: 15_000 })
    await openEmailLink(page, await newestLink(email))
  }
  // without a page to come back to, it's Today as before
  await expect(page).toHaveURL(/\/en\/dashboard(\?.*)?$/, { timeout: 15_000 })

  const other = await browser.newContext()
  const p2 = await other.newPage()
  await p2.goto("/en/lab/phone-night")
  await p2.getByRole("main").getByRole("link", { name: "Already have an account? Sign in" }).click()
  await expect(p2).toHaveURL(/\/en\/login\?next=%2Fen%2Flab%2Fphone-night$/)
  await p2.getByLabel("Email").fill(email)
  await p2.getByLabel("Password").fill(pass)
  await p2.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(p2).toHaveURL(/\/en\/lab\/phone-night$/, { timeout: 15_000 })

  // someone else's address in ?next= is not followed
  await p2.context().clearCookies()
  await p2.goto("/en/login?next=https%3A%2F%2Fevil.example%2Fen%2Flab%2Fx")
  await p2.getByLabel("Email").fill(email)
  await p2.getByLabel("Password").fill(pass)
  await p2.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(p2).toHaveURL(/\/en\/dashboard$/, { timeout: 15_000 })
  await other.close()
  await deleteAccount(page)
})
