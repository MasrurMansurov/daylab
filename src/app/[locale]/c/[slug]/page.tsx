import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { GuestSaveHere } from "@/components/guest-save-here"
import { Link } from "@/components/link"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Locale } from "@/i18n"
import { getT } from "@/i18n/server"
import { getOpenChallenge, type OpenChallengeView } from "@/lib/data"
import { addDays, type ISODate } from "@/lib/dates"
import { habitColor } from "@/lib/habit-colors"
import { PHONE_NIGHT } from "@/lib/lab"
import { isOpenChallenge, OPEN_CHALLENGES, type OpenBoard } from "@/lib/open-challenge"
import { indexableMetadata, SITE_URL } from "@/lib/seo"
import { typo } from "@/lib/typography"
import { cn } from "@/lib/utils"

import { CopyLinkButton, JoinForm, LeaveButton } from "./open-challenge-client"

type Props = { params: Promise<{ locale: string; slug: string }> }

/** Known at build time: the page shell is static, the board streams in. */
export function generateStaticParams() {
  return OPEN_CHALLENGES.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params
  if (!isOpenChallenge(slug)) return {}
  const { t } = await getT()
  return {
    title: t.openChallenge.title,
    description: t.openChallenge.metaDescription,
    ...indexableMetadata(locale as Locale, `/c/${slug}`, `/${locale}/c/${slug}/opengraph-image`),
  }
}

/**
 * An open challenge: what it is, who's in, and one way in. Readable signed out
 * (it's the link people share); joining needs an account.
 */
export default async function OpenChallengePage({ params }: Props) {
  const { slug } = await params
  if (!isOpenChallenge(slug)) notFound()
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto grid w-full max-w-2xl flex-1 content-start gap-10 px-4 py-10 sm:py-14">
        <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
          <OpenChallenge slug={slug} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  )
}

async function OpenChallenge({ slug }: { slug: string }) {
  const [view, { t, locale }] = await Promise.all([getOpenChallenge(slug), getT()])
  if (!view) notFound()
  const c = t.openChallenge
  const { board } = view
  const status = board.phase === "upcoming" ? c.startsIn(board.daysTo) : board.phase === "active" ? c.daysLeft(board.daysTo) : c.finished
  const url = `${SITE_URL}/${locale}/c/${slug}`

  return (
    <>
      <header className="grid gap-3">
        <h1 className="text-3xl leading-tight font-semibold text-balance sm:text-4xl">{c.title}</h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          {c.dates} · {status}
          {/* a count only once someone is in: "nobody has joined" turns people away */}
          {board.members > 0 && <> · {c.members(board.members)}</>}
        </p>
        <p className="max-w-prose text-pretty">{typo(locale, c.lead)}</p>
      </header>

      <ol className="grid max-w-prose gap-2 text-sm">
        {c.rules.map((rule, i) => (
          <li key={i} className="flex gap-3">
            <span className="w-4 shrink-0 text-muted-foreground tabular-nums">{i + 1}</span>
            <span>{typo(locale, rule)}</span>
          </li>
        ))}
      </ol>

      <section aria-label={c.join} className="grid gap-4 rounded-xl border bg-card p-5 shadow-xs">
        <Entry view={view} slug={slug} t={t} locale={locale} />
      </section>

      {(board.board.length > 0 || board.phase !== "finished") && (
        <section aria-labelledby="board" className="grid gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="board" className="text-lg font-semibold">
              {c.board}
            </h2>
            <CopyLinkButton url={url} />
          </div>
          <Board board={board} labels={c} locale={locale} />
        </section>
      )}

      <p className="text-sm">
        <Link href={`/lab/${PHONE_NIGHT.slug}`} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          {t.lab.alsoLab}
        </Link>
      </p>
    </>
  )
}

type T = Awaited<ReturnType<typeof getT>>

