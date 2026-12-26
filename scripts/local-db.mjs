// The LOCAL Supabase, shared by `npm run e2e` and `npm run db:reset:local`. Nothing here ever
// targets a hosted project: every step checks that the CLI reports the local stack, and stops
// before changing anything if it doesn't.
import { execFileSync, spawnSync } from "node:child_process"

const CLI = ["-y", "supabase@3.6.0"]
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"])

/**
 * The migrations schedule these jobs against the production project's Edge Function: its URL is
 * written into 20261124000600_schedule_reminders.sql and 20261125000300_cleanup_proofs_cron.sql.
 * Left on a local database, its pg_cron calls production every minute (rejected there, but it
 * fills production's logs, and would send real reminders if the real token ever got into the
 * local Vault). A local reset takes them off the local schedule; the migrations stay as they are.
 */
export const JOBS_CALLING_PRODUCTION = ["send-reminders", "cleanup-proofs"]

/** An address a local job may call: the local stack itself, never anything outside. */
const LOCAL_URL = String.raw`https?://(127\.0\.0\.1|localhost|kong|host\.docker\.internal)[:/]`

export function stop(message) {
  console.error(`Stopped: ${message}`)
  process.exit(1)
}

export function supabase(env, ...args) {
  return execFileSync("npx", [...CLI, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env })
}

export function localStatus(env) {
  try {
    return JSON.parse(supabase(env, "status", "-o", "json"))
  } catch {
    return null
  }
}

const hostOf = (url) => {
  try {
    return new URL(url).hostname
  } catch {
    return ""
  }
}

/** The running local stack's addresses; stops if it isn't running or isn't local. */
export function requireLocalStack(env) {
  const s = localStatus(env)
  if (!s) stop("the local Supabase isn't running. Start it with: npx supabase@3.6.0 start")
  for (const key of ["API_URL", "DB_URL"]) {
    if (!LOCAL_HOSTS.has(hostOf(s[key]))) stop(`${key} is not a local address: ${s[key]}`)
  }
  return s
}

/** One statement in the local database; stops unless the CLI says it ran against the local stack. */
function localQuery(env, sql) {
  const r = spawnSync("npx", [...CLI, "db", "query", sql], { encoding: "utf8", env })
  const out = `${r.stdout ?? ""}\n${r.stderr ?? ""}`
  const target = out.match(/Target: local stack \(([^\s:)]+):(\d+)\)/)
  if (!target || !LOCAL_HOSTS.has(target[1])) stop(`the query did not report the local database as its target:\n${out}`)
  if (r.status !== 0) stop(`the query failed in the local database:\n${out}`)
  for (const text of [r.stdout, r.stderr]) {
    const from = text?.indexOf("{") ?? -1
    if (from < 0) continue
    try {
      const body = JSON.parse(text.slice(from, text.lastIndexOf("}") + 1))
      if (Array.isArray(body.rows)) return body.rows
    } catch {
      // not the result: try the other stream
    }
  }
  stop(`the query in the local database returned no rows to read:\n${out}`)
}

/**
 * Rebuilds the local database from supabase/migrations (no seed), then takes the jobs that call
 * production off its schedule and checks that no local job calls an outside address.
 */
export function resetLocalDatabase(env) {
  // The reset can fail after the migrations ran, the schedule included (a container that doesn't come
  // back up after "Restarting containers..."). The jobs then come off the schedule all the same.
  let output
  let failure = null
  try {
    output = supabase(env, "db", "reset", "--local", "--no-seed")
  } catch (e) {
    output = `${e.stdout ?? ""}\n${e.stderr ?? ""}`
    failure = e
  }
  // the CLI ends with one JSON line: {"message":"Reset local database.","target":{"kind":"local",...}}
  // (on an error too: {"target":{...},"_tag":"Error","error":{...}})
  const last = output.trim().split("\n").reverse().find((l) => l.startsWith("{"))
  let target
  try {
    target = JSON.parse(last ?? "{}").target
  } catch {
    target = undefined
  }
  if (target?.kind !== "local" || !LOCAL_HOSTS.has(target?.host)) stop(`the database reset did not report a local target:\n${output}`)

  unscheduleProductionJobs(env)
  if (failure) stop(`the database reset failed (the jobs that call production are off the local schedule all the same):\n${output}`)
  return target
}

/** Takes the jobs that call production off the local schedule; stops if a local job still calls outside. */
function unscheduleProductionJobs(env) {
  // before changing anything: the address a query goes to is the local database as well
  localQuery(env, "select 1 as local")
  const names = JOBS_CALLING_PRODUCTION.map((j) => `'${j}'`).join(", ")
  localQuery(env, `select jobname, cron.unschedule(jobid) from cron.job where jobname in (${names})`)

  const outside = localQuery(env, `select jobname from cron.job where command ~* 'https?://' and command !~* '${LOCAL_URL}'`)
  if (outside.length > 0) {
    stop(
      `after the reset these local cron jobs still call an outside address: ${outside.map((r) => r.jobname).join(", ")}.\n` +
        "Add them to JOBS_CALLING_PRODUCTION in scripts/local-db.mjs."
    )
  }
}
