// Daylab reminders: sends a Web Push notification to users who still have
// habits due today, at their chosen local time — plus a separate push for each
// habit that has its own reminder time.
//
// Called by:
//   - pg_cron every minute      → { action: "send" }            auth: x-cron-token (Vault secret)
//   - the app ("Send test")     → { action: "test" }            auth: the user's JWT
//   - the app (pact check-in)   → { action: "pact", habitId }   auth: the user's JWT
//   - the app (high five/nudge) → { action: "cheer", cheerId }  auth: the user's JWT
//   - pg_cron daily             → { action: "cleanup" }         auth: x-cron-token
//   - setup / diagnostics       → { action: "setup" | "selftest" | "send", dryRun? }  auth: x-cron-token
//
// The daily push also carries:
//   - Lab: during an experiment's season, every evening — even with
//     nothing due — tonight's condition and, if this morning isn't rated yet,
//     a nudge to rate it (that rating is the result of last night).
//   - Fresh start: on the 1st of a month (and 1 January), a habit that went
//     quiet is offered back, in the present tense ("a new month starts today").
//
// Secrets live in Supabase Vault and are read over the built-in DB connection,
// so nothing sensitive has to be configured by hand.
import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import postgres from "npm:postgres@3.4.5"
import webpush from "npm:web-push@3.6.7"

import { BRAND_NAME, LAB_TONIGHT_B, tonight } from "./lab.ts"
import { PUSH_ES } from "./text-es.ts"

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3 })
// the VAPID contact (any https URL or mailto:); not tied to the site's domain
const VAPID_SUBJECT = "https://github.com/MasrurMansurov/daylab"

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })

async function vaultSecret(name: string): Promise<string | null> {
  const [row] = await sql`select decrypted_secret from vault.decrypted_secrets where name = ${name}`
  return row?.decrypted_secret ?? null
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function isCron(req: Request) {
  const token = req.headers.get("x-cron-token")
  const expected = await vaultSecret("reminders_cron_token")
  return Boolean(token && expected && safeEqual(token, expected))
}

/** Verifies the caller's Supabase JWT and returns the user id. */
async function userIdFromJwt(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization")
  if (!auth?.startsWith("Bearer ")) return null
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
    headers: { authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY")! },
  })
  if (!res.ok) return null
  const user = await res.json()
  return typeof user?.id === "string" ? user.id : null
}

/** VAPID keys are generated once and stored in Vault. */
async function vapidKeys(create = false) {
  const [publicKey, privateKey] = await Promise.all([vaultSecret("vapid_public_key"), vaultSecret("vapid_private_key")])
  if (publicKey && privateKey) return { publicKey, privateKey }
  if (!create) return null
  const keys = webpush.generateVAPIDKeys()
  await sql`select vault.create_secret(${keys.publicKey}, 'vapid_public_key')`
  await sql`select vault.create_secret(${keys.privateKey}, 'vapid_private_key')`
  return keys
}

type Sub = { id: string; endpoint: string; p256dh: string; auth: string }
type Payload = {
  title: string
  body: string
  url: string
  tag: string
  /** one-tap check-in button (where the browser supports notification actions) */
  actions?: { action: "checkin"; title: string }[]
  habitId?: string
  doneText?: string
  /** habits still due today → app-icon badge */
  due?: number
}

/** Sends to every subscription; removes ones the push service says are gone. */
async function push(subs: Sub[], payload: Payload) {
  const keys = await vapidKeys()
  if (!keys) throw new Error("VAPID keys missing — run setup")
  let sent = 0
  let removed = 0
  const errors: string[] = []
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
        vapidDetails: { subject: VAPID_SUBJECT, publicKey: keys.publicKey, privateKey: keys.privateKey },
        TTL: 60 * 60,
        urgency: "normal",
      })
      sent++
      await sql`update public.push_subscriptions set last_success_at = now() where id = ${s.id}`
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode
      if (status === 404 || status === 410) {
        await sql`delete from public.push_subscriptions where id = ${s.id}`
        removed++
      } else {
        errors.push(`${status ?? "?"}: ${(e as Error).message}`.slice(0, 200))
      }
    }
  }
  return { sent, removed, errors }
}

/**
 * Habits still due today for a user (not done today, weekly target not reached),
 * with the daily streak that ends yesterday.
 */
