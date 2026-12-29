import { localePattern } from "@/i18n/config"

/**
 * Email links that work in any browser: /auth/confirm?token_hash=…&type=…&redirect_to=…
 * (the email templates in supabase/templates). The token is checked on the server
 * (verifyOtp), so unlike the PKCE links (/auth/callback?code=…) nothing has to be stored
 * in the browser that asked for the email: a reset asked for in the installed app (iOS keeps
 * its storage apart from Safari's) can be finished in Safari, a sign-up on a laptop from the
 * phone's mail app.
 */

export const EMAIL_LINK_TYPES = ["email", "signup", "recovery", "email_change", "invite", "magiclink"] as const
export type EmailLinkType = (typeof EMAIL_LINK_TYPES)[number]

export const isEmailLinkType = (t: string | null): t is EmailLinkType => !!t && (EMAIL_LINK_TYPES as readonly string[]).includes(t)

/** A path on this site, never another site ("//evil.example" and "https://…" are not paths). */
const isLocalPath = (p: string | null | undefined): p is string => !!p && p.startsWith("/") && !p.startsWith("//") && !p.startsWith("/\\")

/** Where the person goes when the link didn't say (each email's natural next step). */
function fallback(type: EmailLinkType | null) {
  if (type === "recovery") return "/reset"
  if (type === "email_change") return "/dashboard?account=saved"
  return "/dashboard?account=confirmed"
}

/**
 * The page after a confirmed link. `redirect_to` is what the app asked Supabase for (the
 * template passes {{ .RedirectTo }} on): /auth/callback?next=<path>, so its `next` is the
 * page. Only this site's paths are followed; anything else falls back by the link's type.
 */
export function nextAfterEmailLink(params: URLSearchParams, origin: string): string {
  const type = params.get("type")
  const known = isEmailLinkType(type) ? type : null
  const direct = params.get("next")
  if (isLocalPath(direct)) return direct

  const raw = params.get("redirect_to")
  if (raw) {
    let url: URL | null = null
    try {
      url = new URL(raw, origin)
    } catch {
      url = null
    }
    if (url && url.origin === origin) {
      const inner = url.pathname === "/auth/callback" ? url.searchParams.get("next") : `${url.pathname}${url.search}`
      // the Site URL itself ("/") says nothing about where to go
      if (isLocalPath(inner) && inner !== "/") return inner
    }
  }
  return fallback(known)
}

/**
 * A page to come back to after signing up or in, or saving a guest's progress: only an
 * experiment's, a challenge's or an invite's page of ours (/en/lab/phone-night, /ru/c/january-2027,
 * /en/i/ab12cd34), where the person was about to join. Anything else → null, and the usual place
 * (Today) is used.
 */
export const joinPage = (p: string | null | undefined): string | null =>
  p && new RegExp(`^/${localePattern()}/((lab|c)/[a-z0-9-]+|i/[a-z0-9]{8})$`).test(p) ? p : null

/** "/en/…" → "en": keeps the page's language on the way to the sign-in page (served languages only). */
export const localeOf = (path: string) => new RegExp(`^/${localePattern()}(/|$|\\?)`).exec(path)?.[1]
