import { ChevronLeftIcon } from "lucide-react"
import { Suspense } from "react"

import { Link } from "@/components/link"
import { getT } from "@/i18n/server"
import { getCurrentUser } from "@/lib/data"
import { backOf, roleOf, type Role } from "@/lib/nav"

/**
 * "Back" on a nested page (lib/nav.ts backOf: to its parent). One look, one place: the first thing
 * in the page, above its title. Static (no session, no URL read), so it never jumps.
 */
export async function BackLink({ from, role }: { from: string; role?: Role }) {
  const back = backOf(from, role)
  if (!back) return null
  const { t } = await getT()
  const names = { today: t.nav.dashboard, lab: t.nav.lab, progress: t.nav.progress, me: t.nav.me, home: t.nav.home, demo: t.nav.demo, templates: t.nav.templates }
  return (
    <Link
      href={back.href}
      // the visible "Back" leads the name, the place it goes follows (WCAG 2.5.3)
      aria-label={`${t.nav.back}: ${names[back.to]}`}
      className="-ml-2 inline-flex h-9 w-fit items-center gap-1 rounded-md pr-2.5 pl-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground print:hidden"
    >
      <ChevronLeftIcon className="size-4" aria-hidden />
      {t.nav.back}
    </Link>
  )
}

/**
 * "Back" whose place depends on the reader — an experiment's page: an account goes back to its
 * Experiments, a visitor or a demo guest to the public list. The static shell has the visitor's
 * link; the reader's streams in over it. Same words, same name, same place: only the address can
 * change, so nothing moves.
 */
export function BackLinkByRole({ from }: { from: string }) {
  return (
    <Suspense fallback={<BackLink from={from} />}>
      <ForReader from={from} />
    </Suspense>
  )
}

async function ForReader({ from }: { from: string }) {
  return <BackLink from={from} role={roleOf(await getCurrentUser())} />
}
