import { createClient, type SupabaseClient } from "@supabase/supabase-js"

import { e2eSupabase } from "./local-db"

/**
 * Before every run, on the LOCAL test database only (e2e/local-db.ts checks that first), which
 * `npm run e2e` has just rebuilt from the migrations: makes the two accounts the tests sign in with.
 *
 * - tester@streakly.dev: "E2E Tester", private profile, no habits. Tests create what they need.
 * - demo@streakly.dev: "Demo User" (/u/demo), public, the same profile and four habits as the
 *   production demo, with history from the day each habit was "created" up to yesterday. The
 *   history comes from public.demo_check_in (the function that keeps the production demo alive):
 *   deterministic, so every run starts from the same streaks. Habit ages are counted back from
 *   today, so the streaks have the same shape on any date.
 *
 * The demo also gets one check-in for today, on a habit no test toggles, so "a friend who checks
 * in every day" holds on any date (the friends feed shows recent days only).
 */
const TESTER = { email: "tester@streakly.dev", password: "streakly-tester" }
const DEMO = { email: "demo@streakly.dev", password: "streakly-demo" }
/** a daily, public demo habit that no test checks in or out */
const DEMO_DAILY = "Learn TypeScript"
/** the tests run in this time zone (playwright.config.ts) */
const TIME_ZONE = "Asia/Dushanbe"

/** The production demo's habits; `age` = days between "created" and today (as on 2026-12-17). */
const DEMO_HABITS = [
  { name: "Read 10 pages", description: "Before bed, any book", color: "emerald", target_per_week: 7, position: 0, age: 134 },
  { name: "Morning run", description: "20 minutes, easy pace", color: "sky", target_per_week: 3, position: 1, age: 114 },
  { name: "No sugar", description: null, color: "rose", target_per_week: 7, position: 2, age: 84 },
  { name: "Learn TypeScript", description: "30 min of practice", color: "violet", target_per_week: 7, position: 3, age: 69 },
] as const

const isoDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(d) // YYYY-MM-DD
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000)

/** The data of a successful Supabase call (its no-error branch); throws with `what` on an error. */
function must<R extends { data: unknown; error: { message: string } | null }>(what: string, res: R): NonNullable<Extract<R, { error: null }>["data"]> {
  if (res.error) throw new Error(`[e2e setup] ${what}: ${res.error.message}`)
  return res.data as NonNullable<Extract<R, { error: null }>["data"]>
}

/**
 * `npm run e2e` rebuilds the local database before each run (scripts/e2e-local.mjs), so it
 * starts empty. Running Playwright directly skips that: then stop rather than work on leftovers
 * (deleting users through the Auth API fails anyway once they have check-ins: the
 * habit_logs_sync_steps trigger runs with the auth service's rights).
 */
async function expectEmpty(admin: SupabaseClient) {
  const { users } = must("list users", await admin.auth.admin.listUsers({ perPage: 1 }))
  if (users.length > 0) throw new Error("[e2e setup] the local database has users from an earlier run: start the tests with `npm run e2e` (it rebuilds the database first)")
}

async function createUser(admin: SupabaseClient, account: { email: string; password: string }, metadata: Record<string, unknown>) {
  const { user } = must(`create ${account.email}`, await admin.auth.admin.createUser({ ...account, email_confirm: true, user_metadata: metadata }))
  return user.id
}

export default async function globalSetup() {
  // first, before any query: stops unless the database is the local one
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  const admin = createClient(url, secretKey!, { auth: { persistSession: false, autoRefreshToken: false } })

  await expectEmpty(admin)

  // the tester: a private profile, nothing else
  const tester = await createUser(admin, TESTER, { full_name: "E2E Tester", day_start: { h: 0 } })
  must("tester profile", await admin.from("profiles").update({ display_name: "E2E Tester", is_public: false }).eq("id", tester))

  // the demo: the production demo's public profile and habits
  const demo = await createUser(admin, DEMO, { full_name: "Demo User" })
  const habits = must(
    "demo habits",
    await admin
      .from("habits")
      .insert(DEMO_HABITS.map(({ age, ...h }) => ({ ...h, user_id: demo, icon: "check", created_at: daysAgo(age).toISOString() })))
      .select("id, name")
  )
  const daily = habits.find((h) => h.name === DEMO_DAILY)!
  must(
    "demo profile",
    await admin
      .from("profiles")
      .update({
        username: "demo",
        display_name: "Demo User",
        is_public: true,
        bio: "Building one tiny habit at a time.",
        links: ["https://github.com/streakly-demo"],
        accent: "violet",
        banner: "berry",
        status: "Готовлюсь к полумарафону",
        pronouns: "он/его",
        showcase: ["streak_7", "first_checkin"],
        avatar_frame: "glow",
        featured_habit_id: daily.id,
      })
      .eq("id", demo)
  )
  must("demo reward", await admin.from("profile_rewards").insert({ user_id: demo, item: "banner:plum", given_on: isoDay(daysAgo(15)) }))

  // history: one demo_check_in per day, oldest first (it looks at the day before)
  const oldest = Math.max(...DEMO_HABITS.map((h) => h.age))
  for (let n = oldest; n >= 1; n--) must(`demo history ${isoDay(daysAgo(n))}`, await admin.rpc("demo_check_in", { p_day: isoDay(daysAgo(n)) }))

  // today: one check-in on the habit no test toggles
  must("demo check-in today", await admin.from("habit_logs").insert({ habit_id: daily.id, user_id: demo, log_date: isoDay(new Date()) }))

  const { count } = await admin.from("habit_logs").select("*", { count: "exact", head: true }).eq("user_id", demo)
  console.log(`[e2e setup] local database: tester and demo created (demo: ${habits.length} habits, ${count} check-ins)`)
}
