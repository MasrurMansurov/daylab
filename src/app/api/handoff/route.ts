import { NextResponse, type NextRequest } from "next/server"

import { isLegacyHost, movableStorage, type HandoffPayload } from "@/lib/domain-move"
import { HANDOFF_TTL_SECONDS, handoffId, newHandoffCode, sealHandoff } from "@/lib/handoff-crypto"
import { createAdminClient } from "@/lib/supabase/admin"
import { authUnavailable } from "@/lib/session-check"
import { createClient } from "@/lib/supabase/server"

const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }

/**
 * The old address packs this browser's session and storage under a one-time code
 * (src/lib/domain-move.ts). Called by /{locale}/moving on the old address only.
 *
 * - An account with an email: a one-time sign-in token for the new address (admin
 *   generateLink, nothing is emailed). The new address gets its own session; this one stays, so
 *   the old service worker's one-tap check-ins keep working.
 * - A guest (no email to sign in with): the session itself moves, and this address forgets it,
 *   so only one place ever uses its refresh token (Supabase ends a session whose refresh token
 *   is used twice).
 */
export async function POST(request: NextRequest) {
  if (!isLegacyHost(request.headers.get("host"))) return new NextResponse(null, { status: 404 })
  // the page on this address only (a form elsewhere can't start a hand-over)
  const origin = request.headers.get("origin")
  if (origin && new URL(origin).host !== request.headers.get("host")) return new NextResponse(null, { status: 403 })

  const body = (await request.json().catch(() => null)) as { storage?: Record<string, unknown> } | null
  const storage = movableStorage(body?.storage ?? {})

  const supabase = await createClient()
  // asks Supabase, not just the token's signature: only a session that is still alive moves
  const { data: userData, error: userError } = await supabase.auth.getUser()
  // Supabase didn't answer: moving now would carry the data but silently drop the sign-in
  if (authUnavailable(userError)) return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore })
  const user = userData.user
  let account: HandoffPayload["account"] = null
  const admin = createAdminClient()

  if (user && !user.is_anonymous && user.email) {
    const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: user.email })
    if (error || !data.properties?.hashed_token) {
      console.error("handoff: sign-in link", error?.code, error?.message)
      return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore })
    }
    account = { kind: "user", userId: user.id, label: user.email, tokenHash: data.properties.hashed_token }
  } else if (user?.is_anonymous) {
    const { data } = await supabase.auth.getSession()
    if (data.session?.refresh_token) account = { kind: "guest", userId: user.id, label: "guest", refreshToken: data.session.refresh_token }
  }

  if (!account && Object.keys(storage).length === 0) return NextResponse.json({ code: null }, { headers: noStore })

  const code = newHandoffCode()
  const payload: HandoffPayload = { account, storage }
  // leftovers first: unclaimed codes never outlive their two minutes for long
  await admin.from("domain_handoffs").delete().lt("expires_at", new Date().toISOString())
  const { error } = await admin.from("domain_handoffs").insert({
    id: await handoffId(code),
    payload: await sealHandoff(code, payload),
    expires_at: new Date(Date.now() + HANDOFF_TTL_SECONDS * 1000).toISOString(),
  })
  if (error) {
    console.error("handoff: store", error.code, error.message)
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: noStore })
  }

  const res = NextResponse.json({ code }, { headers: noStore })
  if (account?.kind === "guest") {
    // this address lets go of the guest session: the new address alone uses it from now on
    for (const c of request.cookies.getAll()) {
      if (/^sb-[^-]+-auth-token/.test(c.name)) res.cookies.set(c.name, "", { path: "/", maxAge: 0 })
    }
  }
  return res
}
