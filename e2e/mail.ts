import { expect, type Page } from "@playwright/test"

import { e2eSupabase } from "./local-db"

/*
 * Emails from the local Supabase land in Mailpit (no real mail is sent). These helpers read
 * them, and tell whether "Confirm email" is on, so the tests run with it on or off
 * (npm run e2e -- --confirm-email=off).
 */

function mailpit() {
  const url = process.env.E2E_MAILPIT_URL
  if (!url || !/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error(`[e2e] E2E_MAILPIT_URL must be the local Mailpit, got ${url}`)
  return `${url.replace(/\/$/, "")}/api/v1`
}

type Message = { ID: string; Subject: string; Created: string }

/** Messages to `email`, newest first. */
export async function inbox(email: string): Promise<Message[]> {
  const res = await fetch(`${mailpit()}/search?query=${encodeURIComponent(`to:"${email}"`)}`)
  return ((await res.json()).messages ?? []) as Message[]
}

/** Waits until `email` has at least `count` messages; returns the link in the newest one. */
export async function newestLink(email: string, count = 1): Promise<string> {
  let messages: Message[] = []
  await expect.poll(async () => (messages = await inbox(email)).length, { message: `email to ${email}`, timeout: 15_000 }).toBeGreaterThanOrEqual(count)
  const message = await (await fetch(`${mailpit()}/message/${messages[0].ID}`)).json()
  // the button in our templates (supabase/templates), else the first link of a plain email
  const href = (message.HTML as string | undefined)?.match(/href="([^"]*\/auth\/[^"]*)"/)?.[1]
  const link = href?.replaceAll("&amp;", "&") ?? (message.Text as string).match(/https?:\/\/\S+/)?.[0]
  if (!link) throw new Error(`[e2e] no link in "${messages[0].Subject}"`)
  return link
}

/**
 * The same email as a link of the old kind (Supabase's /auth/v1/verify → /auth/callback?code=…),
 * as in emails sent before the templates switched to /auth/confirm: those must keep working.
 */
export function oldStyleLink(link: string, type: "signup" | "recovery" | "email_change") {
  const url = new URL(link)
  const token = url.searchParams.get("token_hash")
  const redirect = url.searchParams.get("redirect_to")
  if (!token || !redirect) throw new Error(`[e2e] not an /auth/confirm link: ${link}`)
  const { url: api } = e2eSupabase()
  return `${api}/auth/v1/verify?token=${encodeURIComponent(token)}&type=${type}&redirect_to=${encodeURIComponent(redirect)}`
}

/**
 * Opens an email link the way a person does: our links (/auth/confirm) land on a page with a
 * "Continue" button, and only pressing it uses the one-time token; links of the old kind go
 * straight through Supabase.
 */
export async function openEmailLink(page: Page, link: string) {
  await page.goto(link)
  if (new URL(page.url()).pathname.endsWith("/confirm")) {
    await page.getByRole("button", { name: "Continue" }).click()
    await page.waitForURL((url) => !url.pathname.endsWith("/confirm"))
  }
}

let required: boolean | undefined
/** Is "Confirm email" on in the local Supabase? */
export async function confirmEmailRequired(): Promise<boolean> {
  if (required === undefined) {
    const { url, key } = e2eSupabase()
    const settings = await (await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })).json()
    required = settings.mailer_autoconfirm !== true
  }
  return required
}

/** Signs up on /login (already open, "Sign up" tab chosen) and ends on Today, confirming the email first if needed. */
export async function signUpAndConfirm(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Create account" }).click()
  if (await confirmEmailRequired()) {
    await expect(page.getByText("Check your inbox")).toBeVisible({ timeout: 15_000 })
    await openEmailLink(page, await newestLink(email))
  }
  await expect(page).toHaveURL(/\/dashboard(\?.*)?$/, { timeout: 15_000 })
}

/** Deletes the signed-in account from Settings (cleanup). */
export async function deleteAccount(page: Page) {
  await page.goto("/en/settings")
  const username = await page.getByLabel("Username").inputValue()
  await page.getByRole("button", { name: "Delete account…" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Username").fill(username)
  await dialog.getByRole("button", { name: "Delete forever" }).click()
  await expect(page).toHaveURL(/\/en$|\/$/, { timeout: 15_000 })
}
