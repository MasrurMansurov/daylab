import { NextResponse, type NextRequest } from "next/server"

import { linkErrorKey } from "@/lib/auth-errors"
import { isEmailLinkType, localeOf, nextAfterEmailLink } from "@/lib/auth-links"
import { createClient } from "@/lib/supabase/server"

/**
 * Email links from the templates in supabase/templates:
 *   /auth/confirm?token_hash=…&type=email|recovery|email_change&redirect_to={{ .RedirectTo }}
 * verifyOtp checks the token on the server and signs the person in, in whatever browser
 * opened the link (see src/lib/auth-links.ts). Links of the old kind (Supabase's
 * /auth/v1/verify → /auth/callback?code=…) keep working through /auth/callback.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type")
  const next = nextAfterEmailLink(searchParams, origin)
  const locale = localeOf(next)
  const login = (reason: string) => NextResponse.redirect(`${origin}${locale ? `/${locale}` : ""}/login?error=${reason}`)

  if (!tokenHash || !isEmailLinkType(type)) return login("default")

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
  if (error) return login(linkErrorKey(error.code))
  return NextResponse.redirect(`${origin}${next}`)
}
