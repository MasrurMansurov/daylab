import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { expect, test } from "@playwright/test"

import { e2eSupabase } from "./local-db"
import { confirmEmailRequired, inbox } from "./mail"

// Spanish in the database and the emails (supabase/migrations/20261229000000_spanish.sql,
// supabase/templates): runs in every build, Spanish flag on or off — this is the local database.
// Every test makes its own accounts and deletes them at the end.

const PASS = "Es-db-Pass-1-local"
const run = Date.now()
const address = (what: string) => `e2e-es-${what}-${run}@example.com`

const admin = () => {
  const { url, secretKey } = e2eSupabase({ needSecret: true })
  return createClient(url, secretKey!, { auth: { persistSession: false } })
}
const client = () => {
  const { url, key } = e2eSupabase()
  return createClient(url, key, { auth: { persistSession: false } })
}

const made: string[] = []
test.afterAll(async () => {
  const a = admin()
  for (const id of made) await a.auth.admin.deleteUser(id)
})

async function person(what: string, meta: Record<string, unknown> = {}): Promise<{ id: string; db: SupabaseClient }> {
  const email = address(what)
  const { data, error } = await admin().auth.admin.createUser({ email, password: PASS, email_confirm: true, user_metadata: meta })
  expect(error).toBeNull()
  made.push(data.user!.id)
  const db = client()
  expect((await db.auth.signInWithPassword({ email, password: PASS })).error).toBeNull()
  return { id: data.user!.id, db }
}

const today = () => new Date().toISOString().slice(0, 10)
const monday = () => {
  const d = new Date(`${today()}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}
const lastMonday = () => new Date(Date.parse(`${monday()}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10)

test("reminders and the weekly letter take es (not fr); each person writes only their own row", async () => {
  const me = await person("me")
  const other = await person("other")
  expect((await other.db.from("reminder_settings").upsert({ user_id: other.id, enabled: true, timezone: "Asia/Dushanbe", locale: "ru" })).error).toBeNull()

  expect((await me.db.from("reminder_settings").upsert({ user_id: me.id, enabled: false, timezone: "Europe/Madrid", locale: "es" })).error).toBeNull()
  expect((await me.db.from("reminder_settings").update({ locale: "fr" }).eq("user_id", me.id)).error?.code).toBe("23514")
  expect((await me.db.from("weekly_letters").insert({ week_start: monday(), locale: "es", body: "Una carta" })).error).toBeNull()
  expect((await me.db.from("weekly_letters").insert({ week_start: lastMonday(), locale: "fr", body: "x" })).error?.code).toBe("23514")

  // someone else's rows: not visible, not changeable, and nothing can be written in their name
  const changed = await me.db.from("reminder_settings").update({ locale: "es" }).eq("user_id", other.id).select()
  expect(changed.error).toBeNull()
  expect(changed.data).toEqual([])
  expect((await me.db.from("reminder_settings").insert({ user_id: other.id, enabled: true, timezone: "UTC", locale: "es" })).error?.code).toBe("42501")
  expect((await me.db.from("weekly_letters").insert({ user_id: other.id, week_start: monday(), locale: "es", body: "x" })).error?.code).toBe("42501")
  expect((await me.db.from("reminder_settings").select("user_id")).data).toEqual([{ user_id: me.id }])
  const { data: theirs } = await admin().from("reminder_settings").select("locale").eq("user_id", other.id).single()
  expect(theirs?.locale).toBe("ru")
})

test("the guest demo in Spanish; Russian as before; any other language in English", async () => {
  const names = async (locale: string) => {
    const db = client()
    const { data } = await db.auth.signInAnonymously()
    made.push(data.user!.id)
    expect((await db.rpc("seed_demo", { p_today: today(), p_locale: locale })).error).toBeNull()
    // only the guest's own (public profiles' habits are readable too)
    const { data: habits } = await db.from("habits").select("name, mini_label, cue").eq("user_id", data.user!.id).order("position")
    return habits
  }
  expect(await names("es")).toEqual([
    { name: "Leer 10 páginas", mini_label: "1 página", cue: "Después de cenar, abro el libro" },
    { name: "Entrenamiento", mini_label: null, cue: null },
    { name: "Caminar 30 minutos", mini_label: null, cue: null },
    { name: "Meditar", mini_label: "3 respiraciones", cue: null },
  ])
  expect((await names("ru"))?.map((h) => h.name)).toEqual(["Читать 10 страниц", "Тренировка", "Прогулка 30 минут", "Медитация"])
  expect((await names("pt"))?.map((h) => h.name)).toEqual(["Read 10 pages", "Workout", "30-minute walk", "Meditate"])
})

test("usernames from names with Latin accents (José Muñoz → jose_munoz); Russian names as before", async () => {
  const a = admin()
  for (const [name, username] of [["José Muñoz", "jose_munoz"], ["ÁNGEL PEÑA", "angel_pena"], ["François Müller", "francois_muller"], ["Ирина Щукина", "irina_shchukina"]]) {
    const { data } = await a.auth.admin.createUser({ email: address(username), email_confirm: true, user_metadata: { full_name: name } })
    made.push(data.user!.id)
    const { data: profile } = await a.from("profiles").select("username").eq("id", data.user!.id).single()
    expect(profile?.username, name).toBe(username)
  }
})

test("the emails are in Spanish only for daylab_locale = es; every other account gets them as before", async () => {
  const a = admin()
  const db = client()
  // (an account whose user_metadata is SQL NULL was checked by hand: the RU + EN email, unchanged)
  const cases: [string, Record<string, unknown>, string][] = [
    ["es", { daylab_locale: "es" }, "Nueva contraseña"],
    ["ru", { daylab_locale: "ru" }, "Новый пароль · Set a new password"],
    ["none", {}, "Новый пароль · Set a new password"],
    ["es419", { daylab_locale: "es-419" }, "Новый пароль · Set a new password"],
    ["empty", { daylab_locale: "" }, "Новый пароль · Set a new password"],
    ["claim", { locale: "es" }, "Новый пароль · Set a new password"], // a provider's own "locale" isn't ours
  ]
  for (const [what, meta, subject] of cases) {
    const email = address(`mail-${what}`)
    const { data } = await a.auth.admin.createUser({ email, password: PASS, email_confirm: true, user_metadata: meta })
    made.push(data.user!.id)
    expect((await db.auth.resetPasswordForEmail(email)).error, what).toBeNull()
    await expect.poll(async () => (await inbox(email))[0]?.Subject, { message: what, timeout: 15_000 }).toBe(subject)
  }

  test.skip(!(await confirmEmailRequired()), '"Confirm email" is off: no sign-up email')
  for (const [what, data, subject] of [
    ["signup-es", { daylab_locale: "es" }, "Confirma tu correo"],
    ["signup-en", { daylab_locale: "en" }, "Подтвердите почту · Confirm your email"],
  ] as const) {
    const email = address(what)
    const res = await db.auth.signUp({ email, password: PASS, options: { data } })
    expect(res.error, what).toBeNull()
    made.push(res.data.user!.id)
    await expect.poll(async () => (await inbox(email))[0]?.Subject, { message: what, timeout: 15_000 }).toBe(subject)
  }
})
