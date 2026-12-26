// `npm run e2e`: the end-to-end tests against the LOCAL Supabase.
//
// 1. Makes sure the local Supabase runs with "Confirm email" as asked: on by default (as
//    production will be), `--confirm-email=off` for the old behaviour. Switching restarts it
//    (`supabase stop` / `start` with SUPABASE_AUTH_EMAIL_ENABLE_CONFIRMATIONS).
// 2. Rebuilds the local database from supabase/migrations (`supabase db reset --local`), so
//    every run starts from the repository's schema with no data; global-setup then makes the
//    tester and demo accounts. Stops if the CLI reports any target but the local one. The jobs
//    that would call the production Edge Function come off the local schedule (scripts/local-db.mjs,
//    the same reset as `npm run db:reset:local`).
// 3. Runs Playwright with the local API URL, keys and Mailpit (where the local emails land);
//    e2e/local-db.ts refuses anything that isn't local as well.
//
// Extra arguments go to Playwright: npm run e2e -- e2e/cheers.spec.ts --repeat-each=3
//                                    npm run e2e -- --confirm-email=off
import { spawnSync } from "node:child_process"

import { requireLocalStack, resetLocalDatabase, stop, supabase } from "./local-db.mjs"

const args = process.argv.slice(2)
const flag = args.find((a) => a.startsWith("--confirm-email="))
const confirm = (flag?.split("=")[1] ?? "on") === "on"
const playwrightArgs = args.filter((a) => a !== flag)

const cliEnv = { ...process.env, SUPABASE_AUTH_EMAIL_ENABLE_CONFIRMATIONS: String(confirm) }

async function autoconfirm(s) {
  const res = await fetch(`${s.API_URL}/auth/v1/settings`, { headers: { apikey: s.PUBLISHABLE_KEY ?? s.ANON_KEY } })
  return (await res.json()).mailer_autoconfirm === true
}

let s = requireLocalStack(cliEnv)
if ((await autoconfirm(s)) === confirm) {
  console.log(`[e2e] restarting the local Supabase with "Confirm email" ${confirm ? "on" : "off"}…`)
  supabase(cliEnv, "stop")
  supabase(cliEnv, "start")
  s = requireLocalStack(cliEnv)
  if ((await autoconfirm(s)) === confirm) stop(`the local Supabase didn't switch "Confirm email" ${confirm ? "on" : "off"}.`)
}

const target = resetLocalDatabase(cliEnv)
console.log(
  `[e2e] local database rebuilt from supabase/migrations (${target.host}:${target.port}); "Confirm email" ${confirm ? "on" : "off"}; ` +
    "no local job calls production"
)

const env = {
  ...process.env,
  E2E_SUPABASE_URL: s.API_URL,
  E2E_SUPABASE_KEY: s.PUBLISHABLE_KEY ?? s.ANON_KEY,
  E2E_SUPABASE_SECRET_KEY: s.SECRET_KEY ?? s.SERVICE_ROLE_KEY,
  E2E_MAILPIT_URL: s.MAILPIT_URL ?? s.INBUCKET_URL,
}
const run = spawnSync("npx", ["playwright", "test", ...playwrightArgs], { stdio: "inherit", env })
process.exit(run.status ?? 1)