async function dueHabits(userId: string, localDate: string, scope: { only?: string; skipTimed?: boolean } = {}) {
  return await sql<{ id: string; name: string; streak: number; cue: string | null; comeback: boolean; quiet: number }[]>`
    select h.id, h.name, h.cue,
      -- days since the last check-in (or since the habit was made), for the fresh-start line;
      -- 0 for habits younger than a week — too new to call quiet
      case
        when h.created_at::date > ${localDate}::date - 7 then 0
        else ${localDate}::date - coalesce((select max(l.log_date) from public.habit_logs l where l.habit_id = h.id), h.created_at::date)
      end as quiet,
      -- the same streak the app shows (freezes, vacation, repaired days)
      case when h.target_per_week >= 7 then public.habit_current_streak(h.id, ${localDate}::date) else 0 end as streak,
      -- yesterday was missed (not vacation / repaired) after earlier check-ins:
      -- today's check-in would be a comeback (same rule as src/lib/comeback.ts)
      (h.target_per_week >= 7
        and not exists (select 1 from public.habit_logs l where l.habit_id = h.id and l.log_date = ${localDate}::date - 1)
        and not exists (select 1 from public.habit_repairs r where r.habit_id = h.id and r.day = ${localDate}::date - 1)
        and not exists (select 1 from public.pauses p where p.user_id = h.user_id and ${localDate}::date - 1 between p.start_date and p.end_date)
        and exists (select 1 from public.habit_logs l where l.habit_id = h.id and l.log_date < ${localDate}::date - 1)
      ) as comeback
    from public.habits h
    where h.user_id = ${userId}
      and h.archived_at is null
      and h.graduated_at is null  -- graduated habits run on autopilot: no reminders
      ${scope.only ? sql`and h.id = ${scope.only}` : sql``}
      -- habits with their own time get their own push, not the daily one
      ${scope.skipTimed ? sql`and not exists (select 1 from public.habit_reminders r where r.habit_id = h.id)` : sql``}
      and not exists (select 1 from public.habit_logs l where l.habit_id = h.id and l.log_date = ${localDate}::date)
      and (
        h.target_per_week >= 7
        or (select count(*) from public.habit_logs l
            where l.habit_id = h.id
              and l.log_date between ${localDate}::date - (extract(isodow from ${localDate}::date)::int - 1)
                                 and ${localDate}::date) < h.target_per_week
      )
    order by h.position, h.created_at`
}

type Locale = "en" | "ru" | "es"

const ruPlural = (n: number, one: string, few: string, many: string) => {
  const rule = new Intl.PluralRules("ru-RU").select(n)
  return rule === "one" ? one : rule === "few" ? few : many
}

