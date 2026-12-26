/**
 * The site's navigation, in one place: which menu a person gets on a page, which item is the
 * current one and where "Back" goes. The sidebar (desktop), the narrow rail (tablet), the tab bar
 * (phones), the account menu and the Profile hub all read from here, so an item has one home and
 * one name everywhere. Pure: role + path in, plain data out (src/lib/nav.test.ts).
 */
import { joinPage } from "@/lib/auth-links"

export type Section = "today" | "lab" | "progress" | "me"
export type SiteSection = "home" | "lab" | "demo" | "templates"
export type Role = "visitor" | "guest" | "account"

/** The app's four sections, everywhere a signed-in person goes. */
export const SECTIONS: readonly { id: Section; href: string }[] = [
  { id: "today", href: "/dashboard" },
  { id: "lab", href: "/experiments" },
  { id: "progress", href: "/progress" },
  { id: "me", href: "/me" },
]

/**
 * The visitor's menu (and a demo guest's on public pages). Templates live in the sidebar only;
 * on a phone the fourth tab is the way in ("Sign in", or "Back to my habits" for a guest).
 */
export const SITE_SECTIONS: readonly { id: SiteSection; href: string; wide?: true }[] = [
  { id: "home", href: "/" },
  { id: "lab", href: "/lab" },
  { id: "demo", href: "/demo" },
  { id: "templates", href: "/templates", wide: true },
]

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`)

/** Pages of the signed-in app (a demo guest gets the app's menu only here). */
export function isAppPath(path: string): boolean {
  return ["/dashboard", "/habits", "/experiments", "/progress", "/me", "/friends", "/archive", "/settings", "/wrapped"].some((p) => under(path, p))
}

/**
 * Pages Profile links to (for an account they belong to it): friends, the archive, settings, the
 * year in review and the leaderboard; the open challenge; the free tools.
 */
const PROFILE_PAGES = ["/me", "/friends", "/leaderboard", "/archive", "/settings", "/wrapped", "/c", "/templates", "/habit-tracker-printable", "/year-in-pixels"]

/**
 * Which app section a (locale-less) path belongs to — a habit is part of Today; /lab/… of
 * Experiments; what Profile links to, of Profile. Anything else (/u/…, /privacy, /terms, /demo): none.
 */
export function sectionOf(path: string): Section | null {
  if (under(path, "/dashboard") || under(path, "/habits")) return "today"
  if (under(path, "/experiments") || under(path, "/lab")) return "lab"
  if (under(path, "/progress")) return "progress"
  if (PROFILE_PAGES.some((p) => under(path, p))) return "me"
  return null
}

/** Settings has a row of its own at the bottom of the sidebar: there it is the current item, and Profile only on phones (no such row). */
export const isSettings = (path: string) => under(path, "/settings")

/** Who is reading, from the signed-in user (or none). */
export const roleOf = (user: { isGuest: boolean } | null | undefined): Role => (!user ? "visitor" : user.isGuest ? "guest" : "account")

/**
 * "Sign in" from the menu: on an experiment's, a challenge's or an invite's page it comes back
 * to that page afterwards (?next=, like the page's own button); elsewhere to the usual place.
 */
export function signInHref(locale: string, path: string): string {
  const here = joinPage(`/${locale}${path}`)
  return here ? `/login?next=${encodeURIComponent(here)}` : "/login"
}

/** Which item of the visitor's menu a path belongs to. */
export function siteSectionOf(path: string): SiteSection | null {
  if (path === "/") return "home"
  if (under(path, "/lab")) return "lab"
  if (under(path, "/demo")) return "demo"
  if (under(path, "/templates")) return "templates"
  return null
}

export type NavModel = { kind: "app"; current: Section | null } | { kind: "site"; current: SiteSection | null; guest: boolean }

/**
 * The menu for a person on a page. An account gets the app's sections everywhere, public pages
 * included (/lab/… marks Experiments). A demo guest gets them inside the app and the visitor's
 * menu on public pages, with a way back to their habits instead of "Sign in".
 */
export function navFor(role: Role, path: string): NavModel {
  if (role === "account" || (role === "guest" && isAppPath(path))) return { kind: "app", current: sectionOf(path) }
  return { kind: "site", current: siteSectionOf(path), guest: role === "guest" }
}

/**
 * "Back" on a nested page: to its parent (one place, one rule — never the browser history, which a
 * shared link doesn't have). An experiment's page goes back to the reader's Experiments: the app's
 * section for an account, the public list for a visitor or a demo guest. Top-level pages have none.
 */
export function backOf(path: string, role: Role = "visitor"): { href: string; to: Section | SiteSection } | null {
  if (under(path, "/habits")) return { href: "/dashboard", to: "today" }
  if (["/friends", "/archive", "/settings", "/wrapped", "/leaderboard"].some((p) => under(path, p))) return { href: "/me", to: "me" }
  if (path.startsWith("/lab/")) return role === "account" ? { href: "/experiments", to: "lab" } : { href: "/lab", to: "lab" }
  if (path.startsWith("/templates/")) return { href: "/templates", to: "templates" }
  return null
}
