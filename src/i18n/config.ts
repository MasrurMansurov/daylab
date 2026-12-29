import { LOCALE_SETTINGS, locales, type Locale } from "./locales"

export { ALL_LOCALES, englishUntilTranslated, ES_ENABLED, LOCALE_SETTINGS, locales, localesOf, type Locale } from "./locales"
export const defaultLocale: Locale = "en"

/** Remembers the last language the user picked (or that we detected). */
export const LOCALE_COOKIE = "NEXT_LOCALE"

export const localeNames = Object.fromEntries(Object.entries(LOCALE_SETTINGS).map(([l, s]) => [l, s.name])) as Record<Locale, string>

/** BCP 47 tags for Intl formatting. */
export const intlLocale = Object.fromEntries(Object.entries(LOCALE_SETTINGS).map(([l, s]) => [l, s.intl])) as Record<Locale, string>

/** A language the site serves now (Spanish only with its flag on). */
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value)
}

/** Picks the best supported language from an Accept-Language header (es-MX, es-419 → es). */
export function localeFromAcceptLanguage(header: string | null): Locale {
  if (!header) return defaultLocale
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=")
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 }
    })
    .sort((a, b) => b.q - a.q)
  for (const { lang } of ranked) if (isLocale(lang)) return lang
  return defaultLocale
}

/** "/ru/dashboard" → { locale: "ru", path: "/dashboard" } */
export function splitLocale(pathname: string): { locale: Locale | null; path: string } {
  const [, first, ...rest] = pathname.split("/")
  if (isLocale(first)) return { locale: first, path: `/${rest.join("/")}` }
  return { locale: null, path: pathname }
}

export function localizePath(locale: Locale, path: string): string {
  if (!path.startsWith("/")) return path // external or relative
  if (path === "/") return `/${locale}`
  // the root with a query or hash: "/?home" → "/en?home", not "/en/?home"
  if (path.startsWith("/?") || path.startsWith("/#")) return `/${locale}${path.slice(1)}`
  return `/${locale}${path}`
}

/** The served languages as one regex group (en|ru now, plus es with its flag on): runtime patterns follow the flag. */
export const localePattern = () => `(${locales.join("|")})`
