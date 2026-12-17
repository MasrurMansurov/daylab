import type { Metadata } from "next"
import { Suspense } from "react"

import { Logo } from "@/components/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { getT } from "@/i18n/server"
import { getCurrentUser } from "@/lib/data"
import { NOINDEX } from "@/lib/seo"

import { ResetForm, ResetExpired } from "./reset-form"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.newPasswordTitle, robots: NOINDEX }
}

/**
 * The link from a "Forgot password?" email lands here (through /auth/callback, which signed
 * the person in). No session — the link was used, expired, or opened in another browser —
 * means there's nothing to change: say so and point back to "Forgot password?".
 */
export default function ResetPage() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo />
      <Suspense fallback={<Skeleton className="h-64 w-full max-w-sm rounded-xl" />}>
        <Reset />
      </Suspense>
    </main>
  )
}

async function Reset() {
  const user = await getCurrentUser()
  return user?.email && !user.isGuest ? <ResetForm email={user.email} /> : <ResetExpired />
}
