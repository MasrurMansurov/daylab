"use client"

import { CheckIcon, FeatherIcon, GraduationCapIcon, WrenchIcon } from "lucide-react"
import { useOptimistic, useTransition } from "react"
import { toast } from "sonner"

import { toggleHabitLog } from "@/app/actions/habits"
import { repairStreak, repairWithGift } from "@/app/actions/streaks"
import { rateStrength, setGraduated } from "@/app/actions/wellbeing"
import { Notice } from "@/components/notice"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/client"
import { createdOnOf, diffDays, type ISODate } from "@/lib/dates"
import { repairCandidate, weekStart } from "@/lib/streaks"
import { graduation } from "@/lib/strength"
import { cn } from "@/lib/utils"

import { HabitSteps } from "../../dashboard/habit-steps"

type Props = {
  habit: { id: string; name: string; mini_label: string | null; target_per_week: number; graduated_at: string | null; created_at: string; created_on?: string }
  today: ISODate
  /** days done (ISO) and which of them in the mini version */
  done: ISODate[]
  mini: ISODate[]
  /** vacation and repaired days: they keep a streak alive */
  bridges: ISODate[]
  /** a non-gift repair of this habit already this month */
  monthlyRepairUsed: boolean
  spareRepairs: number
  strength: { week: ISODate; score: number }[]
  completion28: number
  steps: { id: string; title: string }[]
  stepsDone: string[]
  paused: boolean
}

/**
 * The habit's own page, today: the check-in (with the mini version and the steps), and
 * what used to crowd Today's card — repairing a streak, "how automatic is it?", moving a
 * habit to autopilot. Same actions, same rules as before; only the place changed.
 */
export function HabitToday({ habit, today, done, mini, bridges, monthlyRepairUsed, spareRepairs, strength, completion28, steps, stepsDone, paused }: Props) {
  const { t } = useI18n()
  const doneSet = new Set(done)
  const [state, setState] = useOptimistic<{ done: boolean; mini: boolean }>({ done: doneSet.has(today), mini: mini.includes(today) })
  const [pending, start] = useTransition()
  const createdOn = createdOnOf(habit)
  const bridgeSet = new Set(bridges)

  const withGift = monthlyRepairUsed && spareRepairs > 0
  const repair = habit.target_per_week >= 7 && !paused ? repairCandidate(doneSet, today, bridgeSet, monthlyRepairUsed && !withGift) : null
  const g = graduation({ createdOn, today, scores: strength.map((s) => s.score), completion28 })
  const askStrength = !habit.graduated_at && diffDays(createdOn, today) >= 7 && strength[0]?.week !== weekStart(today)

  const run = (action: () => Promise<{ ok: boolean; error?: string }>, success?: string) =>
    start(async () => {
      const res = await action()
      if (!res.ok) toast.error(res.error ?? t.common.somethingWrong)
      else if (success) toast.success(success)
    })
  const check = (next: { done: boolean; mini: boolean }) =>
    start(async () => {
      setState(next)
      const res = await toggleHabitLog(habit.id, today, next.done, next.mini)
      if (!res.ok) toast.error(res.error)
    })

  return (
    <section aria-label={t.habitPage.today} className="grid gap-4 rounded-xl border bg-card p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <button
          type="button"
          onClick={() => check({ done: state.mini ? true : !state.done, mini: false })}
          aria-pressed={state.done && !state.mini}
          aria-label={state.done && !state.mini ? t.habit.markUndone(habit.name) : t.habit.markDone(habit.name)}
          className="group/check -m-0.5 flex size-12 shrink-0 items-center justify-center rounded-[14px] transition-transform active:scale-95"
        >
          <span
            className={cn(
              "flex size-11 items-center justify-center rounded-[12px] transition-[background-color,box-shadow]",
              state.done ? cn("bg-primary text-primary-foreground", state.mini && "opacity-55") : "shadow-[inset_0_0_0_2px_var(--color-input)] group-hover/check:shadow-[inset_0_0_0_2px_var(--color-foreground)]"
            )}
          >
            {state.done && <CheckIcon strokeWidth={2.75} className="size-5" />}
          </span>
        </button>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="font-medium">{t.habitPage.today}</p>
          <p className="text-sm text-muted-foreground">{state.mini ? t.habit.miniDoneHint : state.done ? t.habitPage.doneToday : t.habitPage.notYet}</p>
        </div>
        {habit.mini_label && !state.done && (
          <Button variant="outline" disabled={pending} onClick={() => check({ done: true, mini: true })} aria-label={t.habit.markMini(habit.name, habit.mini_label)}>
            <FeatherIcon aria-hidden /> {t.habit.miniDo(habit.mini_label)}
          </Button>
        )}
      </div>

      {steps.length > 0 && <HabitSteps steps={steps} doneIds={stepsDone} state={!state.done ? "none" : state.mini ? "mini" : "full"} today={today} />}

      {repair && (
        <div id="repair" className="scroll-mt-24">
          <Notice
            size="sm"
            icon={WrenchIcon}
            tone="info"
            title={t.repair.offer(repair.streak)}
            action={
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => (withGift ? repairWithGift : repairStreak)(habit.id, repair.day), t.repair.done)}>
                {t.repair.button}
              </Button>
            }
          >
            {withGift ? t.repair.giftHint : t.repair.hint}
          </Notice>
        </div>
      )}

      {askStrength && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-muted/60 px-3 py-2.5">
          <span className="text-sm" title={`1 — ${t.strength.scale[0]} · 5 — ${t.strength.scale[4]}`}>
            {t.strength.ask}
          </span>
          <div role="radiogroup" aria-label={t.strength.ask} className="flex gap-1">
            {t.strength.scale.map((label, i) => (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={false}
                title={label}
                aria-label={`${i + 1}: ${label}`}
                disabled={pending}
                onClick={() => run(() => rateStrength(habit.id, i + 1), t.strength.thanks)}
                className="size-9 rounded-md border bg-card text-sm font-medium tabular-nums transition-colors hover:border-foreground/30"
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {!habit.graduated_at && g.ready && (
        <Notice
          size="sm"
          icon={GraduationCapIcon}
          tone="success"
          title={t.strength.ready(habit.name)}
          action={
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setGraduated(habit.id, true), t.strength.graduated)}>
              {t.strength.graduate}
            </Button>
          }
        />
      )}
      {habit.graduated_at && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <GraduationCapIcon className="size-4" aria-hidden /> {t.strength.graduated}
          <button type="button" className="underline-offset-4 hover:text-foreground hover:underline" disabled={pending} onClick={() => run(() => setGraduated(habit.id, false), t.strength.undo)}>
            {t.strength.undo}
          </button>
        </p>
      )}
    </section>
  )
}
