import { isAuthRetryableFetchError } from "@supabase/supabase-js"

/**
 * Is this browser's Supabase session still alive? The proxy asks at most once a minute
 * (see src/lib/supabase/proxy.ts): getClaims() only checks the token's signature locally, so a
 * session that ended elsewhere (a password reset ends every other device) would otherwise last
 * until the token expires.
 *
 * Signing someone out is the costly mistake, so "ended" means only that Supabase said so in
 * plain words: a 401 or 403 whose code says the session or the user no longer exists. Anything
 * else — 429, 5xx, a timeout, a network error, an answer we don't recognise — is "unknown", and
 * the person stays signed in.
 *
 * The request is made here, not with supabase.auth.getUser(): the client turns
 * "session_not_found" into an error without the HTTP status (so a 429 could not be told apart)
 * and removes the session from the cookies by itself.
 */
export type SessionState = "alive" | "ended" | "unknown"

/** Supabase's explicit "this session is over" (auth error codes). */
const ENDED = new Set(["session_not_found", "session_expired", "user_not_found"])

/** How long the proxy waits for Supabase before giving up (and keeping the person signed in). */
export const SESSION_CHECK_TIMEOUT_MS = 2000

export async function sessionState(
  supabaseUrl: string,
  apiKey: string,
  accessToken: string,
  { timeoutMs = SESSION_CHECK_TIMEOUT_MS, fetchImpl = fetch }: { timeoutMs?: number; fetchImpl?: typeof fetch } = {}
): Promise<SessionState> {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), timeoutMs)
  try {
    const res = await fetchImpl(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: apiKey, Authorization: `Bearer ${accessToken}`, "X-Supabase-Api-Version": "2024-01-01" },
      signal: abort.signal,
      cache: "no-store",
    })
    if (res.ok) return "alive"
    if (res.status !== 401 && res.status !== 403) return "unknown"
    const body = (await res.json().catch(() => null)) as { code?: unknown; error_code?: unknown } | null
    const code = typeof body?.code === "string" ? body.code : typeof body?.error_code === "string" ? body.error_code : null
    return code && ENDED.has(code) ? "ended" : "unknown"
  } catch {
    return "unknown" // network error or timeout
  } finally {
    clearTimeout(timer)
  }
}

/**
 * A supabase-js auth error that means "Supabase didn't answer" (network, timeout, 429, 5xx), not
 * "nobody is signed in". Where a wrong "nobody" would cost someone their sign-in or overwrite
 * another account (the domain move), such an answer decides nothing: try again later.
 */
export function authUnavailable(error: unknown): boolean {
  if (!error) return false
  if (isAuthRetryableFetchError(error)) return true
  const status = (error as { status?: number }).status ?? 0
  return status === 429 || status >= 500
}

/**
 * Pages and actions check the session on the server, next to Supabase (src/lib/data.ts
 * getCurrentUser): a slow answer holds the page, so a shorter wait than the 2 s budget above. Too slow is
 * "unknown" — the person stays signed in.
 */
export const RENDER_SESSION_TIMEOUT_MS = 800

/** What a page does with the answer: only Supabase's explicit "ended" ends it. */
export function sessionGate(state: SessionState): "render" | "end" {
  return state === "ended" ? "end" : "render"
}
