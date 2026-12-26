import type { ReactNode } from "react"

import { SiteShell } from "@/components/shell/site-shell"

/**
 * One frame for the app and the public pages (components/shell). A layout, not a wrapper in each
 * page: it stays mounted while you move between pages, so the menu never reloads or jumps.
 * /login, /confirm, /reset and /start live outside it: no menu there, only the logo.
 */
export default function ShellLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>
}
