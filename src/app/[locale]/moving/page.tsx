import type { Metadata } from "next"

import { Logo } from "@/components/logo"
import { getT } from "@/i18n/server"
import { NOINDEX, SITE_URL } from "@/lib/seo"

import { MovingClient } from "./moving-client"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.move.title(new URL(SITE_URL).host), robots: NOINDEX }
}

/**
 * The old address, for someone who used Daylab there (src/lib/domain-move.ts): every page on it
 * shows this, which carries the session and this browser's storage to the new address.
 */
export default function MovingPage() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo />
      <MovingClient newOrigin={SITE_URL} />
    </main>
  )
}
