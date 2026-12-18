import { NextResponse, type NextRequest } from "next/server"

import { isEmailLinkType, localeOf, nextAfterEmailLink } from "@/lib/auth-links"

/**
 * Email links from the templates in supabase/templates:
 *   /auth/confirm?token_hash=…&type=email|recovery|email_change&redirect_to={{ .RedirectTo }}
 *
 * Opening the link spends nothing: it leads to /{locale}/confirm, a page with one
 * "Continue" button, and only that button checks the token (verifyOtp, in
 * confirmEmailLink). Mail scanners (Outlook Safe Links and the like) open every link they
 * see; with a check right here they would use the one-time token before the person does.
 * The check runs on the server, so the link works in any browser (src/lib/auth-links.ts).
 * Links of the old kind (Supabase's /auth/v1/verify → /auth/callback?code=…) keep working.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type")
  const next = nextAfterEmailLink(searchParams, origin)
  const locale = localeOf(next)
  const lang = locale ? `/${locale}` : ""
  if (!tokenHash || !isEmailLinkType(type)) return NextResponse.redirect(`${origin}${lang}/login?error=default`)

  const page = new URL(`${origin}${lang}/confirm`)
  page.searchParams.set("token_hash", tokenHash)
  page.searchParams.set("type", type)
  page.searchParams.set("next", next)
  return NextResponse.redirect(page)
}
