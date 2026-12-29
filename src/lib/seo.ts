import { BRAND_NAME } from "./brand"
import type { Metadata } from "next"

import { ARTICLES } from "@/content/articles"
import { GUIDE_SLUGS } from "@/content/habit-guides"
import { LOCALE_SETTINGS, localesOf, type Locale } from "@/i18n"

import { ALL_PROTOCOLS } from "./lab"
import { OPEN_CHALLENGE } from "./open-challenge"

/** Absolute site origin (production: NEXT_PUBLIC_SITE_URL). Moving to a custom domain = changing this one value. */
/** The public source code (MIT). */
export const REPO_URL = "https://github.com/MasrurMansurov/daylab"

/** The maker (JSON-LD Person, the note at the end of the landing page). */
export const AUTHOR = {
  linkedin: "https://www.linkedin.com/in/masrur-mansurov/",
  github: "https://github.com/MasrurMansurov",
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "")

/** Public pages that search engines should index, without the locale prefix ("" = landing). */
export const INDEXABLE_PATHS = [
  "",
  "/demo",
  "/habit-tracker-printable",
  "/year-in-pixels",
  "/templates",
  ...Object.values(GUIDE_SLUGS).map((slug) => `/templates/${slug}`),
  `/c/${OPEN_CHALLENGE}`,
  "/lab",
  ...ALL_PROTOCOLS.map((p) => `/lab/${p.slug}`),
  "/guides",
  ...ARTICLES.map((a) => `/guides/${a.slug}`),
  "/privacy",
  "/terms",
]

/**
 * The language map of one page: a self canonical, the same page in every
 * language, and x-default. For the landing page x-default is "/", which picks
 * the visitor's language; deeper pages default to English.
 *
 *   alternatesFor("ru", "/templates") → canonical /ru/templates, en/ru/x-default
 */
export function alternatesFor(locale: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: `/${locale}${path}`,
    // the languages this page exists in (with Spanish off, or on /guides: English and Russian only)
    languages: {
      ...Object.fromEntries(localesOf(path).map((l) => [l, `/${l}${path}`])),
      "x-default": path === "" ? "/" : `/en${path}`,
    },
  }
}

/** Open Graph basics for a page (child metadata replaces the parent's openGraph object, so pages spread this). */
export function openGraphFor(locale: Locale, path: string, image = `/${locale}/opengraph-image`): NonNullable<Metadata["openGraph"]> {
  return {
    url: `/${locale}${path}`,
    siteName: BRAND_NAME,
    type: "website",
    locale: LOCALE_SETTINGS[locale].og,
    alternateLocale: localesOf(path)
      .filter((l) => l !== locale)
      .map((l) => LOCALE_SETTINGS[l].og),
    // setting openGraph on a page drops the inherited (and its own file-based) image, so name it
    // explicitly: the default one, or the page's own (profiles pass theirs)
    images: [{ url: image, width: 1200, height: 630, alt: BRAND_NAME }],
  }
}

/** Everything a public, indexable page needs: canonical + hreflang + Open Graph. */
export function indexableMetadata(locale: Locale, path: string, image?: string): Pick<Metadata, "alternates" | "openGraph"> {
  return { alternates: alternatesFor(locale, path), openGraph: openGraphFor(locale, path, image) }
}

/** Pages that must stay out of search (sign-in, the signed-in app, personal links). */
export const NOINDEX: Metadata["robots"] = { index: false, follow: false }

/**
 * Public pages that stay out of search but whose links count: public profiles and the
 * leaderboard (the founder, 29 Dec 2026). A profile is public "to anyone with the link", as the
 * privacy policy says, not to search engines. No canonical or hreflang (they'd contradict the
 * noindex); the link preview stays. Not in robots.txt: a crawler must load the page to see this.
 */
export const NOINDEX_FOLLOW: Metadata["robots"] = { index: false, follow: true }

/** A public page out of search that still shows a link preview when shared. */
export function previewOnlyMetadata(locale: Locale, path: string, image?: string): Pick<Metadata, "robots" | "openGraph"> {
  return { robots: NOINDEX_FOLLOW, openGraph: openGraphFor(locale, path, image) }
}

/** JSON-LD for a <script> tag: escapes "<" so user text can't close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
