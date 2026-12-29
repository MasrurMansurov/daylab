import { Suspense } from "react"

import { BRAND_NAME } from "@/lib/brand"
import { LanguageLinks } from "@/components/language-switcher"
import { Link } from "@/components/link"
import { GUIDES_INDEX, guidesIn } from "@/content/articles"
import { LogoMark } from "@/components/logo"
import { getT } from "@/i18n/server"
import { REPO_URL } from "@/lib/seo"

const GITHUB = REPO_URL

/**
 * The footer of the public pages: the product pages, then the fine print. (Inside the app there is
 * none: its links are in Profile.) On phones it also holds the language — a visitor has no Settings,
 * and the sidebar that has it on wider screens isn't there.
 */
export async function SiteFooter() {
  const { locale, t } = await getT()
  const link = "hover:text-foreground"
  return (
    <footer className="border-t py-8 print:hidden">
      <div className="shell-container grid gap-4 text-xs text-muted-foreground sm:grid-cols-[auto_1fr] sm:items-start sm:gap-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" prefetch={false} className="flex items-center gap-2 hover:text-foreground">
            <LogoMark size={18} /> {BRAND_NAME}
          </Link>
          <div className="md:hidden">
            {/* reads the current URL (usePathname) → outside the static page */}
            <Suspense fallback={<div className="h-8 w-32" />}>
              <LanguageLinks />
            </Suspense>
          </div>
        </div>
        <nav aria-label={t.nav.site} className="grid gap-2 sm:justify-items-end">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/demo" className={link}>
              {t.demoPage.link}
            </Link>
            <Link href="/templates" className={link}>
              {t.guides.link}
            </Link>
            {/* only where the guides exist (not in Spanish yet) */}
            {guidesIn(locale) && (
              <Link href="/guides" className={link}>
                {GUIDES_INDEX[locale].footer}
              </Link>
            )}
            <Link href="/habit-tracker-printable" className={link}>
              {t.printable.link}
            </Link>
            <Link href="/year-in-pixels" className={link}>
              {t.pixels.link}
            </Link>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacy" className={link}>
              {t.legal.privacy}
            </Link>
            <Link href="/terms" className={link}>
              {t.legal.terms}
            </Link>
            <a href={GITHUB} target="_blank" rel="noreferrer" className={link}>
              GitHub
            </a>
          </div>
        </nav>
      </div>
    </footer>
  )
}
