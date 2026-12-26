"use client"

import { ArchiveIcon, BellIcon, CheckIcon, LockIcon, ClockArrowUpIcon, GraduationCapIcon, RotateCcwIcon, SnowflakeIcon, TreePalmIcon, WrenchIcon, MessageSquarePlusIcon, StickyNoteIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useState, useTransition, type ReactNode, useMemo } from "react"
import { toast } from "sonner"

import { archiveHabit, deleteHabit, restoreHabit } from "@/app/actions/habits"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Habit } from "@/lib/data"
import { ConfettiBurst } from "@/components/confetti-burst"
import { useEarlyTap } from "@/components/early-tap"
import { Link } from "@/components/link"
import { Notice } from "@/components/notice"
import { formatDay } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { addDays, createdOnOf, diffDays, type ISODate } from "@/lib/dates"
import { habitColor } from "@/lib/habit-colors"
import { HISTORY_DAYS } from "@/lib/history"
import { canComeBackToday } from "@/lib/comeback"
import type { PauseReason } from "@/lib/pause"
import { completionRate, countInWeek, FREEZES_PER_MONTH, habitStreak, repairCandidate, weekStart } from "@/lib/streaks"
import { graduation } from "@/lib/strength"
import { rateStrength, setGraduated } from "@/app/actions/wellbeing"
import { repairStreak, repairWithGift } from "@/app/actions/streaks"
import { cn } from "@/lib/utils"

import { HabitFormDialog, NoteDialog, OnceOpened } from "./lazy-dialogs"

import { HabitSteps } from "./habit-steps"
import { StreakGlyph } from "@/components/streak-glyph"

type Props = {
  habit: Habit
  done: ReadonlySet<ISODate>
  /** days done in the mini version */
  mini?: ReadonlySet<ISODate>
  /** vacation days (never break a streak) */
  paused?: ReadonlySet<ISODate>
  /** why a paused day was paused (vacation / ill / rest) */
  pauseReasons?: ReadonlyMap<ISODate, PauseReason>
  /** repaired days of this habit */
  repaired?: ReadonlySet<ISODate>
  /** this habit's monthly repair is already used (a gift repair doesn't count) */
  monthlyRepairUsed?: boolean
  /** spare repairs from accepted invites — usable once the monthly one is gone */
  spareRepairs?: number
  /** weekly "how automatic" reports, newest first */
  strength?: { week: ISODate; score: number }[]
  today: ISODate
  onToggle: (habitId: string, date: ISODate, done: boolean, mini?: boolean) => void
  /** drag handle rendered next to the menu (from the sortable wrapper) */
  dragHandle?: ReactNode
  todayNote?: string
  /** ids of this habit's steps ticked today */
  stepsDone?: string[]
}

/** Streak lengths worth a celebration; everyday check-ins get a quiet pop. */
const MILESTONES = [7, 30, 66, 100, 365]

