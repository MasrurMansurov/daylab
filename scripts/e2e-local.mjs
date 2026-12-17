// `npm run e2e`: the end-to-end tests against the LOCAL Supabase.
//
// 1. Makes sure the local Supabase runs with "Confirm email" as asked: on by default (as
//    production will be), `--confirm-email=off` for the old behaviour. Switching restarts it
//    (`supabase stop` / `start` with SUPABASE_AUTH_EMAIL_ENABLE_CONFIRMATIONS).
// 2. Rebuilds the local database from supabase/migrations (`supabase db reset --local`), so
//    every run starts from the repository's schema with no data; global-setup then makes the
//    tester and demo accounts. Stops if the CLI reports any target but the local one.
// 3. Runs Playwright with the local API URL, keys and Mailpit (where the local emails land);
//    e2e/local-db.ts refuses anything that isn't local as well.
//
// Extra arguments go to Playwright: npm run e2e -- e2e/cheers.spec.ts --repeat-each=3
//                                    npm run e2e -- --confirm-email=off
import { execFileSync, spawnSync } from "node:child_process"

const args = process.argv.slice(2)
const flag = args.find((a) => a.startsWith("--confirm-email="))
const confirm = (flag?.split("=")[1] ?? "on") === "on"
const playwrightArgs = args.filter((a) => a !== flag)

const CLI = ["-y", "supabase@3.6.0"]
const cliEnv = { ...process.env, SUPABASE_AUTH_EMAIL_ENABLE_CONFIRMATIONS: String(confirm) }
const supabase = (...a) => execFileSync("npx", [...CLI, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: cliEnv })

function status() {
  try {
    return JSON.parse(supabase("status", "-o", "json"))
  } catch {
    return null
  }
}
async function autoconfirm(s) {
  const res = await fetch(`${s.API_URL}/auth/v1/settings`, { headers: { apikey: s.PUBLISHABLE_KEY ?? s.ANON_KEY } })
  return (await res.json()).mailer_autoconfirm === true
}

let s = status()
if (!s) {
  console.error("The local Supabase isn't running. Start it with: npx supabase@3.6.0 start")
  process.exit(1)
}
if ((await autoconfirm(s)) === confirm) {
  console.log(`[e2e] restarting the local Supabase with "Confirm email" ${confirm ? "on" : "off"}…`)
  supabase("stop")
  supabase("start")
  s = status()
  if ((await autoconfirm(s)) === confirm) {
    console.error(`Stopped: the local Supabase didn't switch "Confirm email" ${confirm ? "on" : "off"}.`)
    process.exit(1)
  }
}

const reset = supabase("db", "reset", "--local", "--no-seed")
// the CLI ends with one JSON line: {"message":"Reset local database.","target":{"kind":"local",...}}
const last = reset.trim().split("\n").reverse().find((l) => l.startsWith("{"))
const result = last ? JSON.parse(last) : {}
if (result.target?.kind !== "local" || !["127.0.0.1", "localhost"].includes(result.target?.host)) {
  console.error(`Stopped: the database reset did not report a local target:\n${reset}`)
  process.exit(1)
}
console.log(`[e2e] local database rebuilt from supabase/migrations (${result.target.host}:${result.target.port}); "Confirm email" ${confirm ? "on" : "off"}`)

const env = {
  ...process.env,
  E2E_SUPABASE_URL: s.API_URL,
  E2E_SUPABASE_KEY: s.PUBLISHABLE_KEY ?? s.ANON_KEY,
  E2E_SUPABASE_SECRET_KEY: s.SECRET_KEY ?? s.SERVICE_ROLE_KEY,
  E2E_MAILPIT_URL: s.MAILPIT_URL ?? s.INBUCKET_URL,
}
const run = spawnSync("npx", ["playwright", "test", ...playwrightArgs], { stdio: "inherit", env })
process.exit(run.status ?? 1)
