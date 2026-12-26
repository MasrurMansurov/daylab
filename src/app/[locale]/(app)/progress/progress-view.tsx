"use client"

import { Share2Icon } from "lucide-react"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { SummaryStrip } from "@/components/summary-strip"
import { useEarlyTap } from "@/components/early-tap"
import { OnceOpened, ShareDialog, usePreloadDialogs } from "../dashboard/lazy-dialogs"

import { Link } from "@/components/link"
import { Heatmap } from "@/components/heatmap"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDay } from "@/i18n"
import { useI18n } from "@/i18n/client"
import type { Achievement } from "@/lib/achievements"
import type { Habit, HabitLog, Pause, Repair } from "@/lib/data"
import { addDays, type ISODate } from "@/lib/dates"
import { findInsights, type DayFeeling } from "@/lib/insights"
import { weeklyReview } from "@/lib/review"
import { bridgesFor, completionRate, habitStreak } from "@/lib/streaks"

import { ActivityChart } from "../dashboard/activity-chart"
import { THRESHOLDS } from "@/lib/journey"
import { InsightsCard } from "../dashboard/insights-card"
import { WeeklyReview } from "../dashboard/weekly-review"

type Props = {
  habits: Habit[]
  logs: HabitLog[]
  today: ISODate
  achievements: Achievement[]
  feelings: Record<ISODate, DayFeeling>
  /** paused and repaired days are left out of the "how you felt" comparison */
  repairs: Repair[]
  pauses: Pause[]
  letter?: React.ReactNode
}

/** Everything about how it's going: this week, patterns, activity, achievements. */
export function ProgressView({ habits, logs, today, achievements, feelings, repairs, pauses, letter }: Props) {
  const { t, locale } = useI18n()
  const [shareOpen, setShareOpen] = useState(false)
  // a tap on Share before the page came alive still opens it (components/early-tap.tsx)
  useEarlyTap("share", () => setShareOpen(true))
  usePreloadDialogs()

  const byHabit = useMemo(() => {
    const map = new Map<string, Set<ISODate>>(habits.map((h) => [h.id, new Set()]))
    for (const l of logs) map.get(l.habit_id)?.add(l.log_date as ISODate)
    return map
  }, [habits, logs])

  const perDay = useMemo(() => {
    const map = new Map<ISODate, number>()
    for (const [, days] of byHabit) for (const d of days) map.set(d, (map.get(d) ?? 0) + 1)
    return map
  }, [byHabit])

  const input = useMemo(
    () =>
      habits.map((h) => ({
        id: h.id,
        name: h.name,
        target: h.target_per_week,
        createdOn: h.created_at.slice(0, 10) as ISODate,
        done: byHabit.get(h.id)!,
        hasPlan: Boolean(h.cue),
        isPrivate: h.is_private,
        excluded: bridgesFor(h.id, repairs, pauses),
      })),
    [habits, byHabit, repairs, pauses]
  )
  const review = weeklyReview(input, today)
  // the "how you felt" pattern runs a bootstrap and permutation tests — once per data change, not per render
  const insights = useMemo(
    () => findInsights(input, today, 3, new Map(Object.entries(feelings) as [ISODate, DayFeeling][])),
    [input, today, feelings]
  )
  const chartData = Array.from({ length: 30 }, (_, i) => {
    const date = addDays(today, i - 29)
    return { date, label: formatDay(locale, date), done: perDay.get(date) ?? 0 }
  })

  // the numbers that used to sit on Today: the best current streak, the last 30 days, all check-ins
  const best = habits
    .map((h) => habitStreak(byHabit.get(h.id)!, today, h.target_per_week, bridgesFor(h.id, repairs, pauses)))
    .sort((a, b) => (b.unit === "day" ? b.current : b.current * 7) - (a.unit === "day" ? a.current : a.current * 7))[0]
  const rate30 = habits.length
    ? habits.reduce((sum, h) => sum + completionRate(byHabit.get(h.id)!, today, 30, h.created_at.slice(0, 10), h.target_per_week, bridgesFor(h.id, repairs, pauses)), 0) / habits.length
    : 0
  const totalCheckIns = [...perDay.values()].reduce((a, b) => a + b, 0)

  // sharing a streak card: here, with the numbers, once there are a week of days to show (lib/journey.ts)
  const canShare = habits.length > 0 && new Set(logs.map((l) => l.log_date)).size >= THRESHOLDS.share

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="grid gap-1">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight md:text-[32px]">{t.progress.title}</h1>
          <p className="text-muted-foreground">{t.progress.subtitle}</p>
        </div>
        {canShare && (
          <Button variant="outline" data-early-tap="share" onClick={() => setShareOpen(true)}>
            <Share2Icon aria-hidden /> {t.share.button}
          </Button>
        )}
      </header>
      <OnceOpened open={shareOpen}>
        <ShareDialog open={shareOpen} onOpenChange={setShareOpen} />
      </OnceOpened>
      {habits.length > 0 && (
        <SummaryStrip
          items={[
            { label: t.dashboard.statBestStreak, value: t.dashboard.streakShort(best?.current ?? 0, best?.unit ?? "day") },
            { label: t.dashboard.statCompletion, value: `${Math.round(rate30 * 100)}%` },
            { label: t.dashboard.statCheckIns, value: String(totalCheckIns) },
          ]}
        />
      )}

      {habits.length === 0 ? (
        <Card className="items-center border-dashed py-12 text-center text-sm text-muted-foreground">{t.progress.empty}</Card>
      ) : (
        <>
          <WeeklyReview review={review} />
          {letter}
          <InsightsCard
            insights={insights}
            habitColors={Object.fromEntries(habits.map((h) => [h.id, h.color]))}
            soon={perDay.size < THRESHOLDS.insights ? { days: perDay.size, of: THRESHOLDS.insights } : undefined}
          />

          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>{t.dashboard.activity}</CardTitle>
                <CardDescription>{t.dashboard.activitySub}</CardDescription>
              </CardHeader>
              <CardContent>
                <Heatmap counts={perDay} max={habits.length} today={today} locale={locale} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>{t.dashboard.last30}</CardTitle>
                <CardDescription>{t.dashboard.last30Sub}</CardDescription>
              </CardHeader>
              <CardContent>
                <ActivityChart data={chartData} max={habits.length} label={t.dashboard.completed} />
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* the achievements live in Profile now (not a main screen) */}
      <Link href="/me#me-achievements" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
        {t.achievements.progressLink(achievements.filter((a) => a.earned).length, achievements.length)}
      </Link>
    </div>
  )
}
