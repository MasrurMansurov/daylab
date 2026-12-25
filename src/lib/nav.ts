/**
 * The app's sections, in one place — the header (desktop), the tab bar (phones),
 * the account menu and the Profile hub all read from here, so an item has one
 * home and one name everywhere.
 */
export type Section = "today" | "lab" | "progress" | "me"

/** Daily sections, always visible. "me" (Profile) is a tab on phones only; on desktop it's the avatar menu. */
export const SECTIONS: readonly { id: Section; href: string; phoneOnly?: true }[] = [
  { id: "today", href: "/dashboard" },
  { id: "lab", href: "/lab" },
  { id: "progress", href: "/progress" },
  { id: "me", href: "/me", phoneOnly: true },
]

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`)

/** Which section a (locale-less) path belongs to — a habit is part of Today, friends of Profile. */
export function sectionOf(path: string): Section | null {
  if (under(path, "/dashboard") || under(path, "/habits")) return "today"
  if (under(path, "/lab")) return "lab"
  if (under(path, "/progress")) return "progress"
  // friends, pacts and challenges live in Profile now
  if (under(path, "/friends") || under(path, "/leaderboard") || under(path, "/me") || under(path, "/archive") || under(path, "/settings") || under(path, "/wrapped")) return "me"
  return null
}
