"use client"

import { ChartNoAxesColumnIcon, CircleCheckBigIcon, CircleUserRoundIcon, FlaskConicalIcon, HouseIcon, LayoutTemplateIcon, LogInIcon, MonitorPlayIcon, type LucideIcon } from "lucide-react"
import { usePathname } from "next/navigation"
import { useState, useSyncExternalStore } from "react"

import { Link } from "@/components/link"
import { RailTip, RailTooltip } from "@/components/shell/rail-tooltip"
import { splitLocale } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { isSettings, navFor, SECTIONS, signInHref, SITE_SECTIONS, type Role } from "@/lib/nav"
import { cn } from "@/lib/utils"

type Item = {
  key: string
  href: string
  label: string
  icon: LucideIcon
  /** "phone": the current item on phones only (Profile on /settings — wider screens mark Settings' own row) */
  current: boolean | "phone"
  only?: "phone" | "wide"
  /** a visitor's tab: on phones prefetched on touch, not on sight (see NavLink) */
  onIntent?: boolean
}

/**
 * The one main navigation (lib/nav.ts decides which menu and which item is current): rows with
 * labels in the sidebar from 1024px, icons with tooltips in the narrow rail, a fixed tab bar at the
 * bottom on phones. Opaque surfaces, no blur; the current item is marked by ink and weight, never
 * by the coral (that's for check-ins and the experiment).
 */
export function ShellNav({ role }: { role: Role }) {
  const { t, locale } = useI18n()
  const path = splitLocale(usePathname()).path
  const model = navFor(role, path)
  const settings = isSettings(path)
  const items: Item[] =
    model.kind === "app"
      ? SECTIONS.map(({ id, href }) => ({
          key: id,
          href,
          icon: { today: CircleCheckBigIcon, lab: FlaskConicalIcon, progress: ChartNoAxesColumnIcon, me: CircleUserRoundIcon }[id],
          label: { today: t.nav.dashboard, lab: t.nav.lab, progress: t.nav.progress, me: t.nav.me }[id],
          current: model.current === id && (settings && id === "me" ? ("phone" as const) : true),
        }))
      : [
          ...SITE_SECTIONS.map(({ id, href, wide }) => ({
            key: id,
            href,
            icon: { home: HouseIcon, lab: FlaskConicalIcon, demo: MonitorPlayIcon, templates: LayoutTemplateIcon }[id],
            label: { home: t.nav.home, lab: t.nav.lab, demo: t.nav.demo, templates: t.nav.templates }[id],
            current: model.current === id,
            only: wide ? ("wide" as const) : undefined,
            onIntent: true,
          })),
          // phones: the way in is the fourth tab (the sidebar has it at the bottom)
          model.guest
            ? { key: "habits", href: "/dashboard", icon: CircleCheckBigIcon, label: t.nav.backToHabitsShort, current: false, only: "phone" as const, onIntent: true }
            : { key: "signin", href: signInHref(locale, path), icon: LogInIcon, label: t.nav.signIn, current: false, only: "phone" as const, onIntent: true },
        ]
  return (
    <nav data-tabbar aria-label={t.nav.main} className={NAV}>
      <ul className={LIST}>
        {items.map((item) => (
          <li key={item.key} className={cn(item.only === "phone" && "md:hidden", item.only === "wide" && "max-md:hidden")}>
            <NavLink item={item} />
          </li>
        ))}
      </ul>
      {/* the rail and the folded sidebar show icons only: the name on hover and on keyboard focus */}
      <RailTooltip />
    </nav>
  )
}

function NavLink({ item }: { item: Item }) {
  const { icon: Icon, current } = item
  // A visitor's tab bar is always in view, so the default (prefetch on sight) loaded every tab's page
  // on every public page — measurable main-thread work on a phone (TBT). On phones those tabs prefetch
  // when touched or focused instead; the sidebar (wider screens) and the app's menu keep the default.
  // The current item never prefetches: it would load the page one is on (and, through the frame's
  // route groups, each of its layouts again). The logos skip it for the same reason (site-shell).
  const phone = usePhone()
  const [intent, setIntent] = useState(false)
  const lazy = item.onIntent && phone && !intent
  const prefetch = current || lazy ? false : null
  // the look follows the screen in CSS (no jump); the attribute follows it once the width is known
  const marked = current === true || (current === "phone" && phone)
  return (
    <RailTip
      label={item.label}
      render={
        <Link
          href={item.href}
          prefetch={prefetch}
          onPointerDown={lazy ? () => setIntent(true) : undefined}
          onFocus={lazy ? () => setIntent(true) : undefined}
          aria-current={marked ? "page" : undefined}
          className={cn(
            ROW,
            current === true
              ? "font-semibold text-foreground after:bg-foreground md:bg-accent md:font-medium"
              : current === "phone"
                ? "font-semibold text-foreground after:bg-foreground md:font-medium md:text-muted-foreground md:hover:bg-accent/60 md:hover:text-foreground"
                : "font-medium text-muted-foreground hover:text-foreground md:hover:bg-accent/60",
          )}
        />
      }
    >
      <Icon className={cn("size-5 shrink-0 md:size-[18px]", current === "phone" && "md:[stroke-width:1.75]")} strokeWidth={current ? 2.25 : 1.75} aria-hidden />
      <span className="md:sr-only wide:not-sr-only">{item.label}</span>
    </RailTip>
  )
}

const PHONE = "(width < 48rem)"
const subscribePhone = (onChange: () => void) => {
  const mq = window.matchMedia(PHONE)
  mq.addEventListener("change", onChange)
  return () => mq.removeEventListener("change", onChange)
}
/** Below md (the tab bar). The server (and hydration) assume a phone: no prefetch until known. */
function usePhone() {
  return useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE).matches, () => true)
}

/** The same frame before the session is known (the static shell): no labels, so no menu flashes. */
export function ShellNavFallback() {
  return (
    <div aria-hidden className={NAV}>
      <ul className={LIST}>
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className={ROW}>
            <span className="size-5 rounded-md bg-muted md:size-[18px]" />
            <span className="h-2.5 w-10 rounded bg-muted md:hidden wide:block wide:w-20" />
          </li>
        ))}
      </ul>
    </div>
  )
}

const NAV = cn(
  "print:hidden",
  // phones: a tab bar pinned to the bottom, clear of the home indicator and the notch; gone while typing
  "max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:border-t max-md:bg-background",
  "max-md:pr-[env(safe-area-inset-right)] max-md:pb-[env(safe-area-inset-bottom)] max-md:pl-[env(safe-area-inset-left)] max-md:keyboard:hidden",
)
const LIST = "mx-auto grid max-w-md grid-cols-4 md:max-w-none md:grid-cols-1 md:gap-0.5"
const ROW = cn(
  "relative flex flex-col items-center gap-1 pt-2 pb-1.5 text-[11px] transition-colors",
  // the active bar on top of a tab (phones)
  "after:absolute after:inset-x-6 after:top-0 after:h-0.5 after:rounded-full",
  // the rail: a square icon button; the sidebar: icon + label
  "md:h-9 md:flex-row md:justify-center md:gap-2.5 md:rounded-lg md:p-0 md:text-sm md:after:hidden wide:justify-start wide:px-2.5",
)
