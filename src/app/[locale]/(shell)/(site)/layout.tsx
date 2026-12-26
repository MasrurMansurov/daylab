import type { ReactNode } from "react"

import { Logo } from "@/components/logo"
import { SiteFooter } from "@/components/site-footer"

/**
 * The public pages inside the shell: on phones the logo at the top of the page (it scrolls away
 * with it — no bar), each page's own <main>, then the footer.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="shell-container pt-4 md:hidden print:hidden">
        {/* no prefetch: "/" is the Home tab's, and from the landing it would load the page it is on */}
        <Logo prefetch={false} />
      </div>
      {children}
      <SiteFooter />
    </>
  )
}
