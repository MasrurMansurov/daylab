import { DayCharacter } from "@/components/day-character"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense, type CSSProperties } from "react"

import { DecisionButtons, JoinExperimentButton, LeaveExperimentButton, NightTap, RevealSeen } from "@/components/lab/lab-client"
import { GuestSaveHere } from "@/components/guest-save-here"
import { Link } from "@/components/link"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDay, intlLocale, type Locale } from "@/i18n"
import { getT } from "@/i18n/server"
import { getLab, type LabMe, type LabView } from "@/lib/data"
import { addDays, diffDays, type ISODate } from "@/lib/dates"
import { ALL_PROTOCOLS, analyze, anyProtocol, assignment, conditionOn, isRolling, pairs, PHONE_NIGHT, revealOpen, type AnyProtocol, type Season, VERDICT_PER_ARM } from "@/lib/lab"
import { labCopy, type LabCopy } from "@/lib/lab-copy"
import { OPEN_CHALLENGE } from "@/lib/open-challenge"
import { indexableMetadata } from "@/lib/seo"
import { typo } from "@/lib/typography"
import { cn } from "@/lib/utils"

type Props = { params: Promise<{ locale: string; slug: string }> }
type T = Awaited<ReturnType<typeof getT>>

/** Known at build time: the page shell is static, the personal part streams in. */
export function generateStaticParams() {
  return ALL_PROTOCOLS.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params
  const p = anyProtocol(slug)
  if (!p) return {}
  const { t } = await getT()
  const c = labCopy(t, p)
  return {
    title: c.title,
    description: c.metaDescription,
    ...indexableMetadata(locale as Locale, `/lab/${slug}`, `/${locale}/lab/${slug}/opengraph-image`),
  }
}

/**
 * A Lab experiment: the question, how it works, an honest note on what
 * a month can tell you, and — for a participant — tonight, the nights so far
 * and, after the season, the result and a decision. The analysis is
 * pre-registered in lib/lab.ts; the season is the one stored when you joined.
 */
