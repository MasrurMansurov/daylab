/**
 * The languages of Daylab, one row each: everything that differs by language lives here, not in
 * `locale === "ru"` checks around the code. English is the default (and x-default in search).
 *
 * Spanish is behind a build flag (NEXT_PUBLIC_LOCALE_ES=1), off by default: with it off the site is
 * exactly English + Russian — the same addresses, sitemap, hreflang and robots, no Spanish in the
 * switcher, and a Spanish browser gets English. Its texts are English until stage 2c translates
 * them (docs/i18n-es/plan.md).
 */
export type LocaleSettings = {
  /** the language's own name, in the switcher */
  name: string
  /** BCP 47 tag for Intl: dates, numbers, plurals */
  intl: string
  /** Open Graph og:locale */
  og: string
  /** one-letter weekdays where they're unambiguous; Russian needs two (В = вторник or воскресенье) */
  weekday: "narrow" | "short"
  /** extra typesetting (no-break spaces after short words): only Russian has rules */
  typography: "ru" | null
  /** sections not yet in this language: no pages, no hreflang, no sitemap, no links to them */
  notYet: readonly string[]
}

export const LOCALE_SETTINGS = {
  en: { name: "English", intl: "en-US", og: "en_US", weekday: "narrow", typography: null, notYet: [] },
  ru: { name: "Русский", intl: "ru-RU", og: "ru_RU", weekday: "short", typography: "ru", notYet: [] },
  // the founder, 29 Dec 2026: es (not es-419, which Google's hreflang doesn't take); es-MX, es-419
  // and every other es-* browser goes to /es
  es: { name: "Español", intl: "es", og: "es_ES", weekday: "narrow", typography: null, notYet: ["/guides"] },
} as const satisfies Record<string, LocaleSettings>

/** Every language the code knows (types, content tables, static route patterns). */
export type Locale = keyof typeof LOCALE_SETTINGS
export const ALL_LOCALES = Object.keys(LOCALE_SETTINGS) as Locale[]

/** Spanish on? A build-time flag; read once. */
export const ES_ENABLED = process.env.NEXT_PUBLIC_LOCALE_ES === "1"

/** The languages the site serves now (routes, switcher, sitemap, hreflang, the browser's choice). */
export const locales: readonly Locale[] = ES_ENABLED ? ALL_LOCALES : ALL_LOCALES.filter((l) => l !== "es")

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`)

/** The languages a page exists in ("" or "/" = the landing): served ones, minus those it isn't in yet. */
export function localesOf(path: string): Locale[] {
  return locales.filter((l) => !LOCALE_SETTINGS[l].notYet.some((p) => under(path || "/", p)))
}

/**
 * Content that isn't translated yet: the English text stands in for Spanish so the site builds
 * and tests run (stage 2a). Stage 2c replaces every call with the real Spanish.
 */
export function englishUntilTranslated<T>(texts: { en: T; ru: T }): Record<Locale, T> {
  return { ...texts, es: texts.en }
}