/** Notification texts (kept in sync with src/i18n/dictionaries → push). */
const TEXT = {
  en: {
    title: "Keep your streak alive",
    one: (name: string) => `“${name}” is still waiting for you today.`,
    many: (n: number, names: string) => `${n} habits left today: ${names}`,
    testTitle: BRAND_NAME,
    testBody: "Reminders are on. See you tonight.",
    riskTitle: (n: number) => `Your ${n}-day streak is at risk`,
    risk: (name: string, n: number) => `“${name}” — ${n} days in a row. One check-in today keeps it going.`,
    checkIn: (name: string) => `✓ ${name}`,
    done: "Done:",
    cue: (cue: string, name: string) => `${cue} → time for “${name}”.`,
    pactTurnTitle: "Your pact partner checked in",
    pactTurn: (name: string, habit: string) => `${name} is done with “${habit}”. Your turn — keep your shared streak going.`,
    pactBothTitle: "You both did it today",
    pactBoth: (name: string) => `${name} checked in too — your shared streak grows.`,
    highFiveTitle: (name: string) => `${name} gave you a high five`,
    highFive: "For your check-ins.",
    nudgeTitle: (name: string) => `${name} is cheering you on`,
    nudge: "No check-in yet today. One small step counts.",
    comebackTitle: "A good day to come back",
    comeback: (name: string) => `Yesterday was a miss — check in “${name}” today and it counts as a comeback.`,
    freshTitle: { year: "A new year starts today", month: "A new month starts today" },
    fresh: (name: string) => `A good day to bring back “${name}”. A small version is enough today.`,
    labTitle: (n: number, total: number) => `Night ${n} of ${total}`,
    labB: "Tonight your phone sleeps outside the bedroom.",
    labA: "Tonight is an ordinary night: as usual.",
    labRate: "Rate today's energy too: it's the result of last night.",
    labRateMood: "Rate today's mood too: it's the result of last night.",
    labAlso: (n: number) => `${n} ${n === 1 ? "habit" : "habits"} left today.`,
    labLastTitle: "The last morning of the experiment",
    labLast: "Rate today's energy: it's the result of the last night. Then your result opens.",
    labLastMood: "Rate today's mood: it's the result of the last night. Then your result opens.",
  },
  ru: {
    title: "Не прерывайте серию",
    one: (name: string) => `«${name}» ещё ждёт вас сегодня.`,
    many: (n: number, names: string) =>
      `На сегодня ${ruPlural(n, "осталась", "осталось", "осталось")} ${n} ${ruPlural(n, "привычка", "привычки", "привычек")}: ${names}`,
    testTitle: BRAND_NAME,
    testBody: "Напоминания включены. До вечера.",
    riskTitle: (n: number) => `Серия ${n} ${ruPlural(n, "день", "дня", "дней")} под угрозой`,
    risk: (name: string, n: number) => `«${name}» — ${n} ${ruPlural(n, "день", "дня", "дней")} подряд. Одна отметка сегодня — и серия продолжится.`,
    checkIn: (name: string) => `✓ ${name}`,
    done: "Отмечено:",
    cue: (cue: string, name: string) => `${cue} → пора: «${name}».`,
    pactTurnTitle: "Партнёр по пакту отметился",
    pactTurn: (name: string, habit: string) => `${name}: «${habit}» — готово. Ваша очередь, чтобы сохранить общую серию.`,
    pactBothTitle: "Сегодня отметились оба",
    pactBoth: (name: string) => `${name} — отметка есть. Общая серия растёт.`,
    highFiveTitle: (name: string) => `${name} даёт вам пять`,
    highFive: "За ваши отметки.",
    nudgeTitle: (name: string) => `${name} болеет за вас`,
    nudge: "Сегодня отметок ещё нет. Хватит и маленького шага.",
    comebackTitle: "Отличный день, чтобы вернуться",
    comeback: (name: string) => `Вчера был пропуск — отметьте «${name}» сегодня, и это засчитается как возвращение.`,
    freshTitle: { year: "Сегодня начался новый год", month: "Сегодня начался новый месяц" },
    fresh: (name: string) => `Хороший день, чтобы вернуть «${name}». Сегодня хватит и маленькой версии.`,
    labTitle: (n: number, total: number) => `Ночь ${n} из ${total}`,
    labB: "Сегодня телефон ночует вне спальни.",
    labA: "Сегодня обычная ночь: всё как всегда.",
    labRate: "И оцените энергию за сегодня — это результат прошлой ночи.",
    labRateMood: "И оцените настроение за сегодня — это результат прошлой ночи.",
    labAlso: (n: number) =>
      `На сегодня ${ruPlural(n, "осталась", "осталось", "осталось")} ${n} ${ruPlural(n, "привычка", "привычки", "привычек")}.`,
    labLastTitle: "Последнее утро опыта",
    labLast: "Оцените энергию за сегодня — это результат последней ночи. После этого откроется ваш результат.",
    labLastMood: "Оцените настроение за сегодня — это результат последней ночи. После этого откроется ваш результат.",
  },
  es: { ...PUSH_ES, testTitle: BRAND_NAME },
} satisfies Record<Locale, unknown>

// Spanish has every key of English, with the same arguments (also src/lib/push-es.test.ts)
TEXT.es satisfies typeof TEXT.en

const asLocale = (value: unknown): Locale => (value === "ru" ? "ru" : value === "es" ? "es" : "en")

const short = (s: string, n = 28) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

/**
 * The daily reminder. If a streak of 3+ days is at stake, lead with it ("at risk");
 * the most important habit gets a one-tap check-in button.
 */
