import type { Metadata } from "next"
import { ChevronRightIcon } from "lucide-react"
import { notFound } from "next/navigation"
import { Fragment, type ReactNode } from "react"

import { JsonLd } from "@/components/json-ld"
import { NightCell } from "@/components/lab/night-cell"
import { Link } from "@/components/link"
import { Button } from "@/components/ui/button"
import { ARTICLES, articleBySlug, citeOf, GUIDES_INDEX, guidesIn, urlOf, type ArticleBlock } from "@/content/articles"
import { formatDay, type Locale } from "@/i18n"
import { getT } from "@/i18n/server"
import { BRAND_NAME } from "@/lib/brand"
import { assignment, ROLLING_PROTOCOLS, seasonFor } from "@/lib/lab"
import { indexableMetadata, SITE_URL } from "@/lib/seo"
import { typo } from "@/lib/typography"
import { cn } from "@/lib/utils"

type Props = { params: Promise<{ slug: string }> }

/**
 * Every guide in every language: Cache Components wants at least one result per language, and
 * where /guides isn't open yet (Spanish) the page itself answers 404 (guidesIn below).
 */
export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const a = articleBySlug(slug)
  const { locale } = await getT()
  if (!a || !guidesIn(locale)) return {}
  const text = a[locale]
  return { title: text.metaTitle, description: text.metaDescription, ...indexableMetadata(locale, `/guides/${slug}`) }
}

/** A guide: one question, answered in the first paragraph, every fact with its source below. */
export default async function GuidePage({ params }: Props) {
  const { slug } = await params
  const a = articleBySlug(slug)
  const { locale } = await getT()
  if (!a || !guidesIn(locale)) notFound()
  const g = a[locale]
  const url = `${SITE_URL}/${locale}/guides/${slug}`
  const checked = formatDay(locale, a.updated, { day: "numeric", month: "long", year: "numeric" })

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Article",
              headline: g.title,
              description: g.metaDescription,
              inLanguage: locale,
              url,
              mainEntityOfPage: url,
              // the same picture as the link preview (lib/seo.ts openGraphFor)
              image: `${SITE_URL}/${locale}/opengraph-image`,
              datePublished: a.updated,
              dateModified: a.updated,
              author: { "@type": "Person", name: a.author.name, url: a.author.url },
              publisher: { "@type": "Organization", name: BRAND_NAME, url: SITE_URL },
              citation: a.sources.map((s) => ({ "@type": "CreativeWork", name: citeOf(s, locale), url: urlOf(s, locale) })),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: BRAND_NAME, item: `${SITE_URL}/${locale}` },
                { "@type": "ListItem", position: 2, name: GUIDES_INDEX[locale].title, item: `${SITE_URL}/${locale}/guides` },
                { "@type": "ListItem", position: 3, name: g.title, item: url },
              ],
            },
          ],
        }}
      />
      <main id="main" className="flex-1">
        <article className="shell-container grid gap-10 pt-6 pb-12 md:pt-10 *:max-w-2xl">
          <header className="grid gap-4">
            <nav aria-label={GUIDES_INDEX[locale].title} className="flex items-center gap-1 text-sm text-muted-foreground">
              <Link href="/guides" className="hover:text-foreground hover:underline">
                {GUIDES_INDEX[locale].title}
              </Link>
              <ChevronRightIcon className="size-3.5" aria-hidden />
            </nav>
            <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">{typo(locale, g.title)}</h1>
            <p className="text-lg leading-relaxed text-pretty">
              <Cited locale={locale} text={g.lead} />
            </p>
            <p className="text-sm text-muted-foreground">{g.checked(checked)}</p>
          </header>

          {g.sections.map((s) => (
            <section key={s.heading} className="grid gap-4">
              <h2 className="text-xl font-semibold tracking-tight text-balance">{typo(locale, s.heading)}</h2>
              {s.blocks.map((b, i) => (
                <Block key={i} block={b} locale={locale} />
              ))}
            </section>
          ))}

          <section className="grid gap-3 rounded-xl border bg-card p-6">
            <h2 className="text-xl font-semibold tracking-tight">{typo(locale, g.tryTitle)}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{typo(locale, g.tryText)}</p>
            <div className="flex flex-wrap gap-2">
              <Button render={<Link href={a.tryPrimaryHref} />}>{g.tryPrimary}</Button>
              <Button variant="outline" render={<Link href={a.trySecondaryHref} />}>
                {g.trySecondary}
              </Button>
            </div>
          </section>

          <section aria-labelledby="sources" className="grid gap-3">
            <h2 id="sources" className="text-lg font-semibold tracking-tight">
              {g.sourcesTitle}
            </h2>
            <ol className="grid gap-3 text-sm">
              {a.sources.map((s, i) => (
                <li key={i} id={`source-${i + 1}`} className="grid grid-cols-[1.5rem_1fr] gap-x-1 scroll-mt-24">
                  <span className="text-muted-foreground tabular-nums">{i + 1}.</span>
                  <span className="grid gap-0.5">
                    <a href={urlOf(s, locale)} target="_blank" rel="noreferrer" className="break-words underline underline-offset-4 hover:text-muted-foreground">
                      {citeOf(s, locale)}
                    </a>
                    <span className="text-muted-foreground">{typo(locale, g.sourceNotes[i])}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </article>
      </main>
    </>
  )
}

/**
 * Text with "[n]" source marks turned into links to the list of sources ("[1][2]" reads "1, 2", never
 * "12"), and "[words](/path)" into a link to another page of the site.
 */
function Cited({ locale, text }: { locale: Locale; text: string }) {
  const parts = text.split(/((?:\[\d+\])+|\[[^\]]+\]\(\/[^)]*\))/)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 0 ? (
          <Fragment key={i}>{typo(locale, part)}</Fragment>
        ) : part.endsWith(")") ? (
          <Link key={i} href={part.slice(part.indexOf("](") + 2, -1)} className="underline underline-offset-4 hover:text-foreground">
            {typo(locale, part.slice(1, part.indexOf("](")))}
          </Link>
        ) : (
          <sup key={i} className="ms-0.5 text-xs">
            {[...part.matchAll(/\[(\d+)\]/g)].map((m, j) => (
              <Fragment key={m[1]}>
                {j > 0 && ", "}
                <a href={`#source-${m[1]}`} className="text-muted-foreground underline underline-offset-2 hover:text-foreground">
                  {m[1]}
                </a>
              </Fragment>
            ))}
          </sup>
        )
      )}
    </>
  )
}

