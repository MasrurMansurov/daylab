"use client"

import { ChartNoAxesColumnIcon, CircleCheckBigIcon, CircleUserRoundIcon, FlaskConicalIcon, type LucideIcon } from "lucide-react"
import { usePathname } from "next/navigation"

import { Link } from "@/components/link"
import { splitLocale } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { SECTIONS, sectionOf, type Section } from "@/lib/nav"
import { cn } from "@/lib/utils"

const ICONS: Record<Section, LucideIcon> = {
  today: CircleCheckBigIcon,
  lab: FlaskConicalIcon,
  progress: ChartNoAxesColumnIcon,
  me: CircleUserRoundIcon,
}

/**
 * The one main navigation. In the app's sidebar from 768px (rows: icon + label, the
 * current one on a quiet surface step); on phones a fixed four-tab bar at the bottom.
 * Opaque surfaces, no blur; the current section is marked by ink and weight, never by
 * the coral (that's for check-ins and the experiment).
 *
 * `header`: the older placement as a row in the site header (public pages, signed in).
 */
export function AppNav({ header = false }: { header?: boolean }) {
  const current = sectionOf(splitLocale(usePathname()).path)
  return <AppNavView header={header} current={current} />
}

/** The same navigation before the URL is known (the static shell): nothing marked yet. */
export function AppNavFallback({ header = false }: { header?: boolean }) {
  return <AppNavView header={header} current={null} />
}

function AppNavView({ header, current }: { header: boolean; current: Section | null }) {
  const { t } = useI18n()
  const labels: Record<Section, string> = { today: t.nav.dashboard, lab: t.nav.lab, progress: t.nav.progress, me: t.nav.me }

  return (
    <nav
      data-tabbar
      aria-label={t.nav.main}
      className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:border-t max-md:bg-background max-md:pb-[env(safe-area-inset-bottom)]"
    >
      <ul className={cn("mx-auto grid max-w-md grid-cols-4", header ? "md:flex md:max-w-none md:items-center md:gap-1" : "md:max-w-none md:grid-cols-1 md:gap-0.5")}>
        {SECTIONS.map(({ id, href, phoneOnly }) => {
          const on = current === id
          const Icon = ICONS[id]
          return (
            <li key={id} className={cn(header && phoneOnly && "md:hidden")}>
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-1 pt-2 pb-1.5 text-[11px] transition-colors",
                  // the active bar on top of the tab (phones)
                  "after:absolute after:inset-x-6 after:top-0 after:h-0.5 after:rounded-full",
                  header
                    ? "md:h-14 md:flex-row md:px-3 md:py-0 md:text-sm md:after:inset-x-3 md:after:top-auto md:after:bottom-0"
                    : "md:h-9 md:flex-row md:gap-2.5 md:rounded-lg md:px-2 md:py-0 md:text-sm md:after:hidden",
                  on
                    ? cn("font-semibold text-foreground after:bg-foreground", !header && "md:bg-accent md:font-medium")
                    : cn("font-medium text-muted-foreground hover:text-foreground", !header && "md:hover:bg-accent/60")
                )}
              >
                <Icon className={cn("size-5", header ? "md:hidden" : "md:size-[18px]")} strokeWidth={on ? 2.25 : 1.75} aria-hidden />
                {labels[id]}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
