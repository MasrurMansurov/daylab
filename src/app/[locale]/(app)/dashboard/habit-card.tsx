"use client"

import { ArchiveIcon, ArrowDownIcon, ArrowUpIcon, CheckIcon, FeatherIcon, LockIcon, RotateCcwIcon, SnowflakeIcon, TreePalmIcon, WrenchIcon, MessageSquarePlusIcon, StickyNoteIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useState, useTransition, type ReactNode, useMemo } from "react"
import { toast } from "sonner"

import { archiveHabit, deleteHabit, restoreHabit } from "@/app/actions/habits"
import { Button } from "@/components/ui/button"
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
import { formatDay } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { addDays, createdOnOf, type ISODate } from "@/lib/dates"
import { habitColor } from "@/lib/habit-colors"
import { HISTORY_DAYS } from "@/lib/history"
import { canComeBackToday } from "@/lib/comeback"
import type { PauseReason } from "@/lib/pause"
import { countInWeek, habitStreak, repairCandidate, weekStart } from "@/lib/streaks"
import { setGraduated } from "@/app/actions/wellbeing"
import { cn } from "@/lib/utils"

import { HabitFormDialog, NoteDialog, OnceOpened } from "./lazy-dialogs"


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
  /** the order without dragging: "Move up / Move down" in the menu */
  move?: { up?: () => void; down?: () => void }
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
  today,
  onToggle,
  dragHandle,
  todayNote,
  move,
}: Props) {
  const { locale, t } = useI18n()
  const color = habitColor(habit.color)
  const target = habit.target_per_week
  const bridges = useMemo(() => new Set<ISODate>([...(paused ?? []), ...(repaired ?? [])]), [paused, repaired])
  const streak = habitStreak(done, today, target, bridges)
  const createdOn = createdOnOf(habit)
  // the monthly repair first; when it's used, a spare one from an invite can step in
  const withGift = monthlyRepairUsed && spareRepairs > 0
  const repair = target >= 7 && !paused?.has(today) ? repairCandidate(done, today, bridges, monthlyRepairUsed && !withGift) : null
  // yesterday was missed: today's check-in would be a comeback (daily habits)
  const comebackToday = target >= 7 && !habit.graduated_at && !paused?.has(today) && canComeBackToday(done, today, bridges)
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

  const dayLabel = (date: ISODate) => formatDay(locale, date, { weekday: "short" }).slice(0, 2)
  const longDay = (date: ISODate) => formatDay(locale, date, { weekday: "long", month: "short", day: "numeric" })

  // the one line under the name: the streak — or, when it matters more, the way back
  const yesterday = addDays(today, -1)
  const keptYesterday = !doneToday && Boolean(streak.frozen?.has(yesterday))
  const line = repair ? (
    <Link href={`/habits/${habit.id}#repair`} className="inline-flex min-h-6 items-center text-foreground underline-offset-4 hover:underline">
      {t.repair.offer(repair.streak)}
    </Link>
  ) : keptYesterday ? (
    // a freeze covered yesterday: the streak is safe
    <>
      <span className="text-foreground">{t.habit.streak(streak.current, streak.unit)}</span> · {t.habit.missedKept}
    </>
  ) : comebackToday && !doneToday ? (
    t.habit.missedRestart
  ) : streak.current === 0 && streak.best > 0 ? (
    createdOn >= addDays(today, -(HISTORY_DAYS - 1)) ? t.habit.total(done.size) : t.habit.totalHalfYear(done.size)
  ) : (
    <>
      <span className={cn(streak.current > 0 && "text-foreground")}>{t.habit.streak(streak.current, streak.unit)}</span>
      {target < 7 && <> · {t.habit.thisWeek(Math.min(thisWeek, target), target)}</>}
    </>
  )

  return (
    <div
      id={`habit-${habit.id}`}
      data-habit-row=""
      className="grid scroll-mt-24 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3.5 target:bg-accent/60 md:grid-cols-[auto_minmax(0,1fr)_auto_auto] md:gap-x-5"
    >
      <button
        type="button"
        data-early-tap={`check:${habit.id}`}
        onClick={toggleToday}
        aria-pressed={doneToday && !miniToday}
        aria-label={doneToday && !miniToday ? t.habit.markUndone(habit.name) : t.habit.markDone(habit.name)}
        title={miniToday ? t.habit.miniDoneHint : undefined}
        // the target is 48×48; the square inside is 44×44 in both states (an inset outline, then a fill of the same box)
        className="group/check -m-0.5 flex size-12 shrink-0 items-center justify-center rounded-[14px] transition-transform duration-(--duration-fast) active:scale-95"
      >
        <span
          className={cn(
            "relative flex size-11 items-center justify-center overflow-hidden rounded-[12px] transition-shadow duration-(--duration-fast)",
            doneToday ? "text-primary-foreground" : "shadow-[inset_0_0_0_2px_var(--color-input)] group-hover/check:shadow-[inset_0_0_0_2px_var(--color-foreground)]"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 bg-primary transition-[transform,opacity] duration-(--duration-base) ease-(--ease-out-soft)",
              doneToday ? "scale-100 opacity-100" : "scale-0 opacity-0",
              miniToday && "opacity-55"
            )}
          />
          <CheckIcon
            key={bursts}
            strokeWidth={2.75}
            className={cn("relative size-5 transition-opacity delay-75 duration-(--duration-fast)", doneToday ? "opacity-100" : "opacity-0")}
          />
          {bursts > 0 && doneToday && !miniToday && MILESTONES.includes(streak.current) && <ConfettiBurst key={bursts} count={18} distance={34} />}
        </span>
      </button>

      <div className="min-w-0">
        <h3 className="flex min-w-0 items-start gap-2 font-medium">
          {/* the habit's own colour: only this small dot */}
          <span className={cn("mt-[0.5lh] size-2 shrink-0 -translate-y-1/2 rounded-full", color.dot)} aria-hidden />
          {/* the name wraps, never cut with "…"; min-h-6: not the 44px touch minimum of standalone links */}
          <Link href={`/habits/${habit.id}`} className="min-h-6 min-w-0 [overflow-wrap:anywhere] hover:underline">
            {habit.name}
          </Link>
          {habit.is_private && (
            <span className="shrink-0 text-muted-foreground" title={t.habitForm.privateBadge}>
              <LockIcon className="mt-[0.5lh] size-3.5 -translate-y-1/2" aria-hidden />
              <span className="sr-only">{t.habitForm.privateBadge}</span>
            </span>
          )}
          {todayNote && <StickyNoteIcon className="mt-[0.5lh] size-3.5 shrink-0 -translate-y-1/2 text-muted-foreground" aria-label={t.notes.edit} />}
        </h3>
        <p className="mt-0.5 text-sm text-pretty text-muted-foreground tabular-nums">
          {miniToday ? (
            // the mini version counts for the streak: say both
            <>
              <span className="text-foreground">{t.habit.streak(streak.current, streak.unit)}</span> · {t.habit.miniDoneHint}
            </>
          ) : (
            line
          )}
        </p>
      </div>

      {/* last 7 days — tap to fix a missed check-in. Done = coral, missed = grey, never red */}
      <div className="col-span-3 row-start-2 grid grid-cols-7 gap-1 md:col-span-1 md:row-start-auto md:w-[18.5rem] md:gap-1.5">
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
              aria-label={`${dayLabel(date)} — ${
                beforeCreated
                  ? t.habit.beforeStartDay(longDay(date))
                  : isPaused
                    ? t.vacation.dayStatus[pauseReasons?.get(date) ?? "vacation"](longDay(date))
                    : isRepaired
                      ? t.repair.dayStatus(longDay(date))
                      : isFrozen
                        ? t.habit.frozenDay(longDay(date))
                        : isMini
                          ? t.habit.miniDayStatus(longDay(date))
                          : t.habit.dayStatus(longDay(date), isDone)
              }`}
              // min-w-0: seven columns must fit a 320px phone (each day still ≥ 24px wide — WCAG 2.2 AA 2.5.8)
              className="group flex min-w-0 flex-col items-center gap-1"
            >
              <span className={cn("text-[11px] text-muted-foreground", date === today && "font-medium text-foreground", beforeCreated && "opacity-50")}>
                {dayLabel(date)}
              </span>
              <span
                className={cn(
                  "flex h-7 w-full items-center justify-center rounded-[7px] transition-opacity group-enabled:group-hover:opacity-80",
                  beforeCreated
                    ? "bg-transparent"
                    : isDone
                      ? cn("bg-done-soft text-done", isMini && "opacity-60")
                      : // paused, frozen and repaired days are kept, not missed: grey with a small sign
                        isPaused || isFrozen || isRepaired
                        ? "bg-muted text-muted-foreground"
                        : "bg-muted",
                  date === today && "shadow-[inset_0_0_0_1.5px_var(--color-foreground)]"
                )}
              >
                {beforeCreated && <span className="size-1 rounded-full bg-muted-foreground/30" aria-hidden />}
                {/* not only colour: done days carry a check mark */}
                {isDone && <CheckIcon className="size-3.5" strokeWidth={2.5} aria-hidden />}
                {isFrozen && <SnowflakeIcon className="size-3.5" aria-hidden />}
                {isRepaired && <WrenchIcon className="size-3.5" aria-hidden />}
                {isPaused && <TreePalmIcon className="size-3.5" aria-hidden />}
              </span>
            </button>
          )
        })}
      </div>

      <div className="col-start-3 row-start-1 flex items-center md:col-start-4">
        {dragHandle && <span className="max-md:hidden">{dragHandle}</span>}
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label={t.habit.actions} disabled={pending} data-early-tap={`menu:${habit.id}`} className="text-muted-foreground" />}
          >
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {habit.mini_label && !doneToday && (
              <DropdownMenuItem
                onClick={() => {
                  setBursts((n) => n + 1)
                  onToggle(habit.id, today, true, true)
                }}
                aria-label={t.habit.markMini(habit.name, habit.mini_label)}
              >
                <FeatherIcon /> {t.habit.miniDo(habit.mini_label)}
              </DropdownMenuItem>
            )}
            {doneToday && (
              <DropdownMenuItem onClick={() => setNoteOpen(true)}>
                {todayNote ? <StickyNoteIcon /> : <MessageSquarePlusIcon />} {todayNote ? t.notes.edit : t.notes.add}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <PencilIcon /> {t.common.edit}
            </DropdownMenuItem>
            {move?.up && (
              <DropdownMenuItem onClick={move.up}>
                <ArrowUpIcon /> {t.habit.moveUp}
              </DropdownMenuItem>
            )}
            {move?.down && (
              <DropdownMenuItem onClick={move.down}>
                <ArrowDownIcon /> {t.habit.moveDown}
              </DropdownMenuItem>
            )}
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
              <Trash2Icon aria-hidden /> {t.common.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
