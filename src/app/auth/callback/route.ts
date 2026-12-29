import { NextResponse, type NextRequest } from "next/server"

import { linkErrorKey } from "@/lib/auth-errors"
import { localeOf } from "@/lib/auth-links"
import { createClient } from "@/lib/supabase/server"

/**
 * Where email links (confirm sign-up, confirm a guest's address, reset password) and OAuth
 * come back: exchanges ?code= for a session, then goes to `next`.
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
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${next}`)
    return login(linkErrorKey(error.code))
  }

  return login(linkErrorKey(searchParams.get("error_code"), searchParams.get("error")))
}
