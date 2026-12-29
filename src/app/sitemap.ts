import type { MetadataRoute } from "next"

import { LEGAL_UPDATED } from "@/content/legal"
import { localesOf } from "@/i18n"
import { alternatesFor, INDEXABLE_PATHS, SITE_URL } from "@/lib/seo"

const absolute = (path: string) => `${SITE_URL}${path}`

/**
 * Only pages worth finding in search, each in every language, with the same
 * canonical + hreflang map the pages declare in their <head> (lib/seo.ts).
 * Sign-in, the app, invites and the year recap are noindex and stay out.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  // each page in the languages it exists in (Spanish only with its flag on, and never /guides yet)
  return INDEXABLE_PATHS.flatMap((path) =>
    localesOf(path).map((locale) => {
      const languages = alternatesFor(locale, path)!.languages as Record<string, string>
      return {
        url: absolute(`/${locale}${path}`),
        alternates: { languages: Object.fromEntries(Object.entries(languages).map(([l, p]) => [l, absolute(p)])) },
        ...(path === "/privacy" || path === "/terms" ? { lastModified: LEGAL_UPDATED } : {}),
      }
    })
  )
}