function Block({ block, locale }: { block: ArticleBlock; locale: Locale }): ReactNode {
  switch (block.kind) {
    case "p":
      return (
        <p className="leading-relaxed text-pretty">
          <Cited locale={locale} text={block.text} />
        </p>
      )
    case "list":
      return block.ordered ? (
        <ol className="grid gap-4">
          {block.items.map((item, i) => (
            <li key={item.title} className="grid grid-cols-[1.5rem_1fr] gap-x-3">
              <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">{i + 1}</span>
              <span className="grid gap-1">
                <span className="font-medium">{typo(locale, item.title)}</span>
                <span className="leading-relaxed text-muted-foreground">
                  <Cited locale={locale} text={item.text} />
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <ul className="grid divide-y rounded-xl border">
          {block.items.map((item) => (
            <li key={item.title} className="grid gap-1 px-4 py-3">
              <span className="font-medium">{typo(locale, item.title)}</span>
              <span className="text-sm leading-relaxed text-muted-foreground">
                <Cited locale={locale} text={item.text} />
              </span>
            </li>
          ))}
        </ul>
      )
    case "table": {
      // three columns don't fit a phone: there each row becomes a card, every value under its column's name
      const wide = block.head.length > 2
      const table = (
        <div className={cn("overflow-hidden rounded-xl border", wide && "hidden sm:block")}>
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                {block.head.map((h, i) => (
                  <th key={i} scope="col" className="px-4 py-2.5 align-bottom font-medium">
                    {h && typo(locale, h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {block.rows.map(([label, ...values]) => (
                <tr key={label} className="border-t">
                  <th scope="row" className="px-4 py-2.5 text-left align-top font-normal">
                    {typo(locale, label)}
                  </th>
                  {values.map((v, i) => (
                    <td key={i} className="px-4 py-2.5 align-top tabular-nums">
                      {typo(locale, v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
      if (!wide) return table
      return (
        <>
          {table}
          <dl className="grid divide-y rounded-xl border text-sm sm:hidden">
            {block.rows.map(([label, ...values]) => (
              <div key={label} className="grid gap-2 px-4 py-3">
                <dt className="font-medium">{typo(locale, label)}</dt>
                {values.map((v, i) => (
                  <dd key={i} className="grid gap-0.5">
                    <span className="text-xs text-muted-foreground">{block.head[i + 1]}</span>
                    <span className="tabular-nums">{typo(locale, v)}</span>
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </>
      )
    }
    case "nights":
      return <NightsFigure block={block} locale={locale} />
    case "entry":
      return (
        <div className="grid gap-3 rounded-xl border bg-card p-4 sm:p-5">
          <h3 className="text-lg font-semibold tracking-tight">{block.title}</h3>
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
            {block.facts.map(([label, value]) => (
              <div key={label} className="grid gap-0.5 sm:contents">
                <dt className="text-muted-foreground">{typo(locale, label)}</dt>
                <dd className="text-pretty">
                  <Cited locale={locale} text={value} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-sm leading-relaxed text-pretty">
            <Cited locale={locale} text={block.fits} />
          </p>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
            <Cited locale={locale} text={block.notFits} />
          </p>
        </div>
      )
  }
}

/** 28 nights of one real draw (the same code as every experiment), two nights to a pair. */
function NightsFigure({ block, locale }: { block: Extract<ArticleBlock, { kind: "nights" }>; locale: Locale }) {
  const nights = assignment(seasonFor(ROLLING_PROTOCOLS[0], "2027-02-01"), "guide-4")
  const pairs = Array.from({ length: nights.length / 2 }, (_, i) => nights[i * 2])
  return (
    <figure className="grid gap-3 rounded-xl border bg-card p-4 sm:p-5">
      {/* two rows of seven pairs: two weeks to a row */}
      <div className="grid w-fit grid-cols-7 gap-x-2 gap-y-2 sm:gap-x-3" role="img" aria-label={typo(locale, block.caption)}>
        {pairs.map((c, i) => (
          <span key={i} className="flex gap-0.5 sm:gap-1">
            <NightCell condition={c} className="size-4 sm:size-5" />
            <NightCell condition={c} className="size-4 sm:size-5" />
          </span>
        ))}
      </div>
      <figcaption className="grid gap-2 text-sm text-muted-foreground">
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <NightCell condition="A" className="size-3.5" /> {block.usual}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <NightCell condition="B" className="size-3.5" /> {block.changed}
          </span>
        </span>
        <span className="text-pretty">{typo(locale, block.caption)}</span>
      </figcaption>
    </figure>
  )
}
