"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { syncLocale, syncTimezone } from "@/app/actions/reminders"
import { browserTimezone } from "@/components/day-rollover"
import { useI18n } from "@/i18n/client"
import { TIMEZONE_COOKIE } from "@/lib/dates"

const SYNCED_KEY = "daylab:tz-synced"
const LOCALE_SYNCED_KEY = "daylab:locale-synced"

/** Once per app session (and whenever the value changes): run `sync`, remember it on success. */
function syncOnce(key: string, value: string, sync: (v: string) => Promise<{ ok: boolean }>) {
  let synced: string | null = null
  try {
    synced = sessionStorage.getItem(key)
  } catch {}
  if (synced === value) return
  sync(value)
    .then((res) => {
      if (!res.ok) return
      try {
        sessionStorage.setItem(key, value)
      } catch {}
    })
    .catch(() => {})
}

/**
 * Keeps one timezone for every surface:
 * - a cookie, so the server computes the user's local "today" for pages and actions;
 * - reminder_settings.timezone, so reminders and pact nudges use the same day
 *   (after travel the stored zone moves forward; history is not recalculated).
 * Refreshes once if the cookie changed. And the language: notifications speak the one the app is
 * opened in (reminder_settings.locale).
 */
export function TimezoneSync() {
  const router = useRouter()
  const { locale } = useI18n()

  useEffect(() => {
    const tz = browserTimezone()
    const current = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${TIMEZONE_COOKIE}=`))
      ?.split("=")[1]
    if (tz && decodeURIComponent(current ?? "") !== tz) {
      document.cookie = `${TIMEZONE_COOKIE}=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`
      router.refresh()
    }

    // once per app session (and whenever the zone or the language changes)
    if (tz) syncOnce(SYNCED_KEY, tz, syncTimezone)
    // only with a session (visitors have no reminders: no request for them on every page)
    if (/(?:^|;\s*)sb-[^=;]+-auth-token(?:\.0)?=/.test(document.cookie)) syncOnce(LOCALE_SYNCED_KEY, locale, syncLocale)
  }, [router, locale])

  return null
}
