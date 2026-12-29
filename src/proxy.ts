import { NextResponse, type NextRequest } from "next/server"

import { isLocale } from "@/i18n/config"
import { isLegacyHost } from "@/lib/domain-move"
import { legacyHostResponse } from "@/lib/domain-move-proxy"
import { updateSession } from "@/lib/supabase/proxy"

/** Usernames are a–z 0–9 _ — a capital letter in a profile URL is always a duplicate of the lowercase one. */
const UPPERCASE_PROFILE = /^\/(en|ru|es)\/u\/([^/]*[A-Z][^/]*)\/?$/

export async function proxy(request: NextRequest) {
  // the old address hands people over to the new one (src/lib/domain-move.ts)
  const legacy = legacyHostResponse(request)
  if (legacy) return legacy
  if (isLegacyHost(request.headers.get("host"))) return NextResponse.next() // served there as is
  const profile = UPPERCASE_PROFILE.exec(request.nextUrl.pathname)
  // a language the site doesn't serve (Spanish with its flag off) falls through to a plain 404
  if (profile && isLocale(profile[1])) {
    const url = request.nextUrl.clone()
    url.pathname = `/${profile[1]}/u/${profile[2].toLowerCase()}`
    return NextResponse.redirect(url, 308) // permanent: search engines merge the duplicate
  }
  return updateSession(request)
}

/**
 * Every language the code knows is in these patterns (they must be literal strings), Spanish
 * included even with its flag off: then updateSession treats /es/… as a path without a language
 * and it ends on a 404 (/es/dashboard → /en/es/dashboard → not found), never a loop.
 * src/i18n/locale-routes.test.ts fails if a language from LOCALE_SETTINGS is missing here.
 */
export const config = {
  matcher: [
    // 1. URLs without a language prefix → redirect to /en, /ru (or /es)
    //    (files from public/ pass through: images, and .txt / .html / .xml for search-console
    //    ownership files and the IndexNow key — a redirect would make them fail)
    //    (and the platform's own /_vercel/* — analytics scripts — is never ours to touch)
    "/((?!en(?:/|$)|ru(?:/|$)|es(?:/|$)|auth/|api/|_vercel/|robots\\.txt|sitemap\\.xml|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|html|xml)$).*)",
    // 2. app pages: auth guard + session refresh (keep in sync with PROTECTED_PREFIXES)
    "/(en|ru|es)/(dashboard|progress|settings|archive|habits|friends|me|wrapped)/:path*",
    // 3. public pages only for signed-in visitors (session refresh, /login → /dashboard).
    //    Guests get these pages straight from the CDN without running any function.
    //    (config must be static literals: the Supabase session cookie, whole or chunked)
    { source: "/(en|ru|es)/:path*", has: [{ type: "cookie", key: "sb-oypfnyzhyyyrinxwtagz-auth-token" }] },
    { source: "/(en|ru|es)/:path*", has: [{ type: "cookie", key: "sb-oypfnyzhyyyrinxwtagz-auth-token.0" }] },
    //    the same for the local Supabase the end-to-end tests use (127.0.0.1 → "sb-127-…");
    //    a production visitor never has this cookie
    { source: "/(en|ru|es)/:path*", has: [{ type: "cookie", key: "sb-127-auth-token" }] },
    { source: "/(en|ru|es)/:path*", has: [{ type: "cookie", key: "sb-127-auth-token.0" }] },
    // 4. /en/u/Demo → /en/u/demo (only URLs with a capital letter reach the proxy; the rest stay on the CDN)
    "/(en|ru|es)/u/:username([^/]*[A-Z][^/]*)",
    // 5. auth errors that Supabase appends to the Site URL (?error=…)
    { source: "/(en|ru|es)", has: [{ type: "query", key: "error" }] },
    // 6. an email link that fell back to the Site URL (?code=…) → /auth/callback
    { source: "/(en|ru|es)", has: [{ type: "query", key: "code" }] },
    // 7. the old address, on every path (src/lib/domain-move.ts): hostnames without the port,
    //    as Next compares them. old.localhost is the old address in the end-to-end tests (Next
    //    treats 127.0.0.1 as localhost, so it can't play another site); what happens there is
    //    decided by LEGACY_HOSTS, unset in production until the move.
    { source: "/((?!_next/static|_next/image).*)", has: [{ type: "host", value: "streakly-pied-six.vercel.app" }] },
    { source: "/((?!_next/static|_next/image).*)", has: [{ type: "host", value: "old.localhost" }] },
  ],
}