export default async function LabPage({ params }: Props) {
  const { slug } = await params
  const p = anyProtocol(slug)
  if (!p) notFound()
  const { t, locale } = await getT()
  const l = t.lab
  const c = labCopy(t, p)
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto grid w-full max-w-2xl flex-1 content-start gap-10 px-4 py-10 sm:py-14">
        <header className="grid gap-3">
          <h1 className="text-3xl leading-tight font-semibold text-balance sm:text-4xl">{c.title}</h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {c.dates}
            <Suspense fallback={null}>
              <Members slug={p.slug} t={t} />
            </Suspense>
          </p>
          <p className="max-w-prose text-pretty">{typo(locale, c.lead)}</p>
        </header>

        <section aria-labelledby="how" className="grid gap-3">
          <h2 id="how" className="text-lg font-semibold">
            {l.howTitle}
          </h2>
          <ol className="grid max-w-prose gap-2 text-sm">
            {c.how.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-4 shrink-0 text-muted-foreground tabular-nums">{i + 1}</span>
                <span>{typo(locale, step)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="nights" className="grid gap-3">
          <h2 id="nights" className="text-lg font-semibold">
            {l.nightsTitle}
          </h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {(["A", "B"] as const).map((cond) => (
              <div key={cond} className="flex gap-3 rounded-xl border bg-card p-4">
                <NightCell condition={cond} className="mt-0.5 size-5" />
                <div className="grid content-start gap-0.5">
                  <dt className="font-medium">{cond === "A" ? l.nightA : c.nightB}</dt>
                  <dd className="text-muted-foreground">{typo(locale, cond === "A" ? l.nightAText : c.nightBText)}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="honest" className="grid gap-2">
          <h2 id="honest" className="text-lg font-semibold">
            {l.honestTitle}
          </h2>
          <p className="max-w-prose text-sm text-muted-foreground">{typo(locale, l.honest)}</p>
        </section>

        <section aria-label={l.join} className="grid gap-4 rounded-xl border bg-card p-5 shadow-xs">
          <Suspense fallback={<Skeleton className="h-24 rounded-lg" />}>
            <Participation p={p} c={c} t={t} locale={locale} />
          </Suspense>
        </section>

        <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <Link href="/lab" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            {l.seeAll}
          </Link>
          {!isRolling(p) && (
            <Link href={`/c/${OPEN_CHALLENGE}`} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              {l.alsoChallenge}
            </Link>
          )}
        </p>
      </main>
      <SiteFooter />
    </>
  )
}

async function Members({ slug, t }: { slug: string; t: T["t"] }) {
  const view = await getLab(slug)
  return <> · {t.lab.members(view?.members ?? 0)}</>
}

/** "As usual" is a plain neutral cell; the change is the same cell hatched in clay — texture first (it reads without color), clay second. Neither outcome looks "right". */
function NightCell({ condition, className, faint }: { condition: "A" | "B"; className?: string; faint?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0 rounded-[3px]",
        condition === "A" ? "bg-muted-foreground/45" : "cell-hatch bg-change/15 text-change",
        faint && "opacity-35",
        className
      )}
    />
  )
}

async function Participation({ p, c, t, locale }: { p: AnyProtocol; c: LabCopy; t: T["t"]; locale: Locale }) {
  const l = t.lab
  const view = await getLab(p.slug)
  if (!view) notFound()
  const { viewer, today } = view

  if (!viewer) {
    return (
      <div className="grid gap-3">
        <p className="text-sm text-muted-foreground">{typo(locale, l.consent)}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button size="lg" className="h-11" render={<Link href={`/login?signup=1&next=${encodeURIComponent(`/${locale}/lab/${p.slug}`)}`} />}>
            {l.signUp}
          </Button>
          <Link href={`/login?next=${encodeURIComponent(`/${locale}/lab/${p.slug}`)}`} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            {l.haveAccount}
          </Link>
        </div>
      </div>
    )
  }
  // a guest: save the progress as an account right here, then join (no new sign-up)
  if (viewer.isGuest) return <GuestSaveHere text={typo(locale, l.guest)} back={`/${locale}/lab/${p.slug}`} />
  // my latest run of this protocol: while it runs, until I decide, and for two weeks after
  // its last morning (the result and my decision stay in view); the January pilot always
  const me = viewer.me
  const recent = me && (!isRolling(p) || !me.decision || today <= addDays(me.season.end, me.season.outcomeLag + 14))
  if (me && recent) {
    return <MySeason protocol={p} c={c} p={me.season} view={view} me={me} t={t} locale={locale} />
  }
  if (viewer.other) {
    const other = anyProtocol(viewer.other.slug)
    const until = formatDay(locale, viewer.other.until, { day: "numeric", month: "long" })
    return (
      <p className="text-sm">
        {typo(locale, l.otherActive(other ? labCopy(t, other).title : viewer.other.slug, until))}{" "}
        <Link href={`/lab/${viewer.other.slug}`} className="underline underline-offset-4">
          {other ? labCopy(t, other).short : viewer.other.slug}
        </Link>
      </p>
    )
  }
  if (!isRolling(p) && today > p.joinUntil) return <p className="text-sm text-muted-foreground">{l.closed}</p>
  // a season started now would run into the January pilot (one at a time): say so before joining
  const blocksPilot =
    isRolling(p) && today <= PHONE_NIGHT.joinUntil && addDays(today, p.seasonDays - 1 + p.outcomeLag) >= PHONE_NIGHT.start
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">{typo(locale, l.consent)}</p>
      {isRolling(p) && <p className="text-sm">{typo(locale, c.startsOn)}</p>}
      {blocksPilot && (
        <p className="text-sm">
          {typo(locale, l.overlapsPilot)}{" "}
          <Link href={`/lab/${PHONE_NIGHT.slug}`} className="underline underline-offset-4">
            {labCopy(t, PHONE_NIGHT).short}
          </Link>
        </p>
      )}
      <JoinExperimentButton slug={p.slug} />
    </div>
  )
}

/** About how many rated nights a clear answer needs: VERDICT_PER_ARM of each kind (src/lib/lab.ts). */
const ANSWER_NIGHTS = 2 * VERDICT_PER_ARM

function MySeason({ protocol, c, p, view, me, t, locale }: { protocol: AnyProtocol; c: LabCopy; p: Season; view: LabView; me: LabMe; t: T["t"]; locale: Locale }) {
  const l = t.lab
  const { today } = view
  const tonight = conditionOn(p, me.seed, me.joinedOn, today)
  const lastNight = conditionOn(p, me.seed, me.joinedOn, addDays(today, -1))
  const data = pairs(p, me.seed, me.joinedOn, me.ratings, today)
  // my nights whose morning has come: from the start (or the day I joined) to the last night with a morning by now
  const first = me.joinedOn > p.start ? me.joinedOn : p.start
  const lastWithMorning = addDays(today, -p.outcomeLag) < p.end ? addDays(today, -p.outcomeLag) : p.end
  const elapsed = Math.max(0, diffDays(first, lastWithMorning) + 1)
  const open = revealOpen(p, me.ratings, today)

  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3">
      <DayCharacter pose="lab" size={40} className="mt-0.5" />
      <div className="grid gap-1">
        <p className="font-medium">
          {today < p.start ? l.joined : tonight ? `${l.night(tonight.night, tonight.total)} · ${c.tonight[tonight.condition]}` : l.seasonOver}
        </p>
        {today < p.start && (
          <p className="text-sm text-muted-foreground">
            {/* the pilot names its own date; a rolling season (a repeat) starts on the night it got */}
            {typo(locale, isRolling(protocol) ? l.startsOnDate(formatDay(locale, p.start, { day: "numeric", month: "long" })) : c.startsOn)}
          </p>
        )}
        {!open && elapsed > 0 && <p className="text-sm text-muted-foreground">{l.rated(data.length, elapsed)}</p>}
        {/* how close the data is to a reliable answer: the count only — never per kind of night, never the result */}
        {!open && today >= p.start && (
          <p className="text-sm text-muted-foreground" data-lab-progress="">
            {data.length < ANSWER_NIGHTS ? l.towardAnswer(data.length, ANSWER_NIGHTS) : l.answerEnough(data.length)}
          </p>
        )}
      </div>
      </div>

      {!me.remindersOn && !open && (
        <p className="text-sm">
          {l.remindersOff}{" "}
          <Link href="/settings#notifications" className="underline underline-offset-4">
            {l.remindersLink}
          </Link>
        </p>
      )}

      {lastNight?.condition === "B" && !open && (
        <NightTap slug={p.slug} night={addDays(today, -1)} value={me.followed.get(addDays(today, -1)) ?? null} />
      )}

      {today >= p.start && <Strip p={p} me={me} today={today} c={c} t={t} />}

      {open ? (
        <Result protocol={protocol} c={c} p={p} me={me} data={data} t={t} locale={locale} />
      ) : (
        today >= p.start && <p className="text-xs text-muted-foreground">{c.sealedUntil}</p>
      )}

      {!open && <LeaveExperimentButton slug={p.slug} />}
    </div>
  )
}

