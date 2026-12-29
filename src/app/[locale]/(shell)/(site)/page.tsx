import { BRAND_NAME } from "@/lib/brand"
import type { Metadata } from "next"
import { Suspense } from "react"

import { JsonLd } from "@/components/json-ld"
import { Closing } from "@/components/landing/closing"
import { HeroLab } from "@/components/landing/hero-lab"
import { TodayDemo } from "@/components/landing/today-demo"
import { Link } from "@/components/link"
import { ChevronRightIcon } from "lucide-react"
import { PHONE_NIGHT, ROLLING_PROTOCOLS } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"
import { getToday } from "@/lib/data"
import { localesOf, type Dictionary } from "@/i18n"
import { StartButton } from "@/components/start-button"
import { Button } from "@/components/ui/button"
import { getT } from "@/i18n/server"
import { AUTHOR, indexableMetadata, SITE_URL } from "@/lib/seo"
import { typo } from "@/lib/typography"


export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getT()
  return { title: { absolute: t.meta.title }, description: t.meta.description, ...indexableMetadata(locale, "") }
}

/** Who and what this site is, for search engines (no invented ratings — WebApplication with a free offer). */
function landingJsonLd(locale: string, description: string) {
  const url = `${SITE_URL}/${locale}`
  const author = { "@type": "Person", name: "Masrur Mansurov", url: AUTHOR.github, sameAs: [AUTHOR.linkedin, AUTHOR.github] }
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: BRAND_NAME, inLanguage: [...localesOf("")] },
      {
        "@type": "WebApplication",
        "@id": `${SITE_URL}/#app`,
        name: BRAND_NAME,
        url,
        description,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web, Android, iOS, Windows, macOS, Linux",
        browserRequirements: "Requires JavaScript. Installable as a PWA.",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        inLanguage: locale,
        author,
        sameAs: ["https://github.com/MasrurMansurov/daylab"],
      },
    ],
  }
}

const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)

export default async function Home() {
  const { locale, t } = await getT()
  return (
    <>
      <JsonLd data={landingJsonLd(locale, t.meta.description)} />
      <main id="main" className="@container flex-1">
        {/* two columns only when the page itself is wide enough (the sidebar takes 4–15.5rem): container queries, not the viewport */}
        <section className="shell-container grid gap-10 pt-8 pb-10 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] @4xl:items-center @4xl:gap-16 md:pt-24 md:pb-28">
          <div className="grid content-center gap-6">
            {/* no entrance animation on the hero text: it is the LCP element and must paint immediately */}
            <h1 className="text-[2rem] leading-[1.1] font-semibold tracking-[-0.025em] text-balance sm:text-[3.25rem]">{typo(locale, t.home.title)}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">{typo(locale, t.home.lead)}</p>
            {/* starting is the low-commitment step, so it leads; the account is the second choice */}
            <div className="flex flex-wrap items-center gap-3">
              <StartButton />
              <Button size="lg" variant="outline" className="h-12 px-5" render={<Link href="/login?signup=1" />}>
                {t.landing.createAccount}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">{t.landing.badge}</p>
          </div>
          {/* stacked under the text (a narrow page, or the sidebar open at 1024px), the example keeps a card's width */}
          <div className="w-full max-w-xl @4xl:max-w-none">
            <HeroLab t={t} locale={locale} />
          </div>
        </section>

        {/* how an experiment works, in three sentences, and what can be tested — one section */}
        <section aria-labelledby="how-title" className="border-t">
          <div className="shell-container grid gap-6 py-8 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] @4xl:gap-16 md:py-20">
            <div className="grid content-start gap-5">
              <h2 id="how-title" className="text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-3xl">
                {typo(locale, t.home.howTitle)}
              </h2>
              {/* a real sequence: the numbers are the order of an experiment */}
              <ol className="grid gap-3">
                {t.home.how.map((step, i) => (
                  <li key={step} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-relaxed text-pretty">
                    <span className="text-muted-foreground tabular-nums">{i + 1}</span>
                    <span>{typo(locale, step)}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="grid content-start gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h3 className="font-semibold">{t.home.testTitle}</h3>
                <Link href="/lab" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                  {t.home.allExperiments}
                </Link>
              </div>
              <ul className="grid divide-y overflow-hidden rounded-xl border bg-card">
                {/* below the first screen, so streaming it in moves nothing in view */}
                <Suspense fallback={null}>
                  <JanuaryRow t={t} />
                </Suspense>
                {ROLLING_PROTOCOLS.map((p) => (
                  <TestRow key={p.slug} href={`/lab/${p.slug}`} name={upperFirst(labCopy(t, p).nightB)} note={t.lab.outcomeName[p.outcome]} />
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="tracker-title" className="border-t">
          <div className="shell-container grid gap-6 py-8 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @4xl:items-center @4xl:gap-16 md:py-20">
            <div className="grid content-center gap-4">
              <h2 id="tracker-title" className="text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-3xl">
                {typo(locale, t.home.trackerTitle)}
              </h2>
              {/* the one place the freeze is explained */}
              <p className="leading-relaxed text-pretty text-muted-foreground md:text-lg">{typo(locale, t.home.trackerLead)}</p>
            </div>
            {/* the product itself, live: tap to check off (the server renders the same first frame) */}
            <TodayDemo />
          </div>
        </section>

        <section aria-labelledby="faq-title" className="border-t">
          <div className="shell-container grid gap-5 py-8 md:py-20">
            <h2 id="faq-title" className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl">
              {typo(locale, t.landing.faqTitle)}
            </h2>
            <div className="max-w-3xl divide-y rounded-xl border bg-card">
              {t.landing.faq.map(({ q, a }) => (
                <details key={q} className="group px-4 py-3 open:pb-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                    {typo(locale, q)}
                    <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{typo(locale, a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="closing-title" className="border-t">
          <Closing locale={locale} />
        </section>
      </main>
    </>
  )
}

function TestRow({ href, name, note }: { href: string; name: string; note: string }) {
  return (
    <li>
      <Link href={href} className="group flex min-h-12 items-center justify-between gap-4 px-4 py-2.5 transition-colors hover:bg-muted/50">
        <span className="min-w-0 text-pretty">
          <span className="font-medium">{name}</span>
          <span className="text-sm text-muted-foreground"> · {note}</span>
        </span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </li>
  )
}

/**
 * The January pilot while one can still join, by the same "today" and the same rule as its
 * page (lab/[slug] and actions/lab.ts): after the last day to join the row is gone by itself.
 */
async function JanuaryRow({ t }: { t: Dictionary }) {
  const { today } = await getToday()
  if (today > PHONE_NIGHT.joinUntil) return null
  return <TestRow href={`/lab/${PHONE_NIGHT.slug}`} name={t.home.january.name} note={t.home.january.until} />
}
