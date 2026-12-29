"use server"

import { cookies } from "next/headers"

import { ES_ENABLED, isLocale, LOCALE_COOKIE } from "@/i18n"
import { accountLocale, storedAccountLocale } from "@/i18n/account"
import { createClient } from "@/lib/supabase/server"

import { syncLocale } from "./reminders"

/**
 * Remember the chosen UI language: the cookie redirects unprefixed URLs like "/", and a signed-in
 * person's notifications switch to it too.
 */
export async function rememberLocale(locale: string) {
  if (!isLocale(locale)) return
  ;(await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" })
  await syncLocale(locale)
  await saveAccountLocale(locale)
}

/**
 * The account's language for the emails ({{ .Data.daylab_locale }}), on an explicit choice only
 * and only when it changes: updateUser hands out a new session, which on every app open would
 * re-render pages under people (and spoil a session being carried to the new address). With
 * Spanish off nothing is written.
 */
async function saveAccountLocale(locale: Parameters<typeof accountLocale>[0]) {
  if (!ES_ENABLED) return
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user || storedAccountLocale(data.user.user_metadata) === locale) return
  await supabase.auth.updateUser(accountLocale(locale))
}