/** The nights so far: plain = as usual, hatched = the change; faint until the morning is rated. Future nights aren't shown. */
function Strip({ p, me, today, c, t }: { p: Season; me: LabMe; today: ISODate; c: LabCopy; t: T["t"] }) {
  const l = t.lab
  const total = diffDays(p.start, p.end) + 1
  const nights = assignment(p, me.seed)
    .map((condition, i) => ({ day: addDays(p.start, i), condition }))
    .filter((n) => n.day >= me.joinedOn && n.day < today)
  if (nights.length === 0) return null
  // two rows on a phone, one row from sm up — as many columns as the season has nights
  const cols = { "--cols": total, "--cols-sm": Math.ceil(total / 2) } as CSSProperties
  return (
    <figure className="grid gap-2">
      <figcaption className="text-sm">{l.yourNights}</figcaption>
      <div
        aria-hidden
        style={cols}
        className="grid grid-cols-[repeat(var(--cols-sm),minmax(0,1fr))] gap-1 sm:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
      >
        {nights.map((n) => (
          <NightCell
            key={n.day}
            condition={n.condition}
            faint={me.ratings.get(addDays(n.day, p.outcomeLag))?.[p.outcome] == null}
            className="aspect-square w-full"
          />
        ))}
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
  )
}

function Result({ protocol, c, p, me, data, t, locale }: { protocol: AnyProtocol; c: LabCopy; p: Season; me: LabMe; data: ReturnType<typeof pairs>; t: T["t"]; locale: Locale }) {
  const l = t.lab
  const r = analyze(p, me.seed, data)
  const one = new Intl.NumberFormat(intlLocale[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const signedFormat = new Intl.NumberFormat(intlLocale[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" })
  // a real minus sign, not a hyphen
  const signed = { format: (x: number) => signedFormat.format(x).replace("-", "−") }
  // "did it happen?" counts only on the change's nights of my season
  const myB = assignment(p, me.seed)
    .map((cond, i) => ({ cond, day: addDays(p.start, i) }))
    .filter((n) => n.cond === "B" && n.day >= me.joinedOn)
  const done = myB.filter((n) => me.followed.get(n.day) === true).length
  return (
    <section aria-labelledby="result" className="grid gap-2 border-t pt-4">
      <RevealSeen slug={p.slug} />
      <h2 id="result" className="flex items-center gap-2 font-medium">
        {/* the same pose whatever the outcome */}
        <DayCharacter pose="lab" size={28} />
        {l.resultTitle}
      </h2>
      {r.level === "notEnough" ? (
        <p className="text-sm">{typo(locale, c.result.notEnough(r.nA, r.nB))}</p>
      ) : (
        <>
          <p className="text-sm">
            {typo(
              locale,
              r.level === "clear"
                ? c.result.clear(one.format(r.meanB), one.format(r.meanA), r.diff > 0)
                : r.level === "same"
                  ? l.result.same
                  : r.level === "unclear"
                    ? l.result.unclear(one.format(r.meanB), one.format(r.meanA))
                    : l.result.early
            )}
          </p>
          <p className="text-sm text-muted-foreground tabular-nums">{l.range(signed.format(r.interval[0]), signed.format(r.interval[1]))}</p>
        </>
      )}
      <p className="text-sm text-muted-foreground">{c.adherence(done, myB.length)}</p>
      {me.decision ? (
        <p className="text-sm">{l.decided[me.decision]}</p>
      ) : (
        <div className="grid gap-2 pt-1">
          <p className="text-sm font-medium">{l.decisionTitle}</p>
          <DecisionButtons slug={p.slug} canRepeat={isRolling(protocol)} />
        </div>
      )}
    </section>
  )
}