function message(
  habits: { id: string; name: string; streak: number; cue?: string | null; comeback?: boolean; quiet?: number }[],
  locale: Locale,
  opts: { tag?: string; due?: number; localDate?: string } = {}
): Payload {
  const t = TEXT[locale]
  const names = habits.map((h) => h.name)
  const top = [...habits].sort((a, b) => b.streak - a.streak)[0]
  const list = `${names.slice(0, 3).join(", ")}${names.length > 3 ? "…" : ""}`
  const atRisk = top && top.streak >= 3
  // fresh start (Dai, Milkman & Riis 2014): on the 1st of a month, offer back the habit
  // that went quiet most recently (7+ days) — the easiest one to bring back
  const landmark = opts.localDate?.endsWith("-01-01") ? "year" : opts.localDate?.endsWith("-01") ? "month" : null
  const fresh =
    !atRisk && landmark ? [...habits].filter((h) => (h.quiet ?? 0) >= 7).sort((a, b) => (a.quiet ?? 0) - (b.quiet ?? 0))[0] : undefined
  // comeback bonus: no streak at stake, but yesterday was a miss → invite the return
  const back = !atRisk && !fresh ? habits.find((h) => h.comeback) : undefined
  const focus = fresh ?? back ?? top
  return {
    title: atRisk ? t.riskTitle(top.streak) : fresh && landmark ? t.freshTitle[landmark] : back ? t.comebackTitle : t.title,
    // the if-then plan is the strongest cue we have — use it when there is one
    body: atRisk
      ? t.risk(top.name, top.streak)
      : fresh
        ? t.fresh(fresh.name)
        : back
        ? t.comeback(back.name)
        : top?.cue
        ? t.cue(top.cue, top.name)
        : names.length === 1
          ? t.one(names[0])
          : t.many(names.length, list),
    // link and one-tap button go to the habit the message is about
    url: focus ? `/${locale}/dashboard#habit-${focus.id}` : `/${locale}/dashboard`,
    tag: opts.tag ?? "daily-reminder",
    actions: focus ? [{ action: "checkin", title: short(t.checkIn(focus.name)) }] : [],
    habitId: focus?.id,
    doneText: t.done,
    due: opts.due ?? habits.length,
  }
}

type LabNight =
  | { kind: "night"; slug: string; outcome: string; night: number; total: number; condition: "A" | "B"; rateMorning: boolean }
  | { kind: "lastMorning"; outcome: string }

/**
 * The person's experiment tonight, if any: inside the season → the night and its
 * condition (+ whether this morning, the result of last night, is still unrated);
 * the morning after the last night → a reminder to rate it.
 */
