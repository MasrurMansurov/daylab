"use client"

import { CheckIcon, LanguagesIcon } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { useTransition } from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { rememberLocale } from "@/app/actions/locale"
import { localeNames, localesOf, localizePath, splitLocale, type Locale } from "@/i18n"
import { useI18n } from "@/i18n/client"

/**
 * Switches the UI language, keeping the current page and query string: a row at the bottom of the
 * sidebar (the icon in the rail, the language's name next to it when the sidebar is open).
 */
export function LanguageSwitcher() {
  const { locale, t } = useI18n()
  const switchTo = useSwitchLocale()
  const here = usePageLocales()

  return (
    <DropdownMenu>
      {/* the name comes from the content — "Language: English" — so it includes the visible name (WCAG 2.5.3) */}
      <DropdownMenuTrigger
        render={<Button variant="ghost" className="h-9 w-full justify-center gap-2.5 border-0 px-0 font-normal text-muted-foreground hover:text-foreground wide:justify-start wide:px-2.5" />}
      >
        <LanguagesIcon aria-hidden className="size-[18px]" />
        <span className="sr-only">{t.nav.language}: </span>
        <span className="sr-only text-sm font-medium wide:not-sr-only">{localeNames[locale]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-40">
        {here.map((l) => (
          <DropdownMenuItem key={l} onClick={() => switchTo(l)} lang={l}>
            {localeNames[l]}
            {l === locale && <CheckIcon className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * The language in the public footer on phones (there is no sidebar there): both names as plain
 * buttons, the current one marked — no menu to load on every public page.
 */
export function LanguageLinks() {
  const { locale, t } = useI18n()
  const switchTo = useSwitchLocale()
  const here = usePageLocales()
  return (
    <div role="group" aria-label={t.nav.language} className="flex items-center gap-4">
      {here.map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={l === locale} onClick={() => switchTo(l)} className={l === locale ? "font-medium text-foreground" : "hover:text-foreground"}>
          {localeNames[l]}
        </button>
      ))}
    </div>
  )
}

/** The languages this page exists in: a page not in Spanish yet (/guides) offers no Spanish. */
export function usePageLocales(): Locale[] {
  return localesOf(splitLocale(usePathname()).path)
}

/** Moves the current page to another language (and remembers it for "/"); shared with Settings → Language. */
export function useSwitchLocale() {
  const { locale } = useI18n()
  const pathname = usePathname()
  const router = useRouter()
  const [, startTransition] = useTransition()
  return (next: Locale) => {
    if (next === locale) return
    void rememberLocale(next) // so "/" opens in this language next time
    // read the query at click time (useSearchParams would need a Suspense boundary in the static shell)
    const target = localizePath(next, splitLocale(pathname).path) + window.location.search
    startTransition(() => router.replace(target, { scroll: false }))
  }
}
