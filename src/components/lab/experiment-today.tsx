"use client"

import { ClockIcon } from "lucide-react"
import { useState } from "react"

import { FeelingCard } from "@/app/[locale]/(shell)/(app)/dashboard/feeling-card"
import { NightTap } from "@/components/lab/lab-client"
import { LabLine } from "@/components/lab/lab-line"
import { NightCell } from "@/components/lab/night-cell"
import { Link } from "@/components/link"
import { useI18n } from "@/i18n/client"
import { anyProtocol, type Condition, type LabLine as Line } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"

type Feeling = { mood: number | null; energy: number | null }

/**
 * The experiment on Today for someone in it: tonight and this morning's rating are one
 * action (the rating is last night's result), so they share one card. Once the morning
 * is rated it folds to a line — what to do tonight, night N of M — with "Change rating"
 * to open the same scales again. The questions and the 1–5 scale are FeelingCard's own.
 *
 * Before 05:00 (lib/lab-day.ts) the night under way is still last night's and the morning can't
 * be rated yet: no scales, a note instead, and no "rate this morning" in the line.
 */
export function ExperimentToday({
  line: given,
  nights,
  total,
  feeling,
  morning,
}: {
  line: Line
  nights: { condition: Condition; rated: boolean }[]
  total: number
  feeling: Feeling
  morning: { open: boolean; time: string }
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const line = !morning.open && given.kind === "night" ? { ...given, rateMorning: false } : given
  const rated = feeling.mood != null && feeling.energy != null
  const folded = morning.open && line.kind === "night" && !line.rateMorning && rated && !open
  const protocol = anyProtocol(line.slug)

  if (folded && protocol) {
    const c = labCopy(t, protocol)
    return (
      <section aria-label={t.nav.lab} className="grid gap-3 rounded-xl border bg-card px-4 py-3.5 md:px-5">
        {/* two lines: night N of M with "Change rating", then what to do tonight */}
        <div className="flex items-baseline justify-between gap-4 text-sm">
          <span className="whitespace-nowrap text-muted-foreground tabular-nums">{t.lab.night(line.night, line.total)}</span>
          <button type="button" onClick={() => setOpen(true)} className="whitespace-nowrap text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            {t.lab.changeRating}
          </button>
        </div>
        <Link href={`/lab/${line.slug}`} className="-mt-1.5 flex items-start gap-2.5 font-medium text-pretty hover:underline">
          <NightCell condition={line.tonight} className="mt-[3px] size-4" />
          {upperFirst(c.tonight[line.tonight])}
        </Link>
        {line.lastNightB && line.lastNightB.followed === null && <NightTap slug={line.slug} night={line.lastNightB.day} value={null} />}
      </section>
    )
  }

  // before the season and once the result is in, the experiment has nothing for tonight: one quiet
  // row and the usual mood card under it (a half-empty two-column card read as broken on desktop)
  if (line.kind === "upcoming" || line.kind === "result") {
    return (
      <div className="grid gap-3">
        <LabLine line={line} />
        {morning.open ? (
          <FeelingCard today={feeling} />
        ) : (
          <p className="flex items-start gap-2 rounded-xl border bg-card px-4 py-3 text-sm text-pretty text-muted-foreground">
            <ClockIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t.feeling.morningAfter(morning.time)}
          </p>
        )}
      </div>
    )
  }

  return (
    <section aria-label={t.nav.lab} className="grid overflow-hidden rounded-xl border bg-card max-md:divide-y md:grid-cols-2 md:divide-x">
      <LabLine line={line} nights={nights} total={total} bare />
      {morning.open ? (
        // one reason to rate is enough: the experiment line already gives it
        <FeelingCard today={feeling} bare hint={line.kind !== "night"} />
      ) : (
        <p className="flex items-start gap-2 p-4 text-sm text-pretty text-muted-foreground md:p-5">
          <ClockIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t.feeling.morningAfter(morning.time)}
        </p>
      )}
    </section>
  )
}

const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)