async function labTonight(userId: string, localDate: string): Promise<LabNight | null> {
  const rows = await sql<{ slug: string; seed: string; joined_on: string; start: string; end: string; block_days: number; outcome: string; outcome_lag: number }[]>`
    -- the person's own season, stored on their experiment row when they joined
    select e.protocol as slug, e.seed, e.joined_on::text, e.season_start::text as start, e.season_end::text as "end", e.block_days, e.outcome, e.outcome_lag
    from public.experiments e
    where e.user_id = ${userId}
      and ${localDate}::date between greatest(e.season_start, e.joined_on) and e.season_end + e.outcome_lag`
  const e = rows[0]
  if (!e) return null
  const [rating] = await sql<{ value: number | null }[]>`
    select case when ${e.outcome} = 'mood' then mood else energy end as value
    from public.daily_moods where user_id = ${userId} and day = ${localDate}::date`
  const unrated = rating?.value == null
  const p = { slug: e.slug, start: e.start, end: e.end, blockDays: e.block_days }
  const t = tonight(p, e.seed, e.joined_on, localDate)
  if (!t) return localDate > e.end && unrated ? { kind: "lastMorning", outcome: e.outcome } : null
  // last night was part of my season → today's rating is its result
  const yesterday = new Date(Date.parse(`${localDate}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)
  const lastNightMine = e.outcome_lag === 1 && yesterday >= e.start && yesterday >= e.joined_on
  return { kind: "night", slug: e.slug, outcome: e.outcome, night: t.night, total: t.total, condition: t.condition, rateMorning: lastNightMine && unrated }
}

/** The evening push of a Lab participant: the experiment first, the habits after. */
function labMessage(lab: LabNight, habits: Parameters<typeof message>[0], locale: Locale, due: number): Payload {
  const t = TEXT[locale]
  const base = habits.length ? message(habits, locale, { due }) : null
  const also = habits.length ? ` ${t.labAlso(habits.length)}` : ""
  const title = lab.kind === "night" ? t.labTitle(lab.night, lab.total) : t.labLastTitle
  const body =
    lab.kind === "night"
      ? `${lab.condition === "B" ? (LAB_TONIGHT_B[locale][lab.slug] ?? t.labB) : t.labA}${lab.rateMorning ? ` ${lab.outcome === "mood" ? t.labRateMood : t.labRate}` : ""}${also}`
      : `${lab.outcome === "mood" ? t.labLastMood : t.labLast}${also}`
  return {
    title,
    body,
    // Today holds both the experiment line and the energy rating
    url: `/${locale}/dashboard`,
    tag: "daily-reminder",
    actions: base?.actions ?? [],
    habitId: base?.habitId,
    doneText: t.done,
    due,
  }
}

/** Users whose local reminder time passed in the last 2 hours and who weren't reminded today. */
async function runReminders(dryRun: boolean) {
  const candidates = await sql<{ user_id: string; local_date: string; locale: string }[]>`
    select c.user_id, c.locale, c.local_date::text as local_date
    from (
      select rs.user_id, rs.locale, rs.remind_at, rs.last_reminded_on, rs.timezone,
             -- the person's "today" (time zone + day-start hour), see logicalToday()
             public.logical_date(rs.timezone, u.raw_user_meta_data -> 'day_start') as local_date
      from public.reminder_settings rs
      join pg_timezone_names tz on tz.name = rs.timezone
      join auth.users u on u.id = rs.user_id
      where rs.enabled
    ) c
    where exists (select 1 from public.push_subscriptions s where s.user_id = c.user_id)
      -- the reminder time is clock time
      and ((now() at time zone c.timezone)::time - c.remind_at) >= interval '0'
      and ((now() at time zone c.timezone)::time - c.remind_at) < interval '2 hours'
      and (c.last_reminded_on is null or c.last_reminded_on < c.local_date)
      -- paused (vacation, ill, rest): stay quiet
      and not exists (
        select 1 from public.pauses p
        where p.user_id = c.user_id and c.local_date between p.start_date and p.end_date
      )`

  const results = []
  for (const c of candidates) {
    if (dryRun) {
      const due = await dueHabits(c.user_id, c.local_date, { skipTimed: true })
      const lab = await labTonight(c.user_id, c.local_date)
      results.push({ user: c.user_id.slice(0, 8), due: due.length, risk: Math.max(0, ...due.map((h) => h.streak)), lab: lab?.kind ?? null })
      continue
    }
    // claim the day atomically, so overlapping runs never double-send
    const claimed = await sql`
      update public.reminder_settings set last_reminded_on = ${c.local_date}::date
      where user_id = ${c.user_id}
        and (last_reminded_on is null or last_reminded_on < ${c.local_date}::date)
      returning user_id`
    if (claimed.length === 0) continue
    // "still due?" is decided after the claim, right before sending: a check-in
    // made meanwhile means no push at all (a silent push gets revoked on iOS)
    const due = await dueHabits(c.user_id, c.local_date, { skipTimed: true })
    // an experiment speaks every evening of its season, even with nothing due
    const lab = await labTonight(c.user_id, c.local_date)
    if (due.length === 0 && !lab) continue
    const subs = await sql<Sub[]>`select id, endpoint, p256dh, auth from public.push_subscriptions where user_id = ${c.user_id}`
    const allDue = (await dueHabits(c.user_id, c.local_date)).length
    const locale = asLocale(c.locale)
    const payload = lab ? labMessage(lab, due, locale, allDue) : message(due, locale, { due: allDue, localDate: c.local_date })
    results.push({ user: c.user_id.slice(0, 8), due: due.length, lab: lab?.kind ?? null, ...(await push(subs, payload)) })
  }
  return { candidates: candidates.length, results }
}

/**
 * Per-habit reminders ("Workout" at 07:00): one push per habit at its own local
 * time, once a day, only while it's still due. Same master switch, time zone and
 * vacation rules as the daily reminder.
 */
async function runHabitReminders(dryRun: boolean) {
  const candidates = await sql<{ habit_id: string; user_id: string; local_date: string; locale: string }[]>`
    select c.habit_id, c.user_id, c.locale, c.local_date::text as local_date
    from (
      select r.habit_id, r.user_id, r.remind_at, r.last_sent_on, rs.locale, rs.timezone,
             public.logical_date(rs.timezone, u.raw_user_meta_data -> 'day_start') as local_date
      from public.habit_reminders r
      join public.reminder_settings rs on rs.user_id = r.user_id
      join pg_timezone_names tz on tz.name = rs.timezone
      join auth.users u on u.id = r.user_id
      where rs.enabled
    ) c
    where exists (select 1 from public.push_subscriptions s where s.user_id = c.user_id)
      and ((now() at time zone c.timezone)::time - c.remind_at) >= interval '0'
      and ((now() at time zone c.timezone)::time - c.remind_at) < interval '2 hours'
      and (c.last_sent_on is null or c.last_sent_on < c.local_date)
      and not exists (
        select 1 from public.pauses p
        where p.user_id = c.user_id and c.local_date between p.start_date and p.end_date
      )`

  const results = []
  for (const c of candidates) {
    if (dryRun) {
      const due = await dueHabits(c.user_id, c.local_date, { only: c.habit_id })
      results.push({ habit: c.habit_id.slice(0, 8), due: due.length })
      continue
    }
    const claimed = await sql`
      update public.habit_reminders set last_sent_on = ${c.local_date}::date
      where habit_id = ${c.habit_id}
        and (last_sent_on is null or last_sent_on < ${c.local_date}::date)
      returning habit_id`
    if (claimed.length === 0) continue
    const due = await dueHabits(c.user_id, c.local_date, { only: c.habit_id })
    if (due.length === 0) continue // already done today → stay quiet
    const subs = await sql<Sub[]>`select id, endpoint, p256dh, auth from public.push_subscriptions where user_id = ${c.user_id}`
    const allDue = (await dueHabits(c.user_id, c.local_date)).length
    results.push({
      habit: c.habit_id.slice(0, 8),
      ...(await push(subs, message(due, asLocale(c.locale), { tag: `habit-${c.habit_id}`, due: allDue }))),
    })
  }
  return { candidates: candidates.length, results }
}

/**
 * The caller just checked in `habitId`. For each active pact built on it, tell the
 * partner (once per their local day): "your turn" or "you both did it".
 */
async function runPactNudge(userId: string, habitId: string) {
  // the caller must own a recent check-in of this habit — no nudges out of thin air
  const [recent] = await sql`
    select 1 from public.habit_logs
    where habit_id = ${habitId} and user_id = ${userId} and log_date >= current_date - 1`
  if (!recent) return { pacts: 0, results: [] }

  const pacts = await sql<{ id: string; partner_is_inviter: boolean; partner_id: string; partner_habit_id: string; my_habit: string; my_name: string }[]>`
    select p.id,
           p.invitee_id = ${userId} as partner_is_inviter,
           case when p.inviter_id = ${userId} then p.invitee_id else p.inviter_id end as partner_id,
           case when p.inviter_id = ${userId} then p.invitee_habit_id else p.inviter_habit_id end as partner_habit_id,
           h.name as my_habit,
           coalesce(me.display_name, me.username) as my_name
    from public.pacts p
    join public.habits h on h.id = ${habitId}
    join public.profiles me on me.id = ${userId}
    where p.status = 'active'
      and ((p.inviter_id = ${userId} and p.inviter_habit_id = ${habitId})
        or (p.invitee_id = ${userId} and p.invitee_habit_id = ${habitId}))`

  const results = []
  for (const p of pacts) {
    const [rs] = await sql<{ enabled: boolean; locale: string; local_date: string }[]>`
      select rs.enabled, rs.locale, public.logical_date(rs.timezone, u.raw_user_meta_data -> 'day_start')::text as local_date
      from public.reminder_settings rs join auth.users u on u.id = rs.user_id
      where rs.user_id = ${p.partner_id}`
    if (!rs?.enabled) continue
    const [onVacation] = await sql`
      select 1 from public.pauses
      where user_id = ${p.partner_id} and ${rs.local_date}::date between start_date and end_date`
    if (onVacation) continue

    // claim the partner's day for this pact so repeated check-ins never spam
    const claimed = p.partner_is_inviter
      ? await sql`update public.pacts set inviter_nudged_on = ${rs.local_date}::date
                  where id = ${p.id} and (inviter_nudged_on is null or inviter_nudged_on < ${rs.local_date}::date) returning id`
      : await sql`update public.pacts set invitee_nudged_on = ${rs.local_date}::date
                  where id = ${p.id} and (invitee_nudged_on is null or invitee_nudged_on < ${rs.local_date}::date) returning id`
    if (claimed.length === 0) continue

    const [partnerDone] = await sql`
      select 1 from public.habit_logs where habit_id = ${p.partner_habit_id} and log_date = ${rs.local_date}::date`
    const locale = asLocale(rs.locale)
    const t = TEXT[locale]
    const payload: Payload = partnerDone
      ? { title: t.pactBothTitle, body: t.pactBoth(p.my_name), url: `/${locale}/dashboard`, tag: `pact-${p.id}` }
      : { title: t.pactTurnTitle, body: t.pactTurn(p.my_name, p.my_habit), url: `/${locale}/dashboard`, tag: `pact-${p.id}` }
    const subs = await sql<Sub[]>`select id, endpoint, p256dh, auth from public.push_subscriptions where user_id = ${p.partner_id}`
    results.push({ pact: p.id.slice(0, 8), both: Boolean(partnerDone), ...(await push(subs, payload)) })
  }
  return { pacts: pacts.length, results }
}

/**
 * The caller just sent a high five or a nudge (a row in public.cheers, created
 * by the app under RLS). Tell the recipient — unless they turned reminders off,
 * are on a pause, or (for a nudge) have already checked in today.
 */
async function runCheer(userId: string, cheerId: string) {
  // only the sender's own, freshly created cheer — no pushes out of thin air
  const [cheer] = await sql<{ to_id: string; kind: "high_five" | "nudge"; from_name: string }[]>`
    select c.to_id, c.kind, coalesce(nullif(p.display_name, ''), p.username) as from_name
    from public.cheers c join public.profiles p on p.id = c.from_id
    where c.id = ${cheerId} and c.from_id = ${userId} and c.created_at > now() - interval '5 minutes'`
  if (!cheer) return { sent: 0, reason: "not found" }

  const [rs] = await sql<{ enabled: boolean; locale: string; local_date: string }[]>`
    select rs.enabled, rs.locale, public.logical_date(rs.timezone, u.raw_user_meta_data -> 'day_start')::text as local_date
    from public.reminder_settings rs join auth.users u on u.id = rs.user_id
    where rs.user_id = ${cheer.to_id}`
  if (!rs?.enabled) return { sent: 0, reason: "reminders off" }
  const [paused] = await sql`
    select 1 from public.pauses where user_id = ${cheer.to_id} and ${rs.local_date}::date between start_date and end_date`
  if (paused) return { sent: 0, reason: "paused" }
  if (cheer.kind === "nudge") {
    const [done] = await sql`select 1 from public.habit_logs where user_id = ${cheer.to_id} and log_date = ${rs.local_date}::date`
    if (done) return { sent: 0, reason: "already checked in" }
  }

  const locale = asLocale(rs.locale)
  const t = TEXT[locale]
  const payload: Payload =
    cheer.kind === "high_five"
      ? { title: t.highFiveTitle(cheer.from_name), body: t.highFive, url: `/${locale}/dashboard`, tag: `cheer-${userId}` }
      : { title: t.nudgeTitle(cheer.from_name), body: t.nudge, url: `/${locale}/dashboard`, tag: `cheer-${userId}` }
  const subs = await sql<Sub[]>`select id, endpoint, p256dh, auth from public.push_subscriptions where user_id = ${cheer.to_id}`
  return await push(subs, payload)
}

/**
 * Pact proof photos are kept for 30 days, and removed as soon as their pact is
 * gone. Storage objects can only be deleted through the Storage API.
 */
async function cleanupProofs() {
  const rows = await sql<{ name: string }[]>`
    select o.name from storage.objects o
    where o.bucket_id = 'proofs'
      and (o.created_at < now() - interval '30 days'
           or not exists (select 1 from public.pacts p where p.id::text = split_part(o.name, '/', 1)))
    limit 500`
  if (rows.length === 0) return { removed: 0 }
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/storage/v1/object/proofs`, {
    method: "DELETE",
    headers: {
      authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      "content-type": "application/json",
    },
    body: JSON.stringify({ prefixes: rows.map((r) => r.name) }),
  })
  if (!res.ok) throw new Error(`storage delete failed: ${res.status}`)
  return { removed: rows.length }
}

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_")
const utf8 = new TextEncoder()
const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) (out.set(p, at), (at += p.length))
  return out
}
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8))
}

