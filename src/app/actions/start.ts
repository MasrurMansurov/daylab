"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { getActionT, localeRedirect } from "@/i18n/server"
import { guestSignIn } from "@/i18n/account"
import { dbFailure } from "@/lib/action-error"
import { getCurrentUser } from "@/lib/data"
import { HABIT_COLOR_NAMES } from "@/lib/habit-colors"
import { isStarterKey } from "@/lib/starter-habits"
import { createClient } from "@/lib/supabase/server"
import type { ActionResult } from "@/lib/validation"

const startSchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(60, "nameMax"),
  cue: z.string().trim().max(80, "cueMax").optional().or(z.literal("")),
  color: z.enum(HABIT_COLOR_NAMES),
  /** which starter it was, or null for the person's own */
  starter: z.string().nullable(),
  /** ms between opening the first screen and choosing (time to first check-in, lib/onboarding-metrics.sql) */
  msOnScreen: z.number().int().nonnegative(),
})

/**
 * The first habit, from /start or an empty Today: someone with no account becomes a guest
 * here — on a tap, never on a page load, so search engines and link previews make no accounts.
 * Unlike the demo (startDemo) there are no sample habits: the habit is the person's own.
 */
export async function startWithHabit(input: z.infer<typeof startSchema>): Promise<ActionResult> {
  const { locale, t } = await getActionT()
  const parsed = startSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: t.common.somethingWrong }

  const supabase = await createClient()
  let guest = false
  if (!(await getCurrentUser())) {
    // the guest's language, for the emails once they save their progress ({{ .Data.daylab_locale }})
    const { error } = await supabase.auth.signInAnonymously(guestSignIn(locale))
    if (error) return { ok: false, error: error.status === 429 ? t.demo.rateLimited : t.demo.unavailable }
    guest = true
  }

  const { count } = await supabase.from("habits").select("id", { count: "exact", head: true }).is("archived_at", null)
  const { error } = await supabase.from("habits").insert({
    name: parsed.data.name,
    cue: parsed.data.cue || null,
    color: parsed.data.color,
    target_per_week: 7,
    position: count ?? 0,
  })
  if (error) return { ok: false, error: dbFailure(t, error) }

  const { msOnScreen, starter, cue } = parsed.data
  await supabase.from("events").insert({
    name: "onboarding_started",
    props: { starter: isStarterKey(starter) ? starter : "own", cue: Boolean(cue), guest, ms: Math.min(msOnScreen, 3_600_000) },
  })
  if (!guest) refresh()
  return localeRedirect("/dashboard")
}
