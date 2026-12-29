import { ChevronRightIcon } from "lucide-react"
import type { Metadata } from "next"
import { Suspense, type CSSProperties } from "react"

import { GuestSaveHere } from "@/components/guest-save-here"
import { JoinExperimentButton } from "@/components/lab/lab-client"
import { NightCell } from "@/components/lab/night-cell"
import { ResultDots } from "@/components/lab/result-dots"
import { Link } from "@/components/link"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDay, intlLocale, type Locale } from "@/i18n"
import { getT } from "@/i18n/server"
import { getMyExperiments, type MyExperiment } from "@/lib/data"
import { addDays, diffDays, type ISODate } from "@/lib/dates"
import { analyze, anyProtocol, assignment, conditionOn, pairs, PHONE_NIGHT, revealOpen, ROLLING_PROTOCOLS, VERDICT_PER_ARM, type AnyProtocol, type LabResult } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"
import { typo } from "@/lib/typography"

type T = Awaited<ReturnType<typeof getT>>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return { title: t.experiments.title }
}

/**
 * Experiments: the one I'm in now (my nights so far, never the result before it opens),
 * my past experiments with their results, and what comes next. Each experiment's own
 * page (/lab/<slug>) keeps the details, joining and the decision.
 */
export default async function ExperimentsPage() {
  const { t, locale } = await getT()
  const e = t.experiments
  return (
    <div className="grid w-full gap-8">
      <header className="grid max-w-2xl gap-2">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight md:text-[32px]">{e.title}</h1>
        <p className="text-pretty text-muted-foreground">{typo(locale, e.lead)}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <Body t={t} locale={locale} />
      </Suspense>
    </div>
  )
}

