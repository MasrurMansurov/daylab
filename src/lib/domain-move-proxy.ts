import { NextResponse, type NextRequest } from "next/server"

import { isLocale, LOCALE_COOKIE, localeFromAcceptLanguage, localePattern, splitLocale } from "@/i18n/config"

import { isLegacyHost, MOVED_PATH_HEADER, servedOnLegacyHost } from "./domain-move"

/**
 * The old address's answer to a request (src/lib/domain-move.ts), or null when this isn't the
 * old address or the path is served there as is (assets, the service worker, APIs, the PKCE
 * callback, the moving page). Runs first in the proxy.
 */
export function legacyHostResponse(request: NextRequest): NextResponse | null {
  if (!isLegacyHost(request.headers.get("host"))) return null
  const { pathname, search } = request.nextUrl
  // without the server's secret key there is no hand-over (it signs people in on the new
  // address): everyone gets the plain redirect, the moving page included. This is how the move
  // ends: remove SUPABASE_SECRET_KEY, redeploy, then revoke the key in Supabase.
  const canHandOver = Boolean(process.env.SUPABASE_SECRET_KEY)
  const movingPage = new RegExp(`^/${localePattern()}/moving/?$`).test(pathname)
  if (servedOnLegacyHost(pathname) && (canHandOver || !movingPage)) return null

  // an old tab still running the app: its Server Actions keep working until it reloads
  if (request.headers.get("next-action")) return null
  const isPage = request.headers.get("sec-fetch-dest") === "document" || (request.headers.get("accept") ?? "").includes("text/html")
  const hasCookies = request.cookies.getAll().length > 0

  // no hand-over possible; email links of the new kind work in any browser; search engines and
  // new visitors carry no cookies; anything that isn't a page has nothing to hand over: a
  // permanent redirect
  if (!canHandOver || pathname === "/auth/confirm" || !hasCookies || !isPage) {
    const url = request.nextUrl.clone()
    url.pathname = "/api/moved"
    url.search = ""
    // a 308 to the same path on the new address (src/app/api/moved); the path goes in a request
    // header, since a rewrite's own query isn't what the route handler reads
    const headers = new Headers(request.headers)
    headers.set(MOVED_PATH_HEADER, `${pathname}${search}`)
    return NextResponse.rewrite(url, { request: { headers } })
  }

  // someone who used Daylab here: the moving page, at the address they opened
  const saved = request.cookies.get(LOCALE_COOKIE)?.value
  const locale = splitLocale(pathname).locale ?? (isLocale(saved) ? saved : localeFromAcceptLanguage(request.headers.get("accept-language")))
  const url = request.nextUrl.clone()
  url.pathname = `/${locale}/moving`
  url.search = ""
  const res = NextResponse.rewrite(url)
  res.headers.set("Cache-Control", "no-store")
  res.headers.set("Referrer-Policy", "no-referrer")
  // the service worker must not keep this page as the address's offline copy
  res.headers.set("X-Daylab-Moving", "1")
  return res
}
