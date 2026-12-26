import type { Metadata } from "next"
import { Suspense, type ReactNode } from "react"

import { AttributionSave } from "@/components/attribution"
import { DayStartFromServer } from "@/components/day-start-server"
import { GuestGate } from "@/components/guest-gate"
import { InviteClaim } from "@/components/invite-claim"
import { PushSync } from "@/components/push-sync"
import { NOINDEX } from "@/lib/seo"

/** The signed-in app is personal: never in search results (robots.txt also covers the main routes). */
export const metadata: Metadata = { robots: NOINDEX }

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* the frame is the (shell) layout; the links of the old footer are in Profile */}
      <main id="main" className="shell-container flex-1 pt-6 pb-10 md:pt-10 md:pb-16">
        <Suspense fallback={null}>
          <GuestGate />
        </Suspense>
        {children}
      </main>
      <PushSync />
      <AttributionSave />
      <InviteClaim />
      <Suspense fallback={null}>
        <DayStartFromServer />
      </Suspense>
    </>
  )
}
