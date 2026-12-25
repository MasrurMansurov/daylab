"use client"

import { useState } from "react"

import { FeelingCard } from "@/app/[locale]/(app)/dashboard/feeling-card"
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
 */
export function ExperimentToday({ line, nights, total, feeling }: { line: Line; nights: { condition: Condition; rated: boolean }[]; total: number; feeling: Feeling }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const rated = feeling.mood != null && feeling.energy != null
  const folded = line.kind === "night" && !line.rateMorning && rated && !open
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

  return (
    <section aria-label={t.nav.lab} className="grid overflow-hidden rounded-xl border bg-card max-md:divide-y md:grid-cols-2 md:divide-x">
      <LabLine line={line} nights={nights} total={total} bare />
      {/* one reason to rate is enough: the experiment line already gives it */}
      <FeelingCard today={feeling} bare hint={line.kind !== "night"} />
    </section>
  )
}

const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)
