import type { MetadataRoute } from "next"

import { locales } from "@/i18n"

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"

/**
 * Private app pages (all noindex anyway) — keeps crawlers from spending time on login redirects.
 * The proxy's protected prefixes plus Experiments. Public profiles (/u/…) are noindex, follow and
 * stay crawlable: a blocked page's noindex is never seen.
 */
const APP = ["/dashboard", "/experiments", "/progress", "/habits", "/friends", "/archive", "/settings", "/me", "/wrapped"]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...APP.flatMap((p) => locales.map((l) => `/${l}${p}`)), "/auth/"] },
    sitemap: `${SITE}/sitemap.xml`,
  }
}
