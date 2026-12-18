"use client"

import { useEffect, useOptimistic, useTransition } from "react"
import { toast } from "sonner"

import { decideExperiment, joinExperiment, leaveExperiment, markNight, revealedExperiment } from "@/app/actions/lab"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/client"
import type { ISODate } from "@/lib/dates"
import { cn } from "@/lib/utils"

export function JoinExperimentButton({ slug }: { slug: string }) {
  const { t } = useI18n()
  const [pending, start] = useTransition()
  return (
    <Button
      size="lg"
      className="h-11 w-full sm:w-fit"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await joinExperiment(slug)
          if (res.ok) toast.success(res.message ?? t.lab.joined)
          else toast.error(res.error)
        })
      }
    >
      {t.lab.join}
    </Button>
  )
}

export function LeaveExperimentButton({ slug }: { slug: string }) {
  const { t } = useI18n()
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      className="w-fit text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
      onClick={() =>
        start(async () => {
          const res = await leaveExperiment(slug)
          if (res.ok) toast(res.message ?? t.lab.left)
          else toast.error(res.error)
        })
      }
    >
      {t.lab.leave}
    </button>
  )
}

/**
 * "Did it happen last night?" — two quiet choices, tap again to clear. Only
 * asked about "phone outside" nights; shown next to the result, never used to
 * filter it.
 */
export function NightTap({ slug, night, value }: { slug: string; night: ISODate; value: boolean | null }) {
  const { t } = useI18n()
  const [shown, setShown] = useOptimistic(value)
  const [, start] = useTransition()
  const set = (v: boolean) =>
    start(async () => {
      const next = shown === v ? null : v
      setShown(next)
      const res = await markNight(slug, night, next)
      if (!res.ok) toast.error(res.error)
    })
  return (
    <div role="group" aria-label={t.lab.didIt} className="flex flex-wrap items-center gap-2 text-sm">
      <span className="basis-full text-muted-foreground sm:basis-auto">{t.lab.didIt}</span>
      {([true, false] as const).map((v) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={shown === v}
          onClick={() => set(v)}
          className={cn(
            "rounded-md border px-2.5 py-1 transition-colors",
            shown === v ? "border-foreground/40 bg-muted font-medium" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {v ? t.lab.yes : t.lab.no}
        </button>
      ))}
    </div>
  )
}

/** Counts the first time someone sees their result (once per device). */
export function RevealSeen({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `daylab:lab:revealed:${slug}`
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, "1")
    } catch {
      return
    }
    void revealedExperiment(slug)
  }, [slug])
  return null
}

/** After the reveal: keep it, drop it, or run it again (rolling protocols only). */
export function DecisionButtons({ slug, canRepeat }: { slug: string; canRepeat: boolean }) {
  const { t } = useI18n()
  const [pending, start] = useTransition()
  const choices = canRepeat ? (["keep", "drop", "repeat"] as const) : (["keep", "drop"] as const)
  return (
    <div className="flex flex-wrap gap-2">
      {choices.map((choice) => (
        <Button
          key={choice}
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await decideExperiment(slug, choice)
              if (res.ok) toast.success(res.message ?? t.lab.decided[choice])
              else toast.error(res.error)
            })
          }
        >
          {t.lab.decide[choice]}
        </Button>
      ))}
    </div>
  )
}
