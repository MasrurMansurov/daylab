import { NextResponse, type NextRequest } from "next/server"

import { isLegacyHost, MOVED_PATH_HEADER, safePath } from "@/lib/domain-move"

/**
 * The old address's permanent redirect to the same path on the new one (src/lib/domain-move.ts):
 * the proxy hands such requests here. A route handler, not a redirect from the proxy, because
 * Next turns a proxy redirect into a relative one when it takes both hosts for the same (local
 * builds do), which would send people round in circles.
 */
function moved(request: NextRequest) {
  if (!isLegacyHost(request.headers.get("host"))) return new NextResponse(null, { status: 404 })
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")
  const to = `${site}${safePath(request.headers.get(MOVED_PATH_HEADER))}`
  return new NextResponse(null, { status: 308, headers: { Location: to, "Cache-Control": "public, max-age=3600" } })
}

export const GET = moved
export const HEAD = moved
export const POST = moved
