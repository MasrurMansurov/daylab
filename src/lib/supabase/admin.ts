import "server-only"

import { createClient } from "@supabase/supabase-js"

/**
 * Supabase with the secret key: bypasses RLS and can use the Auth admin API. Server only, and
 * used for one thing: the domain move (src/app/api/handoff), which issues a one-time sign-in for
 * the new address and keeps the one-time codes. Never import it from a page or a client file.
 *
 * SUPABASE_SECRET_KEY lives in Vercel's server environment only (no NEXT_PUBLIC_ prefix).
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error("SUPABASE_SECRET_KEY is not set (needed only for the domain move)")
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