function Entry({ view, slug, t, locale }: { view: OpenChallengeView; slug: string; t: T["t"]; locale: T["locale"] }) {
  const c = t.openChallenge
  const { board, viewer, today } = view

  if (!viewer) {
    return (
      <div className="grid gap-3">
        <p className="text-sm text-muted-foreground">{typo(locale, c.consent)}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button size="lg" className="h-11" render={<Link href={`/login?signup=1&next=${encodeURIComponent(`/${locale}/c/${slug}`)}`} />}>
            {c.signUp}
          </Button>
          <Link href={`/login?next=${encodeURIComponent(`/${locale}/c/${slug}`)}`} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            {c.haveAccount}
          </Link>
        </div>
      </div>
    )
  }
  // a guest: save the progress as an account right here, then join (no new sign-up)
  if (viewer.isGuest) return <GuestSaveHere text={typo(locale, c.guest)} back={`/${locale}/c/${slug}`} />
  if (viewer.entry && board.me) {
    const me = board.me
    return (
      <div className="grid gap-4">
        <div className="grid gap-1">
          <p className="font-medium">{board.phase === "upcoming" ? c.joined : c.meActive(me.days, me.place)}</p>
          {board.phase === "upcoming" ? (
            <p className="text-sm text-muted-foreground">{typo(locale, c.meUpcoming)}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{typo(locale, me.missedTwice ? c.meMissedTwice : c.meNeverTwice)}</p>
          )}
        </div>
        {viewer.entry.habit && (
          <MonthStrip board={board} today={today} done={viewer.entry.done} color={viewer.entry.habit.color} name={viewer.entry.habit.name} />
        )}
        {board.phase !== "finished" && <LeaveButton slug={slug} />}
      </div>
    )
  }
  if (board.phase === "finished") return <p className="text-sm text-muted-foreground">{c.over}</p>
  return <JoinForm slug={slug} habits={viewer.dailyHabits} />
}

/** The challenge's days as cells: checked in, not yet, today. Only I see mine. */
function MonthStrip({ board, today, done, color, name }: { board: OpenBoard; today: ISODate; done: ISODate[]; color: string; name: string }) {
  const days = Array.from({ length: board.totalDays }, (_, i) => addDays(board.start, i))
  const on = new Set(done)
  const dot = habitColor(color)
  return (
    <figure className="grid gap-2">
      <figcaption className="flex items-center gap-2 text-sm">
        <span aria-hidden className={cn("size-2.5 rounded-full", dot.dot)} />
        <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
      </figcaption>
      <div aria-hidden className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 sm:grid-cols-[repeat(31,minmax(0,1fr))]">
        {days.map((d) => (
          <span
            key={d}
            title={d}
            className={cn(
              "aspect-square rounded-[3px]",
              on.has(d) ? dot.dot : "bg-heat-0",
              d === today && !on.has(d) && "ring-1 ring-foreground/40 ring-inset",
              d > today && "opacity-50"
            )}
          />
        ))}
      </div>
    </figure>
  )
}

function Board({ board, labels: c, locale }: { board: OpenBoard; labels: T["t"]["openChallenge"]; locale: T["locale"] }) {
  // an empty board says when it fills up, never that nobody is here
  if (board.board.length === 0) {
    return <p className="text-sm text-muted-foreground">{typo(locale, board.phase === "upcoming" ? c.boardStarts : c.boardFirst)}</p>
  }
  const upcoming = board.phase === "upcoming"
  return (
    <div className="grid gap-2">
      {upcoming && <p className="text-sm text-muted-foreground">{typo(locale, c.boardSoon)}</p>}
      <ol className="divide-y rounded-xl border bg-card">
        {board.board.map((row, i) => (
          <li key={i} className={cn("flex items-center gap-3 px-4 py-2.5 text-sm", row.isMe && "bg-muted/60")}>
            {!upcoming && <span className="w-6 shrink-0 text-muted-foreground tabular-nums">{c.place(row.place)}</span>}
            <span className={cn("min-w-0 flex-1 [overflow-wrap:anywhere]", row.isMe && "font-medium")}>
              {row.isMe ? c.you : (row.name ?? c.member)}
            </span>
            {!upcoming && (
              <>
                {!row.missedTwice && row.days > 0 && (
                  <span className="hidden text-xs text-muted-foreground sm:inline">{c.neverTwice}</span>
                )}
                <span className="shrink-0 font-medium tabular-nums">{c.days(row.days)}</span>
              </>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
