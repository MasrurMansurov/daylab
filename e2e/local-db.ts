import { readFileSync } from "node:fs"

/*
 * The end-to-end tests write data: they sign in, check in, create and delete habits, follow
 * people, join the Lab. They must never touch the production database, only a local Supabase
 * (`supabase start`: a schema from supabase/migrations, test accounts made by global-setup).
 *
 * Everything the suite talks to goes through `e2eSupabase()`: playwright.config.ts calls it
 * before it builds or starts anything, global-setup before its first query. Anything that
 * isn't a local address stops the run here, before a single row changes.
 */

/** Production Supabase project: named so the error can say exactly what went wrong. */
const PRODUCTION_REF = "oypfnyzhyyyrinxwtagz"
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"])

/** A variable from the environment, else from .env.local (where `next build` would also read it). */
function fromEnv(name: string): string | undefined {
  if (process.env[name]) return process.env[name]
  try {
    const line = readFileSync(".env.local", "utf8")
      .split("\n")
      .find((l) => l.startsWith(`${name}=`))
    return line?.slice(name.length + 1).trim().replace(/^["']|["']$/g, "") || undefined
  } catch {
    return undefined
  }
}

export class ProductionDatabaseError extends Error {
  constructor(detail: string) {
    super(
      `\n\n[e2e] Stopped before touching any data: ${detail}\n` +
        "The end-to-end tests change data and run only against a local Supabase.\n" +
        "Start it with `npx supabase@3.6.0 start` and run `npm run e2e` (scripts/e2e-local.mjs\n" +
        "reads the local URL and keys from `supabase status`).\n"
    )
    this.name = "ProductionDatabaseError"
  }
}

/**
 * The Supabase the suite will use, after checking it is local. Throws otherwise.
 * `needSecret`: global-setup also needs the local secret (service) key to remake the accounts.
 */
export function e2eSupabase({ needSecret = false } = {}): { url: string; key: string; secretKey?: string } {
  if (process.env.E2E_BASE_URL) {
    throw new ProductionDatabaseError(`E2E_BASE_URL=${process.env.E2E_BASE_URL} points the tests at a deployed site, which uses the production database.`)
  }
  const url = process.env.E2E_SUPABASE_URL
  const key = process.env.E2E_SUPABASE_KEY
  if (!url || !key) {
    const app = fromEnv("NEXT_PUBLIC_SUPABASE_URL")
    throw new ProductionDatabaseError(
      `E2E_SUPABASE_URL / E2E_SUPABASE_KEY are not set${app ? ` (the app's own NEXT_PUBLIC_SUPABASE_URL is ${app})` : ""}.`
    )
  }
  let host: string
  try {
    host = new URL(url).hostname
  } catch {
    throw new ProductionDatabaseError(`E2E_SUPABASE_URL=${url} is not a URL.`)
  }
  if (url.includes(PRODUCTION_REF)) throw new ProductionDatabaseError(`E2E_SUPABASE_URL=${url} is the production project.`)
  if (!LOCAL_HOSTS.has(host)) throw new ProductionDatabaseError(`E2E_SUPABASE_URL=${url} is not a local address.`)
  const secretKey = process.env.E2E_SUPABASE_SECRET_KEY
  if (needSecret && !secretKey) throw new ProductionDatabaseError("E2E_SUPABASE_SECRET_KEY (the local secret key) is not set.")
  return { url, key, secretKey }
}
