"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"

import { authErrorKey, linkErrorKey } from "@/lib/auth-errors"
import { isEmailLinkType, joinPage, localeOf, nextAfterEmailLink } from "@/lib/auth-links"
import { pwnedCount } from "@/lib/pwned"
import { createClient } from "@/lib/supabase/server"
import { getActionLocale, getActionT, localeRedirect } from "@/i18n/server"
import { accountLocale } from "@/i18n/account"
import { authSchema, type ActionResult, type AuthInput } from "@/lib/validation"

/*
 * Email and password sign-in. Works the same with Supabase's "Confirm email" on or off:
 * with it off, sign-up returns a session right away and the confirmation paths never run.
 * Every email link comes back through /auth/callback (keep its URL in Supabase's
 * Redirect URLs, or Supabase falls back to the Site URL).
 */

const emailSchema = z.object({ email: authSchema.shape.email })

/** Where a link in an email should land: /auth/callback, then `next` (a path in the current language). */
async function callbackUrl(next: string) {
  return callbackTo(`/${await getActionLocale()}${next}`)
}
async function callbackTo(path: string) {
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? ""
  return `${origin}/auth/callback?next=${encodeURIComponent(path)}`
}

/**
 * The confirmation link of a sign-up: back to the experiment's or challenge's page the person
 * came from to join (`back`, checked by joinPage), otherwise Today, which says the email is confirmed.
 */
const confirmedUrl = (back?: string) => {
  const page = joinPage(back)
  return page ? callbackTo(page) : callbackUrl("/dashboard?account=confirmed")
}

async function failure(error: { code?: string; status?: number; message: string }): Promise<ActionResult> {
  const { t } = await getActionT()
  const key = authErrorKey(error.code, error.status)
  if (key === "unknown") console.error("auth error", error.code, error.status, error.message)
  return { ok: false, error: t.auth.errors[key], reason: error.code }
}

/** `back`: the experiment's or challenge's page the person came from to join (see joinPage). */
export async function signIn(input: AuthInput, back?: string): Promise<ActionResult> {
  const parsed = authSchema.safeParse(input)
  const { t } = await getActionT()
  if (!parsed.success) return { ok: false, error: t.auth.invalidCredentials }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  // "email_not_confirmed": the form offers to send the confirmation email again
  if (error) return failure(error)

  const page = joinPage(back)
  return page ? redirect(page) : localeRedirect("/dashboard")
}

export async function signUp(input: AuthInput, back?: string): Promise<ActionResult> {
  const parsed = authSchema.safeParse(input)
  const { locale, t } = await getActionT()
  if (!parsed.success) return { ok: false, error: t.auth.invalidCredentials }
  // leaked passwords are rejected (if the check service is down, sign-up still works)
  if (((await pwnedCount(parsed.data.password)) ?? 0) > 0) return { ok: false, error: t.auth.pwnedPassword }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    // the account's language goes with it: the email templates read it ({{ .Data.daylab_locale }})
    options: { emailRedirectTo: await confirmedUrl(back), ...accountLocale(locale) },
  })
  if (error) return failure(error)

  // "Confirm email" off in Supabase → we already have a session
  if (data.session) {
    const page = joinPage(back)
    return page ? redirect(page) : localeRedirect("/dashboard")
  }

  return { ok: true, message: t.auth.confirmEmail }
}

/** Sends the confirmation email again (sign-up). Only the newest link works afterwards. */
export async function resendConfirmation(email: string, back?: string): Promise<ActionResult> {
  const { t } = await getActionT()
  const parsed = emailSchema.safeParse({ email })
  if (!parsed.success) return { ok: false, error: t.auth.invalidCredentials }
  const supabase = await createClient()
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: await confirmedUrl(back) },
  })
  if (error) return failure(error)
  return { ok: true, message: t.auth.resent }
}

/**
 * "Forgot password?": a link to /reset. The answer is the same whether or not the
 * address has an account, so the form can't be used to find out who uses Daylab.
 */
export async function requestPasswordReset(email: string): Promise<ActionResult> {
  const { t } = await getActionT()
  const parsed = emailSchema.safeParse({ email })
  if (!parsed.success) return { ok: false, error: t.auth.invalidCredentials }
  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: await callbackUrl("/reset") })
  // only a rate limit is worth telling; anything else would reveal whether the account exists
  if (error && authErrorKey(error.code, error.status).startsWith("tooMany")) return failure(error)
  if (error) console.error("password reset", error.code, error.status, error.message)
  return { ok: true, message: t.auth.resetSent(parsed.data.email) }
}

/** The /reset page: the reset link signed the person in; now they choose a new password. */
export async function setNewPassword(password: string): Promise<ActionResult> {
  const { t } = await getActionT()
  const parsed = authSchema.shape.password.safeParse(password)
  if (!parsed.success) return { ok: false, error: t.auth.errors.weakPassword }
  if (((await pwnedCount(parsed.data)) ?? 0) > 0) return { ok: false, error: t.auth.pwnedPassword }

  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user?.email) return { ok: false, error: t.auth.resetExpiredTitle, reason: "no_session" }
  const { error } = await supabase.auth.updateUser({ password: parsed.data })
  if (error) return failure(error)
  // A reset is often "someone else may have my password": every other session ends. Supabase
  // already does this on a password change (checked with GoTrue v2.199: another device's refresh
  // gets 400); saying it here keeps it true whatever Supabase's defaults become. An access token
  // already handed out still verifies until it expires (ES256, checked locally by the app).
  const { error: othersError } = await supabase.auth.signOut({ scope: "others" })
  if (othersError) console.error("sign out other sessions", othersError.code, othersError.message)
  return { ok: true, message: t.auth.passwordSaved }
}

/**
 * "Continue" on /confirm: only now is the email link's one-time token used. Opening the link
 * itself spends nothing, so mail scanners that open every link (Outlook Safe Links and the
 * like) can't use it up before the person does.
 */
export async function confirmEmailLink(form: FormData) {
  const tokenHash = String(form.get("token_hash") ?? "")
  const type = String(form.get("type") ?? "")
  const next = nextAfterEmailLink(new URLSearchParams({ type, next: String(form.get("next") ?? "") }), "http://localhost")
  const locale = localeOf(next) ?? (await getActionLocale())
  const login = (reason: string) => redirect(`/${locale}/login?error=${reason}`)
  if (!tokenHash || !isEmailLinkType(type)) return login("default")

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
  if (error) return login(linkErrorKey(error.code))
  redirect(next)
}

export async function signOut() {
  const supabase = await createClient()
  // "local": sign out of this browser only. The default ("global") would also end
  // the user's sessions on every other device.
  await supabase.auth.signOut({ scope: "local" })
  return localeRedirect("/")
}
