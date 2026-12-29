import type { Metadata } from "next"
import { ChevronRightIcon } from "lucide-react"
import { notFound } from "next/navigation"

import { Link } from "@/components/link"
import { ARTICLES, GUIDES_INDEX, guidesIn } from "@/content/articles"
import { getT } from "@/i18n/server"
import { indexableMetadata } from "@/lib/seo"
import { typo } from "@/lib/typography"

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT()
  if (!guidesIn(locale)) return {}
  const g = GUIDES_INDEX[locale]
  return { title: g.metaTitle, description: g.metaDescription, ...indexableMetadata(locale, "/guides") }
}

/** Every guide: its question and the one-line answer of its search snippet. */
export default async function GuidesPage() {
  const { locale } = await getT()
  // not in every language yet (Spanish: stage 2c) — 404 there, like any page that doesn't exist
  if (!guidesIn(locale)) notFound()
  const g = GUIDES_INDEX[locale]
  return (
    <main id="main" className="shell-container grid flex-1 content-start gap-8 pt-6 pb-10 sm:pb-14 md:pt-10 *:max-w-2xl">
      <header className="grid gap-3">
        <h1 className="text-3xl leading-tight font-semibold text-balance sm:text-4xl">{g.title}</h1>
        <p className="max-w-prose text-pretty">{typo(locale, g.lead)}</p>
      </header>
      <ul className="grid gap-3">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Link
              href={`/guides/${a.slug}`}
              className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50"
            >
              <span className="font-medium text-pretty">{typo(locale, a[locale].title)}</span>
              <ChevronRightIcon className="row-span-2 size-4 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden />
              <span className="text-sm text-pretty text-muted-foreground">{typo(locale, a[locale].metaDescription)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
