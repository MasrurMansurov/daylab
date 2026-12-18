import type { Metadata } from "next"

import { Logo } from "@/components/logo"
import { getT } from "@/i18n/server"
import { NOINDEX, SITE_URL } from "@/lib/seo"

import { HandoffClient } from "./handoff-client"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.move.title(new URL(SITE_URL).host), robots: NOINDEX }
}

/** The new address receives what the old one packed (src/lib/domain-move.ts). */
export default function HandoffPage() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo />
      <HandoffClient />
    </main>
  )
}
