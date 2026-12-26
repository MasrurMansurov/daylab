import type { Metadata } from "next"
import { ChevronRightIcon } from "lucide-react"
import { Suspense } from "react"

import { Link } from "@/components/link"
import { formatDay, type Locale } from "@/i18n"
import { getT } from "@/i18n/server"
import { getLabCatalog } from "@/lib/data"
import { ALL_PROTOCOLS, anyProtocol } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"
import { indexableMetadata } from "@/lib/seo"
import { typo } from "@/lib/typography"

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const { t } = await getT()
  return { title: t.lab.catalogTitle, description: t.lab.catalogMeta, ...indexableMetadata(locale as Locale, "/lab") }
}

/**
 * Lab: every question you can test on yourself, one at a time. Each
 * row is a link to its page, which explains it and lets you join.
 */
export default async function LabCatalog() {
  const { t, locale } = await getT()
  const l = t.lab
  return (
    <>
      <main id="main" className="shell-container grid flex-1 content-start gap-8 pt-6 pb-10 sm:pb-14 md:pt-10 *:max-w-2xl">
        <header className="grid gap-3">
          <h1 className="text-3xl leading-tight font-semibold text-balance sm:text-4xl">{l.catalogTitle}</h1>
          <p className="max-w-prose text-pretty">{typo(locale, l.catalogLead)}</p>
        </header>

        <Suspense fallback={null}>
          <Current locale={locale} />
        </Suspense>

        <ul className="grid gap-3">
          {ALL_PROTOCOLS.map((p) => {
            const c = labCopy(t, p)
            return (
              <li key={p.slug}>
                <Link
                  href={`/lab/${p.slug}`}
                  className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50"
                >
                  <span className="font-medium text-pretty">{c.title}</span>
                  <ChevronRightIcon className="row-span-2 size-4 text-muted-foreground transition group-hover:translate-x-0.5" />
                  <span className="text-sm text-muted-foreground">
                    {c.dates} · {l.outcomeName[p.outcome]}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </main>
    </>
  )
}

/** "You're in X until …": one experiment at a time, so say which. */
async function Current({ locale }: { locale: Locale }) {
  const [catalog, { t }] = await Promise.all([getLabCatalog(), getT()])
  const current = catalog?.current
  const p = current ? anyProtocol(current.slug) : null
  if (!current || !p) return null
  const until = formatDay(locale, current.until, { day: "numeric", month: "long" })
  return (
    <p className="text-sm">
      {typo(locale, t.lab.inNow(labCopy(t, p).short, until))}{" "}
      <Link href={`/lab/${p.slug}`} className="underline underline-offset-4">
        {t.lab.open}
      </Link>
    </p>
  )
}
