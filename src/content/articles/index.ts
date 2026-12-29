import { localesOf, type Locale } from "@/i18n"

import { coffeeCutOff } from "./coffee-cut-off"
import { openTrackers } from "./open-source-trackers"
import { doesThisHabitWork } from "./does-this-habit-work"

/**
 * Guides (/guides/<slug>): long, hand-written pages, one question each, EN and RU written
 * separately. Every fact comes with a source the author opened; "[n]" in a text points to
 * `sources[n - 1]`. Kept here, not in the dictionaries (they are shared with the experiments).
 */
export type ArticleBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; ordered?: boolean; items: { title: string; text: string }[] }
  /** the first cell of a row names it; the rest are values */
  | { kind: "table"; head: string[]; rows: string[][] }
  /** 28 nights in pairs, drawn as the experiment draws them (night cells) */
  | { kind: "nights"; caption: string; usual: string; changed: string }
  /** one app of a comparison: its facts as label → value, then who it suits and who it doesn't */
  | { kind: "entry"; title: string; facts: [string, string][]; fits: string; notFits: string }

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

/**
 * The languages the guides are written in. Spanish isn't one yet: /es/guides is closed (404, no
 * hreflang, no sitemap, no links) until stage 2c translates them — LOCALE_SETTINGS.es.notYet.
 */
export type ArticleLocale = "en" | "ru"

/** Is /guides open in this language? (the one check: LOCALE_SETTINGS notYet + the build flag) */
export const guidesIn = (locale: Locale): locale is ArticleLocale => localesOf("/guides").includes(locale)

/** A paper is cited as published; the site's own sources read (and link) in the page's language. */
export type ArticleSource = { cite: string | Record<ArticleLocale, string>; url: string | Record<ArticleLocale, string> }

export const citeOf = (s: ArticleSource, locale: ArticleLocale) => (typeof s.cite === "string" ? s.cite : s.cite[locale])
export const urlOf = (s: ArticleSource, locale: ArticleLocale) => (typeof s.url === "string" ? s.url : s.url[locale])

export type Article = {
  slug: string
  /** the day the sources were last checked (and the page last changed) */
  updated: string
  author: { name: string; url: string }
  sources: ArticleSource[]
  /** where the page leads in the product */
  tryPrimaryHref: string
  trySecondaryHref: string
} & Record<ArticleLocale, ArticleText>

export const ARTICLES: Article[] = [doesThisHabitWork, coffeeCutOff, openTrackers]

/** /guides: the list of guides, and the public footer's link to it (words here, not in the dictionaries). */
export const GUIDES_INDEX: Record<ArticleLocale, { title: string; metaTitle: string; metaDescription: string; lead: string; footer: string }> = {
  en: {
    title: "Guides",
    metaTitle: "Guides: Habits, Experiments and What the Studies Say",
    metaDescription: "Long answers to questions about habits: how to test one on yourself and what studies actually measured, with sources for the data.",
    lead: "Long answers to questions about habits. For study data and facts about apps, the sources are given, and you can open them. Written by Masrur Mansurov, who makes Daylab.",
    footer: "Guides",
  },
  ru: {
    title: "Статьи",
    metaTitle: "Статьи о привычках, опытах на себе и исследованиях",
    metaDescription: "Подробные ответы на вопросы о привычках: как проверить привычку на себе и что на самом деле измерили исследования. Для данных указаны источники.",
    lead: "Подробные ответы на вопросы о привычках. Для данных исследований и фактов о приложениях указаны источники, их можно открыть. Пишет Масрур Мансуров, автор Daylab.",
    footer: "Статьи",
  },
}

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug) ?? null
