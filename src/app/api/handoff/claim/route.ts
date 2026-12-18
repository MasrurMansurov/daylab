import { NextResponse, type NextRequest } from "next/server"

import { isLegacyHost, type HandoffPayload } from "@/lib/domain-move"
import { handoffId, isHandoffCode, openHandoff } from "@/lib/handoff-crypto"
import { createAdminClient } from "@/lib/supabase/admin"
import { authUnavailable } from "@/lib/session-check"
import { createClient } from "@/lib/supabase/server"

const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }

/**
 * The new address unpacks a hand-over (/{locale}/handoff). The code works once and for two
 * minutes. If this browser is already signed in here as someone else, nothing is overwritten:
 * the answer is "conflict" and the person chooses (decision "keep" or "switch").
 */
export async function POST(request: NextRequest) {
  if (isLegacyHost(request.headers.get("host"))) return new NextResponse(null, { status: 404 })
  const origin = request.headers.get("origin")
  if (origin && new URL(origin).host !== request.headers.get("host")) return new NextResponse(null, { status: 403 })

  const body = (await request.json().catch(() => null)) as { code?: unknown; decision?: unknown } | null
  const code = body?.code
  const decision = body?.decision === "keep" || body?.decision === "switch" ? body.decision : null
  if (!isHandoffCode(code)) return NextResponse.json({ status: "expired" }, { headers: noStore })

  const admin = createAdminClient()
  const id = await handoffId(code)
  const now = new Date().toISOString()
  const { data: row } = await admin.from("domain_handoffs").select("payload").eq("id", id).gt("expires_at", now).maybeSingle()
  const payload = row ? await openHandoff<HandoffPayload>(code, row.payload) : null
  if (!payload) return NextResponse.json({ status: "expired" }, { headers: noStore })

  const supabase = await createClient()
  const { data: currentData, error: currentError } = await supabase.auth.getUser()
  // Supabase didn't answer: "nobody signed in here" can't be told from it, and taking it for that
  // could sign someone else in over this browser's account. The code stays valid: try again.
  if (authUnavailable(currentError)) return NextResponse.json({ status: "unavailable" }, { status: 503, headers: noStore })
  const current = currentData.user
  const incoming = payload.account
  const someoneElse = Boolean(incoming && current && current.id !== incoming.userId)
  if (someoneElse && !decision) {
    return NextResponse.json(
      { status: "conflict", current: current!.is_anonymous ? "guest" : current!.email ?? "", incoming: incoming!.label },
      { headers: noStore }
    )
  }

  // the code is used up here, whatever happens next (one claim wins)
  const { data: taken } = await admin.from("domain_handoffs").delete().eq("id", id).gt("expires_at", now).select("id")
  if (!taken?.length) return NextResponse.json({ status: "expired" }, { headers: noStore })

  let signedIn = !incoming || (current && current.id === incoming.userId)
  if (incoming && !signedIn && (!current || decision === "switch")) {
    if (current) await supabase.auth.signOut({ scope: "local" })
    const { error } =
      incoming.kind === "user"
        ? await supabase.auth.verifyOtp({ type: "magiclink", token_hash: incoming.tokenHash })
        : await supabase.auth.refreshSession({ refresh_token: incoming.refreshToken })
    if (error) console.error("handoff: sign in", error.code, error.message)
    signedIn = !error
  }
  return NextResponse.json({ status: signedIn || decision === "keep" ? "ok" : "signed_out", storage: payload.storage }, { headers: noStore })
}
