import type { Locale } from "@/i18n"

import { doesThisHabitWork } from "./does-this-habit-work"

/**
 * Guides (/guides/<slug>): long, hand-written pages, one question each, EN and RU written
 * separately. Every fact comes with a source the author opened; "[n]" in a text points to
 * `sources[n - 1]`. Kept here, not in the dictionaries (they are shared with the experiments).
 */
export type ArticleBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; ordered?: boolean; items: { title: string; text: string }[] }
  | { kind: "table"; head: [string, string]; rows: [string, string][] }
  /** 28 nights in pairs, drawn as the experiment draws them (night cells) */
  | { kind: "nights"; caption: string; usual: string; changed: string }

export type ArticleText = {
  title: string
  metaTitle: string
  metaDescription: string
  lead: string
  sections: { heading: string; blocks: ArticleBlock[] }[]
  tryTitle: string
  tryText: string
  tryPrimary: string
  trySecondary: string
  sourcesTitle: string
  /** "Sources checked …", with the date filled in */
  checked: (date: string) => string
  /** what each source is, in this language */
  sourceNotes: string[]
}

/** A paper is cited as published; the site's own sources read in the page's language. */
export type ArticleSource = { cite: string | Record<Locale, string>; url: string }

export const citeOf = (s: ArticleSource, locale: Locale) => (typeof s.cite === "string" ? s.cite : s.cite[locale])

export type Article = {
  slug: string
  /** the day the sources were last checked (and the page last changed) */
  updated: string
  author: { name: string; url: string }
  sources: ArticleSource[]
  /** where the page leads in the product */
  tryPrimaryHref: string
  trySecondaryHref: string
} & Record<Locale, ArticleText>

export const ARTICLES: Article[] = [doesThisHabitWork]

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug) ?? null
