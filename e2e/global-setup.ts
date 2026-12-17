import { createClient } from "@supabase/supabase-js"

import { e2eSupabase } from "./local-db"

/**
 * Before every run: put the shared "tester" account back to a clean state.
 *
 * Tests create habits, follows, pauses, pacts and cheers as the tester and clean
 * up after themselves — but a test that fails half-way can't, and then every
 * later test that expects a fresh account fails too (a cascade). Signing in as
 * the tester and deleting its own rows (the normal RLS rules, no service key)
 * makes each run start from the same place.
 *
 * The demo account keeps its sample data. It only gets one check-in for today
 * (on a habit no test toggles), so "a friend who checks in every day" is true
 * on any date — the friends feed only shows recent days, and a run on the 1st
 * of a month must not depend on someone having run the tests the day before.
 */
const TESTER = { email: "tester@streakly.dev", password: "streakly-tester" }
const DEMO = { email: "demo@streakly.dev", password: "streakly-demo" }
/** a daily, public demo habit that no test checks in or out */
const DEMO_DAILY = "Learn TypeScript"
/** the tests run in this time zone (playwright.config.ts) */
const TIME_ZONE = "Asia/Dushanbe"

export default async function globalSetup() {
  // first, before any query: stops unless the database is the local one (e2e/local-db.ts)
  const { url, key } = e2eSupabase()
  const supabase = createClient(url, key, { auth: { persistSession: false } })
  const { data, error } = await supabase.auth.signInWithPassword(TESTER)
  if (error || !data.user) throw new Error(`[e2e setup] tester sign-in failed: ${error?.message}`)
  const me = data.user.id

  // order matters only for readability: every delete is scoped to the tester's own rows
  const steps: [string, PromiseLike<{ error: { message: string } | null; count?: number | null }>][] = [
    ["cheers", supabase.from("cheers").delete({ count: "exact" }).eq("from_id", me)],
    ["pacts", supabase.from("pacts").delete({ count: "exact" }).or(`inviter_id.eq.${me},invitee_id.eq.${me}`)],
    ["challenges", supabase.from("challenges").delete({ count: "exact" }).eq("owner_id", me)],
    ["challenge memberships", supabase.from("challenge_members").delete({ count: "exact" }).eq("user_id", me)],
    ["invites", supabase.from("invites").delete({ count: "exact" }).eq("inviter_id", me)],
    ["follows", supabase.from("follows").delete({ count: "exact" }).eq("follower_id", me)],
    ["pauses", supabase.from("pauses").delete({ count: "exact" }).eq("user_id", me)],
    ["moods", supabase.from("daily_moods").delete({ count: "exact" }).eq("user_id", me)],
    ["experiments", supabase.from("experiments").delete({ count: "exact" }).eq("user_id", me)],
    // last: removes check-ins, notes, steps, repairs and reminders with them
    ["habits", supabase.from("habits").delete({ count: "exact" }).eq("user_id", me)],
  ]
  const removed: string[] = []
  for (const [what, query] of steps) {
    const { error: e, count } = await query
    if (e) throw new Error(`[e2e setup] could not reset the tester's ${what}: ${e.message}`)
    if (count) removed.push(`${count} ${what}`)
  }
  await supabase.auth.signOut()
  console.log(removed.length ? `[e2e setup] tester reset: removed ${removed.join(", ")}` : "[e2e setup] tester was clean")

  await demoCheckedInToday(url, key)
}

async function demoCheckedInToday(url: string, key: string) {
  const supabase = createClient(url, key, { auth: { persistSession: false } })
  const { data, error } = await supabase.auth.signInWithPassword(DEMO)
  if (error || !data.user) throw new Error(`[e2e setup] demo sign-in failed: ${error?.message}`)
  const { data: habit } = await supabase.from("habits").select("id").eq("user_id", data.user.id).eq("name", DEMO_DAILY).maybeSingle()
  if (!habit) throw new Error(`[e2e setup] the demo account has no "${DEMO_DAILY}" habit`)
  // en-CA formats as YYYY-MM-DD
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date())
  const { error: e } = await supabase
    .from("habit_logs")
    .upsert({ habit_id: habit.id, log_date: today }, { onConflict: "habit_id,log_date", ignoreDuplicates: true })
  if (e) throw new Error(`[e2e setup] could not check the demo in today: ${e.message}`)
  await supabase.auth.signOut()
}