/** What a browser does with a push body (RFC 8291, aes128gcm), done with WebCrypto. */
async function decryptPush(body: Uint8Array, uaPrivate: CryptoKey, uaPublic: Uint8Array, authSecret: Uint8Array) {
  const salt = body.slice(0, 16)
  const idlen = body[20]
  const asPublic = body.slice(21, 21 + idlen)
  const ciphertext = body.slice(21 + idlen)
  const asKey = await crypto.subtle.importKey("raw", asPublic, { name: "ECDH", namedCurve: "P-256" }, false, [])
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, uaPrivate, 256))
  const ikm = await hkdf(authSecret, ecdh, concat(utf8.encode("WebPush: info\0"), uaPublic, asPublic), 32)
  const cek = await hkdf(salt, ikm, utf8.encode("Content-Encoding: aes128gcm\0"), 16)
  const nonce = await hkdf(salt, ikm, utf8.encode("Content-Encoding: nonce\0"), 12)
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"])
  const padded = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, aes, ciphertext))
  let end = padded.length - 1
  while (end >= 0 && padded[end] === 0) end-- // padding, then the 0x02 record delimiter
  return new TextDecoder().decode(padded.slice(0, end))
}

/**
 * Round trip without sending: encrypt a real reminder for a throwaway
 * subscription, then decrypt it the way a browser would. A push service
 * accepts any body, so this is the only way to catch broken encryption.
 */