export function HabitCard({
  habit,
  done,
  mini,
  paused,
  pauseReasons,
  repaired,
  monthlyRepairUsed = false,
  spareRepairs = 0,
  strength = [],
  today,
  onToggle,
  dragHandle,
  todayNote,
  stepsDone = [],
}: Props) {
  const { locale, t } = useI18n()
  const color = habitColor(habit.color)
  const target = habit.target_per_week
  const bridges = useMemo(() => new Set<ISODate>([...(paused ?? []), ...(repaired ?? [])]), [paused, repaired])
  const streak = habitStreak(done, today, target, bridges)
  const createdOn = createdOnOf(habit)
  const graduationState = graduation({
    createdOn: createdOn as ISODate,
    today,
    scores: strength.map((s) => s.score),
    completion28: completionRate(done, today, 28, createdOn, target, bridges),
  })
  // the monthly repair first; when it's used, a spare one from an invite can step in
  const withGift = monthlyRepairUsed && spareRepairs > 0
  const repair = target >= 7 && !paused?.has(today) ? repairCandidate(done, today, bridges, monthlyRepairUsed && !withGift) : null
  // a recent break (last check-in within two weeks) of a streak worth caring about
  const lastDone = [...done].sort().at(-1)
  // yesterday was missed: today's check-in would be a comeback (daily habits)
  const comebackToday = target >= 7 && !habit.graduated_at && !paused?.has(today) && canComeBackToday(done, today, bridges)
  const recentlyBroken =
    !repair && streak.current === 0 && streak.best >= 3 && lastDone !== undefined && lastDone >= addDays(today, -14)
  const thisWeek = countInWeek(done, weekStart(today))
  const doneToday = done.has(today)
  const miniToday = doneToday && Boolean(mini?.has(today))
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

  const [editOpen, setEditOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  // bumped on every check-in → replays the pop + confetti
  const [bursts, setBursts] = useState(0)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  // a tap before the page came alive (slow phone) still opens what was tapped
  useEarlyTap(`note:${habit.id}`, () => setNoteOpen(true))
  useEarlyTap(`menu:${habit.id}`, () => setMenuOpen(true))

  const toggleToday = () => {
    if (!doneToday || miniToday) setBursts((n) => n + 1)
    // mini → full upgrade; otherwise toggle
    onToggle(habit.id, today, miniToday ? true : !doneToday)
  }
  // the check-in itself: an early tap counts once (the script keeps it from React, see src/lib/early-tap-script.ts)
  useEarlyTap(`check:${habit.id}`, toggleToday)
  const [pending, startTransition] = useTransition()

  const run = (action: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    startTransition(async () => {
      const res = await action()
      if (res.ok) toast.success(success)
      else toast.error(res.error ?? t.common.somethingWrong)
    })

  return (
    <Card
      id={`habit-${habit.id}`}
      className={cn(
        // done = the filled circle and today's cell, not a pastel wash over the whole card
        "scroll-mt-24 gap-0 p-4 target:ring-2 target:ring-ring/60"
      )}
    >
      <div className="flex items-start gap-2 sm:gap-3">
        <button
          type="button"
          data-early-tap={`check:${habit.id}`}
          onClick={toggleToday}
          aria-pressed={doneToday && !miniToday}
          aria-label={doneToday && !miniToday ? t.habit.markUndone(habit.name) : t.habit.markDone(habit.name)}
          title={miniToday ? t.habit.miniDoneHint : undefined}
          className={cn(
            // today's cell: the same rounded square as the symbol and the week strip
            "relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-[14px] border-2 transition-[border-color,transform] duration-(--duration-fast) active:scale-95",
            doneToday ? "border-transparent text-white dark:text-background" : "border-input hover:border-foreground/50"
          )}
        >
          {/* the signature moment: the cell fills from its center (instant with reduced motion) */}
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 transition-[transform,opacity] duration-(--duration-base) ease-(--ease-out-soft)",
              color.dot,
              doneToday ? "scale-100 opacity-100" : "scale-0 opacity-0",
              miniToday && "opacity-55"
            )}
          />
          <CheckIcon
            key={bursts}
            strokeWidth={2.75}
            className={cn(
              "relative size-5 transition-opacity delay-75 duration-(--duration-fast)",
              doneToday ? "opacity-100" : "opacity-0"
            )}
          />
          {/* confetti only when the check-in reaches a milestone (7, 30, 66, 100, 365) */}
          {bursts > 0 && doneToday && !miniToday && MILESTONES.includes(streak.current) && <ConfettiBurst key={bursts} count={18} distance={34} />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={cn("size-2 shrink-0 rounded-full", color.dot)} />
            <h3 className="line-clamp-2 min-w-0 font-medium [overflow-wrap:anywhere]">
              <Link href={`/habits/${habit.id}`} className="hover:underline">
                {habit.name}
              </Link>
            </h3>
            {habit.is_private && (
              <span className="shrink-0 text-muted-foreground" title={t.habitForm.privateBadge}>
                <LockIcon className="size-3.5" aria-hidden />
                <span className="sr-only">{t.habitForm.privateBadge}</span>
              </span>
            )}
          </div>
          {(habit.cue || habit.remind_at) && (
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              {habit.cue && (
                <span className="flex min-w-0 items-center gap-1.5" title={t.habit.planTitle}>
                  <ClockArrowUpIcon className={cn("size-3.5 shrink-0", color.text)} aria-hidden />
                  <span className="truncate">{t.habit.when(habit.cue)}</span>
                </span>
              )}
              {habit.remind_at && (
                <span className="flex shrink-0 items-center gap-1 tabular-nums" title={t.habitForm.remindAt}>
                  <BellIcon className={cn("size-3.5", color.text)} aria-hidden />
                  <span className="sr-only">{t.habitForm.remindAt}:</span>
                  {habit.remind_at}
                </span>
              )}
            </p>
          )}
          {habit.description && <p className="mt-0.5 truncate text-sm text-muted-foreground">{habit.description}</p>}
          {habit.mini_label && !doneToday && (
            <button
              type="button"
              onClick={() => {
                setBursts((n) => n + 1)
                onToggle(habit.id, today, true, true)
              }}
              aria-label={t.habit.markMini(habit.name, habit.mini_label)}
              className={cn(
                "mt-1.5 inline-flex max-w-full items-center gap-1 rounded-full border border-dashed px-2 py-0.5 text-xs transition",
                "text-muted-foreground hover:border-solid hover:text-foreground"
              )}
            >
              <span className={cn("size-1.5 shrink-0 rounded-full", color.dot)} />
              <span className="truncate">{t.habit.miniDo(habit.mini_label)}</span>
            </button>
          )}
          {miniToday && (
            <p className="mt-1.5 text-xs text-muted-foreground">
              <span className={cn("mr-1 rounded-full px-1.5 py-0.5 font-medium", color.soft, color.text)}>{t.habit.miniDone}</span>
              {t.habit.miniDoneHint}
            </p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs whitespace-nowrap text-muted-foreground">
            <span className={cn("inline-flex items-center gap-1 font-medium", streak.current > 0 && "text-foreground")}>
              <StreakGlyph empty={streak.current === 0} className={cn("size-3.5", streak.current === 0 ? "text-muted-foreground/60" : "text-streak")} />
              {/* no big "0" after a miss: what was done stays in view (all check-ins, the record next to it) */}
              {streak.current === 0 && streak.best > 0
                ? createdOn >= addDays(today, -(HISTORY_DAYS - 1))
                  ? t.habit.total(done.size)
                  : t.habit.totalHalfYear(done.size)
                : t.habit.streak(streak.current, streak.unit)}
            </span>
            {streak.freezesUsed !== undefined && streak.freezesUsed > 0 && (
              <span
                className="inline-flex items-center gap-0.5 text-info"
                title={t.habit.freezesHint(FREEZES_PER_MONTH - streak.freezesUsed)}
                aria-label={t.habit.freezesHint(FREEZES_PER_MONTH - streak.freezesUsed)}
              >
                <SnowflakeIcon className="size-3.5" />
                {t.habit.freezes(streak.freezesUsed, FREEZES_PER_MONTH)}
              </span>
            )}
            {target < 7 && (
              <span className={cn(thisWeek >= target && "font-medium text-foreground")}>
                {t.habit.thisWeek(Math.min(thisWeek, target), target)}
              </span>
            )}
            <span>
              {t.habit.best}: <span className="font-data">{streak.best}</span>
            </span>
          </div>
        </div>

        {doneToday && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={todayNote ? t.notes.edit : t.notes.add}
            title={todayNote ?? t.notes.add}
            // on a phone it's in the "…" menu: three 44px buttons would leave the name ~40px
            className={cn("max-sm:hidden", todayNote ? color.text : "text-muted-foreground")}
            data-early-tap={`note:${habit.id}`}
            onClick={() => setNoteOpen(true)}
          >
            {todayNote ? <StickyNoteIcon /> : <MessageSquarePlusIcon />}
          </Button>
        )}
        {dragHandle}
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label={t.habit.actions} disabled={pending} data-early-tap={`menu:${habit.id}`} />}
          >
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {doneToday && (
              <DropdownMenuItem className="sm:hidden" onClick={() => setNoteOpen(true)}>
                {todayNote ? <StickyNoteIcon /> : <MessageSquarePlusIcon />} {todayNote ? t.notes.edit : t.notes.add}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <PencilIcon /> {t.common.edit}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                startTransition(async () => {
                  const res = await archiveHabit(habit.id)
                  if (!res.ok) return void toast.error(res.error)
                  toast.success(t.habit.archivedToast(habit.name), {
                    action: { label: t.habit.undo, onClick: () => startTransition(async () => void (await restoreHabit(habit.id))) },
                  })
                })
              }
            >
              <ArchiveIcon /> {t.common.archive}
            </DropdownMenuItem>
            {habit.graduated_at && (
              <DropdownMenuItem onClick={() => run(() => setGraduated(habit.id, false), t.strength.undo)}>
                <RotateCcwIcon /> {t.strength.undo}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2Icon /> {t.common.delete}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {habit.steps && habit.steps.length > 0 && (
        <HabitSteps
          steps={habit.steps}
          doneIds={stepsDone}
          state={!doneToday ? "none" : miniToday ? "mini" : "full"}
          today={today}
          color={color}
        />
      )}

      {doneToday && !habit.graduated_at && diffDays(createdOn, today) >= 7 && strength[0]?.week !== weekStart(today) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg bg-muted/50 px-3 py-2">
          <span className="text-xs text-muted-foreground" title={`1 — ${t.strength.scale[0]} · 5 — ${t.strength.scale[4]}`}>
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
                className="size-7 rounded-md border bg-card text-xs font-medium tabular-nums transition hover:border-foreground/30"
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {!habit.graduated_at && graduationState.ready && (
        <Notice
          size="sm"
          icon={GraduationCapIcon}
          tone="success"
          className="mt-3"
          title={t.strength.ready(habit.name)}
          action={
            <Button size="sm" disabled={pending} onClick={() => run(() => setGraduated(habit.id, true), t.strength.graduated)}>
              {t.strength.graduate}
            </Button>
          }
        />
      )}

      {repair ? (
        <Notice
          size="sm"
          icon={WrenchIcon}
          tone="info"
          className="mt-3"
          title={t.repair.offer(repair.streak)}
          action={
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => run(() => (withGift ? repairWithGift : repairStreak)(habit.id, repair.day), t.repair.done)}
            >
              {t.repair.button}
            </Button>
          }
        >
          {withGift ? t.repair.giftHint : t.repair.hint}
        </Notice>
      ) : recentlyBroken && !doneToday ? (
        <Notice size="sm" className="mt-3">
          {t.comeback.broken(streak.best)}
        </Notice>
      ) : comebackToday ? (
        // one quiet line, not a box — it can show on several cards at once
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <RotateCcwIcon className="size-3.5 shrink-0" aria-hidden /> {t.comeback.nudge}
        </p>
      ) : null}

      {/* last 7 days — click to fix a missed check-in */}
      <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-1.5">
        {week.map((date) => {
          const isDone = done.has(date)
          const isMini = isDone && Boolean(mini?.has(date))
          const isPaused = !isDone && Boolean(paused?.has(date))
          const isRepaired = !isDone && !isPaused && Boolean(repaired?.has(date))
          const isFrozen = !isDone && !isPaused && !isRepaired && Boolean(streak.frozen?.has(date))
          // a check-in already there stays visible and editable, whatever the creation day says
          const beforeCreated = date < createdOn && !isDone
          return (
            <button
              key={date}
              type="button"
              data-day-cell=""
              disabled={beforeCreated}
              onClick={() => onToggle(habit.id, date, !isDone)}
              aria-pressed={isDone}
              // starts with the visible weekday ("Th — Thursday, Nov 19: done"): WCAG 2.5.3 label in name
              aria-label={`${formatDay(locale, date, { weekday: "short" }).slice(0, 2)} — ${
                beforeCreated
                  ? t.habit.beforeStartDay(formatDay(locale, date, { weekday: "long", month: "short", day: "numeric" }))
                  : isPaused
                  ? t.vacation.dayStatus[pauseReasons?.get(date) ?? "vacation"](formatDay(locale, date, { weekday: "long", month: "short", day: "numeric" }))
                  : isRepaired
                    ? t.repair.dayStatus(formatDay(locale, date, { weekday: "long", month: "short", day: "numeric" }))
                    : isFrozen
                  ? t.habit.frozenDay(formatDay(locale, date, { weekday: "long", month: "short", day: "numeric" }))
                  : isMini
                    ? t.habit.miniDayStatus(formatDay(locale, date, { weekday: "long", month: "short", day: "numeric" }))
                    : t.habit.dayStatus(formatDay(locale, date, { weekday: "long", month: "short", day: "numeric" }), isDone)
              }`}
              // min-w-0: seven columns must fit a 320px phone (each day still ≥ 24px wide — WCAG 2.2 AA 2.5.8)
              className="group flex min-w-0 flex-col items-center gap-1"
            >
              <span className={cn("text-[11px] text-muted-foreground", beforeCreated && "opacity-50")}>
                {formatDay(locale, date, { weekday: "short" }).slice(0, 2)}
              </span>
              <span
                className={cn(
                  "flex h-7 w-full items-center justify-center rounded-[7px] transition group-enabled:group-hover:opacity-80",
                  // before the habit existed: not a miss — no cell, only a faint dot
                  beforeCreated
                    ? "bg-transparent"
                    : isDone
                    ? cn(color.soft, color.text, isMini && "opacity-60")
                    : isPaused
                      ? "bg-pause/15 text-warning"
                      : isFrozen || isRepaired
                        ? "bg-freeze/15 text-info"
                        : "bg-muted",
                  date === today && "ring-2 ring-foreground/20 ring-offset-1 ring-offset-background"
                )}
              >
                {beforeCreated && <span className="size-1 rounded-full bg-muted-foreground/30" aria-hidden />}
                {/* not only color: done days carry a check mark */}
                {isDone && <CheckIcon className="size-3.5" strokeWidth={2.5} aria-hidden />}
                {isFrozen && <SnowflakeIcon className="size-3.5" aria-hidden />}
                {isRepaired && <WrenchIcon className="size-3.5" aria-hidden />}
                {isPaused && <TreePalmIcon className="size-3.5" aria-hidden />}
              </span>
            </button>
          )
        })}
      </div>

      <OnceOpened open={editOpen}>
        <HabitFormDialog open={editOpen} onOpenChange={setEditOpen} habit={habit} />
      </OnceOpened>
      <OnceOpened open={noteOpen}>
        <NoteDialog
          open={noteOpen}
          onOpenChange={setNoteOpen}
          habitId={habit.id}
          habitName={habit.name}
          date={today}
          initialNote={todayNote ?? ""}
        />
      </OnceOpened>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.habit.deleteTitle(habit.name)}</DialogTitle>
            <DialogDescription>
              {t.habit.deleteText}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => {
                setDeleteOpen(false)
                run(() => deleteHabit(habit.id), t.habit.deleted)
              }}
            >
              {t.common.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
