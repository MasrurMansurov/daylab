import { NextResponse, type NextRequest } from "next/server"

import { defaultLocale, isLocale, localizePath } from "@/i18n"
import { sessionState } from "@/lib/session-check"
import { createClient } from "@/lib/supabase/server"

/**
 * A page found this browser's session ended (src/lib/data.ts requireUser): clear its auth
 * cookies and go to sign-in. Asks Supabase again first, so this link can't sign anyone out by
 * itself; if the session turns out alive (or Supabase doesn't answer), back to Today instead.
 */
export async function GET(request: NextRequest) {
  const param = request.nextUrl.searchParams.get("locale")
  const locale = isLocale(param) ? param : defaultLocale
  const supabase = await createClient()
  const token = (await supabase.auth.getSession()).data.session?.access_token
  const state = token
    ? await sessionState(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, token)
    : "ended"
  if (state === "ended") await supabase.auth.signOut({ scope: "local" })
  const to = new URL(localizePath(locale, state === "ended" ? "/login" : "/dashboard"), request.url)
  const res = NextResponse.redirect(to)
  res.headers.set("Cache-Control", "private, no-store")
  return res
}
