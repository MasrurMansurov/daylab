"use client"

import { ChevronRightIcon } from "lucide-react"
import type { CSSProperties } from "react"

import { NightTap } from "@/components/lab/lab-client"
import { NightCell } from "@/components/lab/night-cell"
import { Link } from "@/components/link"
import { useI18n } from "@/i18n/client"
import { anyProtocol, type Condition, type LabLine as Line } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"

/**
 * The experiment on Today. Before and after the season: one quiet link row,
 * like the Progress teaser. During it: tonight's condition as a line of type,
 * a nudge to rate the morning (that rating *is* last night's result), and the
 * optional "did it happen?" after a phone-outside night.
 */
export function LabLine({
  line,
  nights = [],
  total = 0,
  bare = false,
}: {
  line: Line
  /** my nights so far (kind, morning rated): the strip under tonight */
  nights?: { condition: Condition; rated: boolean }[]
  total?: number
  bare?: boolean
}) {
  const { t } = useI18n()
  const l = t.lab
  const protocol = anyProtocol(line.slug)
  if (!protocol) return null
  const c = labCopy(t, protocol)
  const href = `/lab/${line.slug}`

  if (line.kind !== "night") {
    const text = line.kind === "invite" ? l.dashJoin : line.kind === "upcoming" ? l.dashIn(c.short, line.daysTo) : line.kind === "waiting" ? l.dashWaiting : l.dashResult
    return (
      <Link
        href={href}
        className={
          bare
            ? "group flex items-center gap-3 p-4 text-sm transition-colors hover:bg-muted/50 md:p-5"
            : "group flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm transition-colors hover:bg-muted/50"
        }
      >
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{text}</span>
        <ChevronRightIcon className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" />
      </Link>
    )
  }

  // during a season: the experiment's name, tonight's night and condition, the morning nudge
  return (
    <section aria-label={c.short} className={bare ? "grid content-start gap-3 p-4 md:p-5" : "grid gap-3 rounded-xl border bg-card p-4"}>
      <Link href={href} className="group grid gap-2">
        <span className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">{c.short}</span>
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-muted-foreground tabular-nums">
            {l.night(line.night, line.total)}
            <ChevronRightIcon className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </span>
        <span className="flex items-start gap-2.5 text-lg leading-snug font-semibold tracking-tight">
          <NightCell condition={line.tonight} className="mt-[5px] size-4" />
          {/* "today: as usual" reads as a sentence here: capital first letter */}
          {upperFirst(c.tonight[line.tonight])}
        </span>
      </Link>
      {nights.length > 0 && total > 0 && (
        // every night of the season: done ones by kind (faint until the morning is rated), tonight outlined, the rest empty
        // on phones the strip stays on the Experiments screen: Today keeps to the action
        <div aria-hidden style={{ "--cols": Math.ceil(total / 2) } as CSSProperties} className="grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-1 max-md:hidden">
          {Array.from({ length: total }, (_, i) =>
            i < nights.length ? (
              <NightCell key={i} condition={nights[i].condition} faint={!nights[i].rated} className="aspect-square w-full" />
            ) : i === nights.length ? (
              <NightCell key={i} today className="aspect-square w-full" />
            ) : (
              <span key={i} className="aspect-square w-full rounded-[3px] bg-muted" />
            )
          )}
        </div>
      )}
      {line.rateMorning && <p className="text-sm text-muted-foreground">{c.rateMorning}</p>}
      {line.lastNightB && <NightTap slug={line.slug} night={line.lastNightB.day} value={line.lastNightB.followed} />}
    </section>
  )
}

const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)
