import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

import { ServiceWorkerRegister } from "@/components/sw-register"
import type { Metadata, Viewport } from "next"
import { Golos_Text, IBM_Plex_Mono, IBM_Plex_Sans, Wix_Madefor_Display, Wix_Madefor_Text } from "next/font/google"
import { notFound } from "next/navigation"

import { CharacterPref } from "@/components/character-pref"
import { EARLY_TAP_SCRIPT } from "@/lib/early-tap-script"
import { STORAGE_RENAME_SCRIPT } from "@/lib/storage-rename-script"
import { ThemeProvider } from "@/components/theme-provider"
import { AttributionCapture } from "@/components/attribution"
import { DayRollover } from "@/components/day-rollover"
import { ReminderSound } from "@/components/reminder-sound"
import { TimezoneSync } from "@/components/timezone-sync"
import { VisualViewportVars } from "@/components/visual-viewport"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getDictionary, isLocale, locales } from "@/i18n"
import { I18nProvider } from "@/i18n/client"
import { getT } from "@/i18n/server"

import { BRAND_COLORS, BRAND_NAME } from "@/lib/brand"
import { SITE_URL } from "@/lib/seo"
import "../globals.css"

// REDESIGN STEP 1 (temporary): the three brand variants' families, all free with full Cyrillic.
// Once one variant is chosen the other two families go. A: Golos Text alone,
// B: IBM Plex Sans + IBM Plex Mono, C: Wix Madefor Text + Wix Madefor Display.
const golos = Golos_Text({ variable: "--font-golos", subsets: ["latin", "cyrillic"] })
const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin", "cyrillic"], weight: ["400", "500", "600"] })
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin", "cyrillic"], weight: ["400", "500"] })
const wixText = Wix_Madefor_Text({ variable: "--font-wix-text", subsets: ["latin", "cyrillic"] })
const wixDisplay = Wix_Madefor_Display({ variable: "--font-wix-display", subsets: ["latin", "cyrillic"] })
const FONT_VARS = [golos, plexSans, plexMono, wixText, wixDisplay].map((f) => f.variable).join(" ")

/** Prerender every page once per language. */
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getT()
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.meta.title, template: `%s · ${BRAND_NAME}` },
    description: t.meta.description,
    applicationName: BRAND_NAME,
    appleWebApp: { capable: true, title: BRAND_NAME, statusBarStyle: "default" },
    // no alternates here: each public page declares its own canonical + hreflang (lib/seo.ts);
    // a layout-wide map pointed every page's language versions at the landing page
    openGraph: { siteName: BRAND_NAME, type: "website", locale: locale === "ru" ? "ru_RU" : "en_US" },
    twitter: { card: "summary_large_image" },
    // Search Console / Yandex Webmaster ownership (set the tokens in the hosting env)
    verification: {
      ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : {}),
      ...(process.env.NEXT_PUBLIC_YANDEX_VERIFICATION ? { yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION } : {}),
    },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BRAND_COLORS.paper },
    { media: "(prefers-color-scheme: dark)", color: BRAND_COLORS.paperDark },
  ],
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${FONT_VARS} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {/* storage saved under the product's old name moves to "daylab:" before anything reads it */}
        <script dangerouslySetInnerHTML={{ __html: STORAGE_RENAME_SCRIPT }} />
        {/* the companion switched off on this device (Settings): hide it before the first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("daylab:character")==="off")document.documentElement.dataset.character="off"}catch(e){}`,
          }}
        />
        <CharacterPref />
        {/* REDESIGN STEP 1 (temporary): which brand variant to preview (a by default) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var b=localStorage.getItem("daylab:brand-preview");if(b==="b"||b==="c")document.documentElement.dataset.brand=b}catch(e){}`,
          }}
        />
        {/* a tap before the page comes alive is remembered, not lost (see early-tap.tsx) */}
        <script dangerouslySetInnerHTML={{ __html: EARLY_TAP_SCRIPT }} />
        {/* WCAG 2.4.1: the first Tab jumps past the header straight to the page */}
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          {getDictionary(locale).nav.skip}
        </a>
        <I18nProvider locale={locale}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            <TooltipProvider>{children}</TooltipProvider>
            {/* on a phone: above the bottom tab bar, not over it */}
            <Toaster position="bottom-right" mobileOffset={{ bottom: "calc(4.75rem + env(safe-area-inset-bottom))" }} />
            <TimezoneSync />
            <AttributionCapture />
            <DayRollover />
            <ReminderSound />
            <VisualViewportVars />
          </ThemeProvider>
        </I18nProvider>
        <ServiceWorkerRegister />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
