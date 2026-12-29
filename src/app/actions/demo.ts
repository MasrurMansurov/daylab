"use server"

import { refresh } from "next/cache"
import { cookies, headers } from "next/headers"
import { z } from "zod"

import { joinPage } from "@/lib/auth-links"

import { getActionLocale, getActionT, localeRedirect } from "@/i18n/server"
import { guestSignIn } from "@/i18n/account"
import { getCurrentUser } from "@/lib/data"
import { DEFAULT_TIMEZONE, isValidTimezone, logicalToday, parseDayStart, TIMEZONE_COOKIE } from "@/lib/dates"
import { authErrorKey } from "@/lib/auth-errors"
import { normalizeDemoSource, type DemoSource } from "@/lib/demo-source"
import { pwnedCount } from "@/lib/pwned"
import { createClient } from "@/lib/supabase/server"
import { authSchema, type ActionResult } from "@/lib/validation"

export type { DemoSource } from "@/lib/demo-source"

/**
 * "Try without signing up" (growth plan 1.3): an anonymous Supabase user with
 * ~60 days of sample habits, so the app shows what it looks like in use.
 */
export async function startDemo(source?: DemoSource): Promise<ActionResult> {
  const [{ t }, locale] = await Promise.all([getActionT(), getActionLocale()])
  if (await getCurrentUser()) return localeRedirect("/dashboard")

  const supabase = await createClient()
  // the guest's language, for the emails once they save their progress ({{ .Data.daylab_locale }})
  const { error } = await supabase.auth.signInAnonymously(guestSignIn(locale))
  if (error) return { ok: false, error: error.status === 429 ? t.demo.rateLimited : t.demo.unavailable }

  const tz = (await cookies()).get(TIMEZONE_COOKIE)?.value
  const today = logicalToday(isValidTimezone(tz) ? tz : DEFAULT_TIMEZONE, parseDayStart(undefined))
  // without samples the demo is still a working (empty) app — don't block on it
  const { error: seedError } = await supabase.rpc("seed_demo", { p_today: today, p_locale: locale })
  if (seedError) console.error("seed_demo failed", seedError.message)
  await supabase.from("events").insert({ name: "demo_started", props: { from: normalizeDemoSource(source) } })
  return localeRedirect("/dashboard")
}

const convertSchema = authSchema.extend({
  keepSamples: z.boolean(),
  /** the page saving started on, to come back to after the email link (savedUrl decides what's allowed) */
  back: z.string().max(100).optional(),
})

/**
 * Where the confirmation link lands: back in the app, which says the progress is saved — or back
 * where saving started, when that was a page of ours (an experiment's or the open challenge's
 * page: join right after).
 */
async function savedUrl(back?: string) {
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? ""
  // only an experiment's or a challenge's page of ours; anything else: Today, as before
  const next = joinPage(back) ?? `/${await getActionLocale()}/dashboard?account=saved`
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`
}

/**
 * Turn the guest into an account: everything done in the demo stays; sample habits optionally go.
 *
 * It's the same user throughout, so nothing moves. With "Confirm email" off the email and
 * password apply at once. With it on, Supabase keeps the address as `new_email` and sends a
 * link; the password is set now (checked locally with GoTrue v2.199; production runs v2.200.0 since December 2026, unchanged here),
 * and until the link is opened the user is still a guest: the demo keeps working and the data
 * waits (the nightly cleanup removes guests only after 7 days without activity). The link signs the person in
 * through /auth/callback and lands on Today with "your progress is saved".
 */
export async function convertGuest(input: z.infer<typeof convertSchema>): Promise<ActionResult & { pending?: boolean }> {
  const { t } = await getActionT()
  const parsed = convertSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: t.auth.invalidCredentials }
  const user = await getCurrentUser()
  if (!user?.isGuest) return { ok: false, error: t.validation.notSignedIn }
  if (((await pwnedCount(parsed.data.password)) ?? 0) > 0) return { ok: false, error: t.auth.pwnedPassword }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.updateUser(
    { email: parsed.data.email, password: parsed.data.password },
    { emailRedirectTo: await savedUrl(parsed.data.back) }
  )
  if (error) {
    const key = authErrorKey(error.code, error.status)
    if (key === "unknown") console.error("convertGuest", error.code, error.status, error.message)
    return { ok: false, error: key === "userExists" ? t.demo.emailTaken : t.auth.errors[key] }
  }

  if (!parsed.data.keepSamples) {
    const { data: profile } = await supabase.from("profiles").select("created_at").eq("id", user.id).single()
    await supabase.from("habits").delete().eq("user_id", user.id).eq("is_sample", true)
    // sample moods are the days before the guest existed
    if (profile) await supabase.from("daily_moods").delete().eq("user_id", user.id).lt("day", profile.created_at.slice(0, 10))
  }
  await supabase.from("events").insert({ name: "demo_converted", props: { kept: parsed.data.keepSamples } })

  // the email needs confirming first (when "Confirm email" is on in Supabase)
  if (data.user?.new_email && !data.user.email) return { ok: true, message: t.demo.confirmEmail(parsed.data.email), pending: true }
  await supabase.auth.refreshSession() // a fresh token without is_anonymous
  refresh()
  return { ok: true, message: t.demo.saved }
}

/** The guest's confirmation email, again (only the newest link works afterwards). */
export async function resendGuestConfirmation(email: string, back?: string): Promise<ActionResult> {
  const { t } = await getActionT()
  const user = await getCurrentUser()
  if (!user?.isGuest) return { ok: false, error: t.validation.notSignedIn }
  const parsed = authSchema.shape.email.safeParse(email)
  if (!parsed.success) return { ok: false, error: t.auth.invalidCredentials }
  const supabase = await createClient()
  // asking for the address change again sends a fresh link (Supabase's resend({ type:
  // "email_change" }) answers "ok" for a guest but sends nothing: the address isn't theirs yet)
  const { error } = await supabase.auth.updateUser({ email: parsed.data }, { emailRedirectTo: await savedUrl(typeof back === "string" ? back : undefined) })
  if (error) return { ok: false, error: t.auth.errors[authErrorKey(error.code, error.status)] }
  return { ok: true, message: t.auth.resent }
}
