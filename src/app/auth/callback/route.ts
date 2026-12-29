import { NextResponse, type NextRequest } from "next/server"

import { ES_ENABLED, isLocale } from "@/i18n"
import { accountLocale, storedAccountLocale } from "@/i18n/account"
import { linkErrorKey } from "@/lib/auth-errors"
import { localeOf } from "@/lib/auth-links"
import { createClient } from "@/lib/supabase/server"

/**
 * Where email links (confirm sign-up, confirm a guest's address, reset password) and OAuth
 * come back: exchanges ?code= for a session, then goes to `next`. An account without a language
 * yet (an OAuth sign-up) gets the one of `next` (Spanish on only; the emails read it).
 *
 * A link that didn't work comes back with ?error=…&error_code=… (Supabase reads the
 * specific error_code: an expired link is error=access_denied&error_code=otp_expired).
 * A code whose PKCE verifier isn't in this browser means the link was opened somewhere
 * else than where it was asked for: the address may well be confirmed, so say that.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  const nextParam = searchParams.get("next") ?? "/dashboard"
  // only allow relative redirects
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard"
  // keep the page's language on the way to the sign-in page
  const locale = localeOf(next)
  const login = (reason: string) => NextResponse.redirect(`${origin}${locale ? `/${locale}` : ""}/login?error=${reason}`)

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Google (and GitHub) sign-ups can't carry our metadata the way signUp does: the account gets
      // the language of the page it came from, once — a later choice is made in the switcher.
      // Spanish off: nothing is written, as before.
      if (ES_ENABLED && locale && isLocale(locale) && storedAccountLocale(data.user?.user_metadata) === undefined) {
        await supabase.auth.updateUser(accountLocale(locale))
      }
      return NextResponse.redirect(`${origin}${next}`)
    }
    return login(linkErrorKey(error.code))
  }

  return login(linkErrorKey(searchParams.get("error_code"), searchParams.get("error")))
}
