import { BRAND_NAME } from "@/lib/brand"
import type { Metadata } from "next"

import { JsonLd } from "@/components/json-ld"
import { Closing } from "@/components/landing/closing"
import { Rules } from "@/components/landing/rules"
import { HeroLab } from "@/components/landing/hero-lab"
import { TodayDemo } from "@/components/landing/today-demo"
import { Link } from "@/components/link"
import { ChevronRightIcon } from "lucide-react"
import { ROLLING_PROTOCOLS } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"
import { StartButton } from "@/components/start-button"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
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
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: BRAND_NAME, inLanguage: ["en", "ru"] },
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

export default async function Home() {
  const { locale, t } = await getT()
  return (
    <>
      <JsonLd data={landingJsonLd(locale, t.meta.description)} />
      <SiteHeader />
      <main id="main" className="flex-1">
        <section className="mx-auto grid max-w-6xl gap-12 px-4 pt-14 pb-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:items-center md:gap-16 md:px-8 md:pt-24 md:pb-28">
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
          <HeroLab t={t} locale={locale} />
        </section>

        <section aria-labelledby="how-title" className="border-t">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:px-8">
            <h2 id="how-title" className="max-w-2xl text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-3xl">
              {typo(locale, t.home.howTitle)}
            </h2>
            {/* a real sequence: the numbers are the order of an experiment */}
            <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
              {t.home.how.map((step, i) => (
                <li key={step.title} className="grid content-start gap-2">
                  <span className="text-sm text-muted-foreground tabular-nums">{i + 1}</span>
                  <h3 className="text-lg font-semibold tracking-tight text-balance">{typo(locale, step.title)}</h3>
                  <p className="leading-relaxed text-pretty text-muted-foreground">{typo(locale, step.text)}</p>
                </li>
              ))}
            </ol>
            <div className="grid max-w-3xl gap-2 rounded-xl border bg-card p-5 md:p-6">
              <h3 className="font-semibold">{t.lab.honestTitle}</h3>
              <p className="leading-relaxed text-pretty text-muted-foreground">{typo(locale, t.lab.honest)}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="test-title" className="border-t">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-20 md:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 id="test-title" className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
                {t.home.testTitle}
              </h2>
              <Link href="/lab" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {t.home.allExperiments}
              </Link>
            </div>
            <ul className="grid divide-y overflow-hidden rounded-xl border bg-card md:grid-cols-2 md:divide-y-0">
              {ROLLING_PROTOCOLS.map((p, i) => {
                const c = labCopy(t, p)
                return (
                  <li key={p.slug} className={i > 0 ? "md:border-t" : undefined}>
                    <Link href={`/lab/${p.slug}`} className="group grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-muted/50">
                      <span className="font-medium text-pretty">{c.title}</span>
                      <ChevronRightIcon className="row-span-2 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                      <span className="text-sm text-muted-foreground">
                        {t.experiments.nights(p.seasonDays)} · {t.lab.outcomeName[p.outcome]}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        <section aria-labelledby="tracker-title" className="border-t">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-16 md:px-8">
            <div className="grid content-center gap-4">
              <h2 id="tracker-title" className="text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-3xl">
                {typo(locale, t.home.trackerTitle)}
              </h2>
              <p className="text-lg leading-relaxed text-pretty text-muted-foreground">{typo(locale, t.home.trackerLead)}</p>
              <ul className="grid gap-4 pt-2">
                {[t.landing.scenes.freeze, t.landing.scenes.mini].map((scene) => (
                  <li key={scene.title} className="grid gap-1">
                    <h3 className="font-medium">{typo(locale, scene.title)}</h3>
                    <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{typo(locale, scene.text)}</p>
                  </li>
                ))}
              </ul>
            </div>
            {/* the product itself, live: tap to check off (the server renders the same first frame) */}
            <TodayDemo />
          </div>
        </section>

        <section aria-labelledby="rules-title" className="border-t">
          <Rules locale={locale} />
        </section>

        <section aria-labelledby="faq-title" className="border-t">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-20 md:px-8">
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
      <SiteFooter />
    </>
  )
}