async function Body({ t, locale }: { t: T["t"]; locale: Locale }) {
  const e = t.experiments
  const { today, isGuest, current, past, nextFrom } = await getMyExperiments()
  // 1 February after the last rating: the result is open, but a new season can only start the next day
  const from = nextFrom ? formatDay(locale, nextFrom, { day: "numeric", month: "long" }) : null
  const pilotOpen = today <= PHONE_NIGHT.joinUntil && !current && !past.some((x) => x.slug === PHONE_NIGHT.slug)
  const [latest, ...older] = past
  // no experiment yet: the choice comes first — the one taking people now, with one button
  if (!current && !latest) {
    const featured = pilotOpen ? PHONE_NIGHT : ROLLING_PROTOCOLS[0]
    const others = ROLLING_PROTOCOLS.filter((p) => p.slug !== featured.slug)
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start">
        <Featured protocol={featured} isGuest={isGuest} t={t} locale={locale} />
        <section aria-labelledby="next" className="grid gap-3">
          <h2 id="next" className="text-sm font-medium text-muted-foreground">
            {e.next}
          </h2>
          {today <= FEBRUARY_LINE_UNTIL && (
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              <li className="grid gap-0.5 px-4 py-3.5">
                <span className="font-medium">{e.february}</span>
                <span className="text-sm text-muted-foreground">{e.februaryText}</span>
              </li>
            </ul>
          )}
          <div className="grid gap-1 pt-2">
            <h3 className="font-medium">{e.anyDay}</h3>
            <p className="text-sm text-muted-foreground">{e.anyDayText}</p>
          </div>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {others.map((p) => (
              <li key={p.slug}>
                <Row href={`/lab/${p.slug}`} title={labCopy(t, p).title} meta={`${e.nights(p.seasonDays)} · ${t.lab.outcomeName[p.outcome]}`} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    )
  }
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start">
      <div className="grid gap-8">
        {current ? (
          <section aria-labelledby="now" className="grid gap-3">
            <h2 id="now" className="text-sm font-medium text-muted-foreground">
              {e.now}
            </h2>
            {/* the run's own date (lib/lab-day.ts): before 05:00 the night under way is still last night's */}
            <Current x={current} today={current.me.day} t={t} locale={locale} />
          </section>
        ) : (
          <Featured protocol={pilotOpen ? PHONE_NIGHT : ROLLING_PROTOCOLS.find((p) => !past.some((x) => x.slug === p.slug)) ?? ROLLING_PROTOCOLS[0]} isGuest={isGuest} from={from} t={t} locale={locale} />
        )}

        <section aria-labelledby="results" className="grid gap-3">
          <h2 id="results" className="text-sm font-medium text-muted-foreground">
            {e.results}
          </h2>
          {latest ? (
            <>
              <ResultCard x={latest} t={t} locale={locale} />
              {older.length > 0 && (
                <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                  {older.map((x) => (
                    <PastRow key={x.me.id} x={x} t={t} locale={locale} />
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">{e.noResults}</p>
          )}
        </section>
      </div>

      <section aria-labelledby="next" className="grid gap-3">
        <h2 id="next" className="text-sm font-medium text-muted-foreground">
          {e.next}
        </h2>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {pilotOpen && (
            <li>
              <Row href={`/lab/${PHONE_NIGHT.slug}`} title={e.pilotInvite} meta={e.pilotInviteText} />
            </li>
          )}
          {today <= FEBRUARY_LINE_UNTIL && (
            <li className="grid gap-0.5 px-4 py-3.5">
              <span className="font-medium">{e.february}</span>
              <span className="text-sm text-muted-foreground">{e.februaryText}</span>
            </li>
          )}
        </ul>
        <div className="grid gap-1 pt-2">
          <h3 className="font-medium">{e.anyDay}</h3>
          <p className="text-sm text-muted-foreground">{e.anyDayText}</p>
        </div>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {ROLLING_PROTOCOLS.map((p) => {
            const c = labCopy(t, p)
            return (
              <li key={p.slug}>
                <Row
                  href={`/lab/${p.slug}`}
                  title={c.title}
                  meta={`${e.nights(p.seasonDays)} · ${t.lab.outcomeName[p.outcome]}${current ? ` · ${e.afterCurrent}` : from ? ` · ${e.fromDate(from)}` : ""}`}
                />
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

/**
 * The experiment to start now: what it asks, its two kinds of nights and one Join button (or saving
 * a guest's progress). `from`: a finished run still holds me today, so it says from which day instead.
 */
function Featured({ protocol, isGuest, from = null, t, locale }: { protocol: AnyProtocol; isGuest: boolean; from?: string | null; t: T["t"]; locale: Locale }) {
  const c = labCopy(t, protocol)
  const e = t.experiments
  return (
    <section aria-labelledby="pick" className="grid gap-5 rounded-xl border bg-card p-5 md:p-6">
          <div className="grid gap-1.5">
            <p className="text-sm text-muted-foreground tabular-nums">{c.dates}</p>
            <h2 id="pick" className="text-xl leading-snug font-semibold tracking-tight text-pretty">
              {c.title}
            </h2>
          </div>
          <p className="max-w-prose text-pretty">{typo(locale, c.lead)}</p>
          <div className="flex items-center gap-3 text-sm">
            <NightCell condition="A" className="size-4" /> {t.lab.nightA}
            <NightCell condition="B" className="ml-2 size-4" /> {c.nightB}
          </div>
          <div className="grid gap-3 border-t pt-5">
            {isGuest ? (
              <GuestSaveHere text={typo(locale, t.lab.guest)} back={`/${locale}/lab/${protocol.slug}`} />
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{typo(locale, t.lab.consent)}</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  {from ? <p className="text-sm">{typo(locale, e.startsFrom(from))}</p> : <JoinExperimentButton slug={protocol.slug} />}
                  <Link href={`/lab/${protocol.slug}`} className="group flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    {e.howItWorks}
                    <ChevronRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>
  )
}

function Row({ href, title, meta }: { href: string; title: string; meta: string }) {
  return (
    <Link href={href} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-3.5 transition-colors hover:bg-muted/50">
      <span className="font-medium text-pretty">{title}</span>
      <ChevronRightIcon className="row-span-2 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
      <span className="text-sm text-muted-foreground">{meta}</span>
    </Link>
  )
}

/** "February: the topic comes from January" — said until the announcement, then gone. */
const FEBRUARY_LINE_UNTIL = "2027-02-07"

/** About how many rated nights a clear answer needs: VERDICT_PER_ARM of each kind (src/lib/lab.ts). */
const ANSWER_NIGHTS = 2 * VERDICT_PER_ARM

/** The experiment I'm in: tonight, my nights so far and how many are rated — never the result. */
function Current({ x, today, t, locale }: { x: MyExperiment; today: ISODate; t: T["t"]; locale: Locale }) {
  const protocol = anyProtocol(x.slug)!
  const c = labCopy(t, protocol)
  const l = t.lab
  const e = t.experiments
  const { me } = x
  const p = me.season
  const tonight = conditionOn(p, me.seed, me.joinedOn, today)
  const data = pairs(p, me.seed, me.joinedOn, me.ratings, today)
  const open = revealOpen(p, me.ratings, today)
  const total = diffDays(p.start, p.end) + 1
  const nights = assignment(p, me.seed).map((condition, i) => ({ day: addDays(p.start, i), condition }))
  const cols = { "--cols": Math.ceil(total / 2) } as CSSProperties
  const dates = `${formatDay(locale, p.start, { day: "numeric", month: "short" })} – ${formatDay(locale, p.end, { day: "numeric", month: "short" })}`

  return (
    <article className="grid gap-5 rounded-xl border bg-card p-5 md:p-6">
      <header className="grid gap-1">
        <h3 className="text-lg leading-snug font-semibold tracking-tight text-pretty">{c.title}</h3>
        <p className="text-sm text-muted-foreground tabular-nums">{dates}</p>
      </header>

      {today < p.start ? (
        <p className="text-sm">{l.joined} · {typo(locale, c.startsOn)}</p>
      ) : (
        tonight && (
          <p className="flex items-center gap-2.5 font-medium">
            <NightCell condition={tonight.condition} className="size-4" />
            <span className="whitespace-nowrap text-muted-foreground tabular-nums">{l.night(tonight.night, tonight.total)} ·</span> {c.tonight[tonight.condition]}
          </p>
        )
      )}

      {today >= p.start && (
        <figure className="grid gap-3">
          <figcaption className="sr-only">{l.yourNights}</figcaption>
          {/* every night of the season: the past ones by kind (faint until the morning is rated), tonight outlined, the rest empty */}
          <div aria-hidden style={cols} className="grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-1.5 md:gap-2">
            {nights.map((n) =>
              n.day < me.joinedOn ? (
                <span key={n.day} className="aspect-square w-full" />
              ) : n.day < today ? (
                <NightCell
                  key={n.day}
                  condition={n.condition}
                  faint={me.ratings.get(addDays(n.day, p.outcomeLag))?.[p.outcome] == null}
                  className="aspect-square w-full rounded-[4px]"
                />
              ) : n.day === today ? (
                <NightCell key={n.day} today className="aspect-square w-full rounded-[4px]" />
              ) : (
                <span key={n.day} className="aspect-square w-full rounded-[4px] bg-muted" />
              )
            )}
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <NightCell condition="A" className="size-3" /> {l.legendA}
            </span>
            <span className="flex items-center gap-1.5">
              <NightCell condition="B" className="size-3" /> {c.legendB}
            </span>
            <span className="flex items-center gap-1.5">
              <NightCell condition="A" faint className="size-3" /> {l.legendUnrated}
            </span>
          </p>
        </figure>
      )}

      {!open && today >= p.start && (
        <div className="grid gap-x-8 gap-y-3 border-t pt-4 sm:grid-cols-[auto_minmax(0,1fr)]">
          {/* how close to a reliable answer: the count only — never per kind of night, never the result */}
          <div className="grid gap-0.5" data-lab-progress="">
            <p className="text-sm text-muted-foreground">{e.ratedNights}</p>
            <p className="text-[26px] leading-tight font-semibold tracking-tight tabular-nums">
              {data.length}
              <span className="text-base font-normal text-muted-foreground"> / ~{ANSWER_NIGHTS}</span>
            </p>
          </div>
          <div className="grid content-end gap-1 text-sm text-muted-foreground">
            <p>{data.length < ANSWER_NIGHTS ? e.answerHint(ANSWER_NIGHTS) : e.answerEnoughHint}</p>
            <p>{c.sealedUntil}</p>
          </div>
        </div>
      )}

      <Link href={`/lab/${x.slug}`} className="group flex items-center gap-1 justify-self-start text-sm text-muted-foreground hover:text-foreground">
        {e.pageLink}
        <ChevronRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </article>
  )
}

/** A finished experiment's result: the verdict in words, the range and every morning as a dot — no colour for "better" or "worse". */
function ResultCard({ x, t, locale }: { x: MyExperiment; t: T["t"]; locale: Locale }) {
  const protocol = anyProtocol(x.slug)!
  const c = labCopy(t, protocol)
  const l = t.lab
  const e = t.experiments
  const p = x.me.season
  const data = pairs(p, x.me.seed, x.me.joinedOn, x.me.ratings, addDays(x.holdsUntil, 1))
  const r = analyze(p, x.me.seed, data)
  const one = new Intl.NumberFormat(intlLocale[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const signedFormat = new Intl.NumberFormat(intlLocale[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" })
  const signed = (v: number) => signedFormat.format(v).replace("-", "−")
  const dates = `${formatDay(locale, p.start, { day: "numeric", month: "short" })} – ${formatDay(locale, p.end, { day: "numeric", month: "short" })}`
  return (
    <article className="grid gap-5 rounded-xl border bg-card p-5 md:p-6">
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground tabular-nums">{e.resultOf(dates)}</p>
        <h3 className="text-lg leading-snug font-semibold tracking-tight text-pretty">{c.title}</h3>
      </header>
      <div className="grid gap-2">
        <p className="text-[26px] leading-tight font-semibold tracking-tight tabular-nums">{verdict(r, t, signed)}</p>
        {r.level !== "notEnough" && (
          <>
            <p className="text-pretty tabular-nums">{e.means(one.format(r.meanB), one.format(r.meanA))}</p>
            <p className="text-sm text-muted-foreground tabular-nums">{l.range(signed(r.interval[0]), signed(r.interval[1]))}</p>
          </>
        )}
        {r.level === "notEnough" && <p className="text-pretty">{typo(locale, c.result.notEnough(r.nA, r.nB))}</p>}
      </div>
      {data.length > 0 && <ResultDots data={data} labelA={upperFirst(l.legendA)} labelB={upperFirst(c.legendB)} axis={e.axisLabel} note={e.exampleNote} />}
      {x.me.decision && <p className="border-t pt-4 text-sm">{l.decided[x.me.decision]}</p>}
      <Link href={`/lab/${x.slug}`} className="group flex items-center gap-1 justify-self-start text-sm text-muted-foreground hover:text-foreground">
        {e.pageLink}
        <ChevronRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </article>
  )
}

function verdict(r: LabResult, t: T["t"], signed: (v: number) => string) {
  const v = t.experiments.verdict
  if (r.level === "notEnough") return v.notEnough
  if (r.level === "clear") return v.clear(signed(r.diff))
  return v[r.level]
}

function PastRow({ x, t, locale }: { x: MyExperiment; t: T["t"]; locale: Locale }) {
  const protocol = anyProtocol(x.slug)!
  const c = labCopy(t, protocol)
  const p = x.me.season
  const r = analyze(p, x.me.seed, pairs(p, x.me.seed, x.me.joinedOn, x.me.ratings, addDays(x.holdsUntil, 1)))
  const signedFormat = new Intl.NumberFormat(intlLocale[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" })
  const dates = `${formatDay(locale, p.start, { day: "numeric", month: "short" })} – ${formatDay(locale, p.end, { day: "numeric", month: "short" })}`
  return (
    <li>
      <Row href={`/lab/${x.slug}`} title={c.short} meta={`${dates} · ${verdict(r, t, (v) => signedFormat.format(v).replace("-", "−"))}`} />
    </li>
  )
}

const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)
