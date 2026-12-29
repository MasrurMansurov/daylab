import { localePattern } from "@/i18n/config"

/**
 * Moving to a new domain (the old address keeps working and hands people over).
 *
 * A new domain is a different site to the browser: no session cookie, no localStorage (the
 * offline queue lives there), no service worker, no installed app. So the old address doesn't
 * just redirect people who have something there:
 * - a visit with cookies (someone who used Daylab here) gets /{locale}/moving, which packs the
 *   session and this browser's daylab:* storage under a one-time code (/api/handoff) and opens
 *   the new address's /handoff#code, which unpacks them (/api/handoff/claim);
 * - a visit without cookies (search engines, new visitors) gets a 308 to the same path;
 * - email links: /auth/confirm moves to the new address as is (it works in any browser);
 *   /auth/callback?code=… stays here, where the PKCE verifier is, and then hands over;
 * - the service worker, its pushes and the one-tap check-in API keep working here.
 *
 * Off unless LEGACY_HOSTS (comma-separated hostnames) names the request's host; the new address
 * is NEXT_PUBLIC_SITE_URL.
 */

export function legacyHosts(env = process.env.LEGACY_HOSTS): string[] {
  return (env ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
}

/** "host:port" or "host" → is it one of the old addresses? (ports don't count, as in Next's matcher) */
export function isLegacyHost(host: string | null | undefined, env = process.env.LEGACY_HOSTS): boolean {
  if (!host) return false
  return legacyHosts(env).includes(host.split(":", 1)[0].toLowerCase())
}

/** On the old address these are served as they are: assets, the service worker, APIs, the move itself. */
export function servedOnLegacyHost(path: string): boolean {
  return (
    path.startsWith("/_next/") ||
    path.startsWith("/api/") ||
    path.startsWith("/icons/") ||
    path.startsWith("/brand/") ||
    path === "/auth/callback" ||
    path === "/sw.js" ||
    path === "/manifest.webmanifest" ||
    path === "/favicon.ico" ||
    path === "/icon.svg" ||
    path === "/apple-icon.png" ||
    new RegExp(`^/${localePattern()}/moving/?$`).test(path)
  )
}

/** Storage that belongs to this device and this address only: not carried over. */
const DEVICE_ONLY = [/^daylab:push-/, /^daylab:chunk-reload$/, /^daylab:tz-synced$/, /^daylab:locale-synced$/]
const MAX_ENTRIES = 200
const MAX_BYTES = 64 * 1024

/** The daylab:* entries worth carrying to the new address (bounded, strings only). */
export function movableStorage(entries: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  let bytes = 0
  for (const [k, v] of Object.entries(entries)) {
    if (!k.startsWith("daylab:") || typeof v !== "string" || DEVICE_ONLY.some((re) => re.test(k))) continue
    bytes += k.length + v.length
    if (bytes > MAX_BYTES || Object.keys(out).length >= MAX_ENTRIES) break
    out[k] = v
  }
  return out
}

type Toggle = { habitId: string; date: string; done: boolean; mini?: boolean }

/**
 * The value to keep on the new address when it already has one: the offline queue merges (the
 * incoming, older actions first, so the new address's own actions win per habit and day), a
 * Year in Pixels year merges by day, any other setting keeps what the new address already has.
 */
export function mergeStorageValue(key: string, incoming: string, existing: string | null): string {
  if (existing === null) return incoming
  try {
    if (key.startsWith("daylab:offline:")) {
      let out: Toggle[] = []
      for (const t of [...(JSON.parse(incoming) as Toggle[]), ...(JSON.parse(existing) as Toggle[])]) {
        out = [...out.filter((q) => !(q.habitId === t.habitId && q.date === t.date)), t]
      }
      return JSON.stringify(out)
    }
    if (key.startsWith("daylab:pixels:") && !key.startsWith("daylab:pixels:labels:")) {
      return JSON.stringify({ ...(JSON.parse(incoming) as object), ...(JSON.parse(existing) as object) })
    }
  } catch {
    // unreadable: keep what is already here
  }
  return existing
}

/** The proxy tells /api/moved which path to send to the new address. */
export const MOVED_PATH_HEADER = "x-daylab-moved-path"

/** Only a path on this site, never another one. */
export function safePath(p: string | null | undefined, fallback = "/"): string {
  return p && p.startsWith("/") && !p.startsWith("//") && !p.startsWith("/\\") ? p : fallback
}

/** What travels under a one-time code (sealed: src/lib/handoff-crypto.ts). */
export type HandoffPayload = {
  account:
    | { kind: "user"; userId: string; label: string; tokenHash: string }
    | { kind: "guest"; userId: string; label: string; refreshToken: string }
    | null
  storage: Record<string, string>
}
