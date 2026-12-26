import type { Metadata } from "next"
import { Suspense, type ReactNode } from "react"

import { AppShell } from "@/components/app-shell"
import { AttributionSave } from "@/components/attribution"
import { DayStartFromServer } from "@/components/day-start-server"
import { GuestGate } from "@/components/guest-gate"
import { InviteClaim } from "@/components/invite-claim"
import { PushSync } from "@/components/push-sync"
import { SiteFooter } from "@/components/site-footer"
import { NOINDEX } from "@/lib/seo"

/** The signed-in app is personal: never in search results (robots.txt also covers the main routes). */
export const metadata: Metadata = { robots: NOINDEX }

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppShell footer={<SiteFooter variant="compact" />}>
        <Suspense fallback={null}>
          <GuestGate />
        </Suspense>
        {children}
      </AppShell>
      <PushSync />
      <AttributionSave />
      <InviteClaim />
      <Suspense fallback={null}>
        <DayStartFromServer />
      </Suspense>
    </>
  )
}