async function selfTest() {
  const keys = await vapidKeys()
  if (!keys) return { ok: false, error: "VAPID keys missing" }
  const ua = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair
  const uaPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ua.publicKey))
  const authSecret = crypto.getRandomValues(new Uint8Array(16))
  const payload = JSON.stringify(message([{ id: "00000000-0000-0000-0000-000000000000", name: "Self-test ✓", streak: 5 }], "ru"))
  const details = webpush.generateRequestDetails(
    { endpoint: "https://fcm.googleapis.com/fcm/send/selftest", keys: { p256dh: b64url(uaPublic), auth: b64url(authSecret) } },
    payload,
    { vapidDetails: { subject: VAPID_SUBJECT, publicKey: keys.publicKey, privateKey: keys.privateKey } }
  )
  const body = new Uint8Array(details.body as Uint8Array)
  let roundTrip = false
  let error: string | undefined
  try {
    roundTrip = (await decryptPush(body, ua.privateKey, uaPublic, authSecret)) === payload
  } catch (e) {
    error = (e as Error).message
  }
  return {
    ok: roundTrip && Boolean(details.headers.Authorization?.startsWith("vapid ")),
    roundTrip,
    error,
    encoding: details.headers["Content-Encoding"],
    bodyBytes: body.length,
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405)
  const body = await req.json().catch(() => ({}))
  const { action, dryRun } = body

  try {
    if (action === "test") {
      const userId = await userIdFromJwt(req)
      if (!userId) return json({ error: "unauthorized" }, 401)
      const subs = await sql<Sub[]>`select id, endpoint, p256dh, auth from public.push_subscriptions where user_id = ${userId}`
      if (subs.length === 0) return json({ error: "no subscriptions" }, 400)
      const [settings] = await sql`select locale from public.reminder_settings where user_id = ${userId}`
      const locale = asLocale(settings?.locale)
      const t = TEXT[locale]
      return json(await push(subs, { title: t.testTitle, body: t.testBody, url: `/${locale}/dashboard`, tag: "test" }))
    }

    if (action === "pact") {
      const userId = await userIdFromJwt(req)
      if (!userId) return json({ error: "unauthorized" }, 401)
      const { habitId } = body
      if (typeof habitId !== "string" || !/^[0-9a-f-]{36}$/i.test(habitId)) return json({ error: "bad habitId" }, 400)
      return json(await runPactNudge(userId, habitId))
    }

    if (action === "cheer") {
      const userId = await userIdFromJwt(req)
      if (!userId) return json({ error: "unauthorized" }, 401)
      const { cheerId } = body
      if (typeof cheerId !== "string" || !/^[0-9a-f-]{36}$/i.test(cheerId)) return json({ error: "bad cheerId" }, 400)
      return json(await runCheer(userId, cheerId))
    }

    if (!(await isCron(req))) return json({ error: "unauthorized" }, 401)

    if (action === "setup") return json({ publicKey: (await vapidKeys(true)).publicKey })
    if (action === "selftest") return json(await selfTest())
    if (action === "send") {
      const [daily, perHabit] = [await runReminders(Boolean(dryRun)), await runHabitReminders(Boolean(dryRun))]
      return json({ ...daily, perHabit })
    }
    if (action === "cleanup") return json(await cleanupProofs())
    return json({ error: "unknown action" }, 400)
  } catch (e) {
    console.error(e)
    return json({ error: (e as Error).message }, 500)
  }
})
