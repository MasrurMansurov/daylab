"use server"

import { cookies } from "next/headers"

import { isLocale, LOCALE_COOKIE } from "@/i18n"

import { syncLocale } from "./reminders"

/**
 * Remember the chosen UI language: the cookie redirects unprefixed URLs like "/", and a signed-in
 * person's notifications switch to it too.
 */
export async function rememberLocale(locale: string) {
  if (!isLocale(locale)) return
  ;(await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" })
  await syncLocale(locale)
}
