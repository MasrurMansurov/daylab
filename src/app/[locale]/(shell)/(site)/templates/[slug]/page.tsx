import { BRAND_NAME } from "@/lib/brand"
import type { Metadata } from "next"
import { CheckIcon, ChevronRightIcon, LightbulbIcon } from "lucide-react"
import { notFound } from "next/navigation"

import { JsonLd } from "@/components/json-ld"
import { Link } from "@/components/link"
import { Button } from "@/components/ui/button"
import { ARTICLES, guidesIn } from "@/content/articles"
import { GUIDE_EXPERIMENTS, GUIDE_PAGE_COPY, GUIDE_SLUGS, GUIDES, IF_THEN_SOURCE, slugToKey } from "@/content/habit-guides"
import { getT } from "@/i18n/server"
import { anyProtocol } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"
import { indexableMetadata, SITE_URL } from "@/lib/seo"
import { HABIT_TEMPLATES } from "@/lib/templates"
import { BackLink } from "@/components/shell/back-link"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return Object.values(GUIDE_SLUGS).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const key = slugToKey(slug)
  const { locale } = await getT()
  if (!key) return {}
  const g = GUIDES[key][locale]
  return { title: { absolute: g.metaTitle }, description: g.metaDescription, ...indexableMetadata(locale, `/templates/${slug}`) }
}

/** One habit guide: why, when (if-then), the mini version, steps, mistakes — and a way into the app. */
export default async function GuidePage({ params }: Props) {
  const { slug } = await params
  const key = slugToKey(slug)
  if (!key) notFound()
  const { locale, t } = await getT()
  const g = GUIDES[key][locale]
  const tpl = HABIT_TEMPLATES.find((x) => x.key === key)!
  const Icon = tpl.icon
  const others = HABIT_TEMPLATES.filter((x) => x.key !== key)
  const copy = GUIDE_PAGE_COPY[locale]
  const experiments = (GUIDE_EXPERIMENTS[key] ?? []).map((s) => anyProtocol(s)).filter((p) => p !== null)

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: BRAND_NAME, item: `${SITE_URL}/${locale}` },
            { "@type": "ListItem", position: 2, name: t.guides.breadcrumbs, item: `${SITE_URL}/${locale}/templates` },
            { "@type": "ListItem", position: 3, name: g.title, item: `${SITE_URL}/${locale}/templates/${slug}` },
          ],
        }}
      />
      <main id="main" className="flex-1">
        <article className="shell-container grid gap-10 pt-6 pb-12 md:pt-10 *:max-w-3xl">
          <header className="grid gap-4">
            <BackLink from="/templates/" />
            <nav aria-label={t.guides.breadcrumbs} className="flex items-center gap-1 text-sm text-muted-foreground">
              <Link href="/templates" className="hover:text-foreground hover:underline">
                {t.guides.breadcrumbs}
              </Link>
              <ChevronRightIcon className="size-3.5" aria-hidden />
              <span aria-current="page" className="text-foreground">
                {g.title}
              </span>
            </nav>
            <h1 className="flex items-center gap-3 text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                <Icon className="size-5 text-muted-foreground" aria-hidden />
              </span>
              {g.title}
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground">{g.intro}</p>
            <p className="text-sm">
              <span className="text-muted-foreground">{t.guides.frequency}:</span> <span className="font-medium">{g.frequency}</span>
            </p>
          </header>

          <section className="grid gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{t.guides.cuesTitle}</h2>
            <p className="text-sm text-muted-foreground">
              {t.guides.cuesLead}{" "}
              <a href={IF_THEN_SOURCE} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-foreground">
                {copy.cuesSource}
              </a>
            </p>
            <ul className="grid gap-2">
              {g.cues.map((cue) => (
                <li key={cue} className="flex gap-2.5 rounded-lg border px-4 py-3 text-sm">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-done" aria-hidden /> {cue}
                </li>
              ))}
            </ul>
          </section>

          <section className="grid gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{t.guides.miniTitle}</h2>
            <p className="leading-relaxed text-muted-foreground">{g.mini}</p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{t.guides.stepsTitle}</h2>
            <p className="text-sm text-muted-foreground">{t.guides.stepsLead}</p>
            <ol className="grid gap-2">
              {g.steps.map((step, i) => (
                <li key={step} className="flex items-center gap-3 text-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </section>

          <section className="grid gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{t.guides.pitfallsTitle}</h2>
            <ul className="grid gap-3">
              {g.pitfalls.map((p) => (
                <li key={p.t} className="flex gap-3">
                  <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  <span>
                    <span className="font-medium">{p.t}.</span> <span className="text-muted-foreground">{p.d}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {experiments.length > 0 && (
            <section className="grid gap-3">
              <h2 className="text-xl font-semibold tracking-tight">{copy.testTitle}</h2>
              <p className="leading-relaxed text-muted-foreground">{copy.testLead}</p>
              <ul className="grid gap-2">
                {experiments.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/lab/${p.slug}`}
                      className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50"
                    >
                      <span className="font-medium text-pretty">{labCopy(t, p).title}</span>
                      <ChevronRightIcon className="row-span-2 size-4 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden />
                      <span className="text-sm text-muted-foreground">
                        {labCopy(t, p).dates} · {t.lab.outcomeName[p.outcome]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {guidesIn(locale) && (
                <p className="text-sm">
                  <Link href={`/guides/${ARTICLES[0].slug}`} className="underline underline-offset-4 hover:text-muted-foreground">
                    {copy.testHow}
                  </Link>
                </p>
              )}
            </section>
          )}

          <section className="grid gap-3 rounded-xl border bg-card p-6">
            <h2 className="text-xl font-semibold tracking-tight">{t.guides.ctaTitle}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{t.guides.ctaText}</p>
            <div className="flex flex-wrap gap-2">
              <Button render={<Link href="/login?signup=1" />}>{t.guides.ctaStart}</Button>
              <Button variant="outline" render={<Link href="/demo" />}>
                {t.guides.ctaDemo}
              </Button>
            </div>
          </section>

          <nav aria-labelledby="more-guides" className="grid gap-3">
            <h2 id="more-guides" className="text-lg font-semibold tracking-tight">
              {t.guides.more}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {others.map((o) => (
                <li key={o.key}>
                  <Link
                    href={`/templates/${GUIDE_SLUGS[o.key]}`}
                    className="inline-flex rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-muted"
                  >
                    {GUIDES[o.key][locale].title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </article>
      </main>
    </>
  )
}
