// `npm run e2e`: the end-to-end tests against the LOCAL Supabase.
//
// 1. Rebuilds the local database from supabase/migrations (`supabase db reset --local`), so
//    every run starts from the repository's schema with no data; global-setup then makes the
//    tester and demo accounts. Stops if the CLI reports any target but the local one.
// 2. Reads the local API URL and keys from `supabase status` and runs Playwright with them
//    (e2e/local-db.ts refuses anything that isn't local as well).
//
// Extra arguments go to Playwright: npm run e2e -- e2e/cheers.spec.ts --repeat-each=3
import { execFileSync, spawnSync } from "node:child_process"

const CLI = ["-y", "supabase@3.6.0"]
const supabase = (...args) => execFileSync("npx", [...CLI, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })

let status
try {
  status = JSON.parse(supabase("status", "-o", "json"))
} catch {
  console.error("The local Supabase isn't running. Start it with: npx supabase@3.6.0 start")
  process.exit(1)
}

const reset = supabase("db", "reset", "--local", "--no-seed")
// the CLI ends with one JSON line: {"message":"Reset local database.","target":{"kind":"local",...}}
const last = reset.trim().split("\n").reverse().find((l) => l.startsWith("{"))
const result = last ? JSON.parse(last) : {}
if (result.target?.kind !== "local" || !["127.0.0.1", "localhost"].includes(result.target?.host)) {
  console.error(`Stopped: the database reset did not report a local target:\n${reset}`)
  process.exit(1)
}
console.log(`[e2e] local database rebuilt from supabase/migrations (${result.target.host}:${result.target.port})`)

const env = {
  ...process.env,
  E2E_SUPABASE_URL: status.API_URL,
  E2E_SUPABASE_KEY: status.PUBLISHABLE_KEY ?? status.ANON_KEY,
  E2E_SUPABASE_SECRET_KEY: status.SECRET_KEY ?? status.SERVICE_ROLE_KEY,
}
const run = spawnSync("npx", ["playwright", "test", ...process.argv.slice(2)], { stdio: "inherit", env })
process.exit(run.status ?? 1)
