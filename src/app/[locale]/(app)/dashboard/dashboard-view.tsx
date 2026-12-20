"use client"

import { DayCharacter } from "@/components/day-character"
import { useEarlyTap } from "@/components/early-tap"
import {
  BellRingIcon,
  ChevronRightIcon,
  GraduationCapIcon,
  HandIcon,
  CircleCheckIcon,
  CloudOffIcon,
  TreePalmIcon,
  PlusIcon,
  Share2Icon,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react"
import { toast } from "sonner"

import { reorderHabits, toggleHabitLog } from "@/app/actions/habits"
import { applyQueue, enqueue, loadQueue, saveQueue, type QueuedToggle } from "@/lib/offline-queue"
import { canComeBackToday, comebackDays, isQuickComeback } from "@/lib/comeback"
import { AchievementBadge } from "@/components/achievement-badge"
import { IconTile } from "@/components/icon-tile"
import { SummaryStrip } from "@/components/summary-strip"
import { ConfettiBurst } from "@/components/confetti-burst"
import { StarterPicker } from "@/components/starter-picker"
import { disclosure, THRESHOLDS, type Journey } from "@/lib/journey"
import { FreshStartCard } from "./fresh-start-card"
import { InvitePrompt } from "./invite-prompt"
import { WrappedBanner } from "./wrapped-banner"
import { PactsCard } from "./pacts-card"
import type { Pact } from "@/lib/pacts"
import type { DayFeeling } from "@/lib/insights"
import { FeelingCard } from "./feeling-card"
import type { Challenge } from "@/lib/challenges"
import { isAnnounced, OPEN_CHALLENGE, type OpenLine } from "@/lib/open-challenge"
import type { RewardItem } from "@/lib/profile-style"
import { labProtocol, type LabLine as LabLineData } from "@/lib/lab"
import { LabLine } from "@/components/lab/lab-line"
import { ChallengesCard } from "@/components/challenges/challenges-card"
import type { Pause, Repair } from "@/lib/data"
import { findInsights } from "@/lib/insights"
import { weeklyReview } from "@/lib/review"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card } from "@/components/ui/card"
import type { Habit, HabitLog } from "@/lib/data"
import { Link } from "@/components/link"
import { Notice } from "@/components/notice"
import { formatDay, localizePath } from "@/i18n"
import { useI18n } from "@/i18n/client"
import type { ISODate } from "@/lib/dates"
import { clientToday } from "@/lib/day-start-client"
import { newlyEarned, type Achievement } from "@/lib/achievements"
import { bridgesFor, completionRate, daysBetween, habitStreak, isDueToday } from "@/lib/streaks"
import { asPauseReason, type PauseReason } from "@/lib/pause"

import { HabitCard } from "./habit-card"
import { AccountNotice } from "./account-notice"
import { HabitFormDialog, OnceOpened, ShareDialog, usePreloadDialogs } from "./lazy-dialogs"
import { SortableHabits } from "./sortable-habits"

type Props = {
  habits: Habit[]
  logs: HabitLog[]
  today: ISODate
  profile: { username: string; display_name: string | null; is_public: boolean } | null
  archivedCount: number
  todayNotes: Record<string, string>
  /** step ids ticked today, per habit */
  todaySteps?: Record<string, string[]>
  achievements: Achievement[]
  pacts: Pact[]
  challenges: Challenge[]
  /** the open challenge line (a month before it starts until it ends) */
  openChallenge?: OpenLine | null
  /** the Lab experiment line (lib/lab.ts labLine) */
  lab?: LabLineData | null
  repairs: Repair[]
  pauses: Pause[]
  strength: Record<string, { week: ISODate; score: number }[]>
  feelings: Record<ISODate, DayFeeling>
  /** who gave a high five / a nudge lately (names) */
  cheers?: { highFives: string[]; nudges: string[] }
  /** spare streak repairs from accepted invites */
  spareRepairs?: number
  /** how far along the person is: what Today shows them (lib/journey.ts) */
  journey: Journey
  /** check-ins ever (server): 0 → the next one is the first */
  totalCheckins: number
}

type Toggle = { habitId: string; date: ISODate; done: boolean; mini?: boolean }

export function DashboardView({ habits: serverHabits, logs, today, profile, archivedCount, todayNotes, todaySteps = {}, achievements, pacts, challenges, repairs, pauses, strength, feelings, cheers, spareRepairs = 0, openChallenge = null, lab = null, journey, totalCheckins }: Props) {
  const { locale, t } = useI18n()
  const openLine = openChallenge && isAnnounced(openChallenge, today) ? <OpenChallengeLine line={openChallenge} /> : null
  // while an experiment still takes people, its invitation comes right after the first check-in
  const show = disclosure(journey, { labJoinUntil: lab?.kind === "invite" ? labProtocol(lab.slug)?.joinUntil : null })
  // someone in an experiment sees its line and the morning rating whatever their check-ins (the pilot)
  const labParticipant = Boolean(lab && lab.kind !== "invite")
  const labLine = lab && (labParticipant || show.labInvite) ? <LabLine line={lab} /> : null
  // the first check-in ever, made just now: a small celebration and the one rule worth knowing
  const [firstCheckIn, setFirstCheckIn] = useState<{ habitId: string; date: ISODate } | null>(null)
  const celebratedFirst = useRef(false)
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  usePreloadDialogs()
  useEarlyTap("new-habit", () => setCreateOpen(true))
  useEarlyTap("share", () => setShareOpen(true))

  // celebrate achievements unlocked by a check-in (the server re-renders with new stats)
  const previous = useRef(achievements)
  // each one once per visit: undone and checked again, it isn't news (and would bury the undo toast)
  const celebrated = useRef(new Set<string>())
  useEffect(() => {
    for (const id of newlyEarned(previous.current, achievements)) {
      if (celebrated.current.has(id)) continue
      celebrated.current.add(id)
      // the very first check-in has its own card on Today: no second "first step" on top
      if (id === "first_checkin" && celebratedFirst.current) continue
      toast.success(t.achievements.unlocked(t.achievements.items[id].name), {
        duration: 6000,
        icon: <AchievementBadge id={id} size={28} className="motion-safe:animate-pop" />,
      })
    }
    previous.current = achievements
  }, [achievements, t])
  const [, startTransition] = useTransition()

  // optimistic order while the new positions are saved
  const [habits, applyOrder] = useOptimistic(serverHabits, (state: Habit[], ids: string[]) =>
    ids.map((id) => state.find((h) => h.id === id)).filter((h): h is Habit => Boolean(h))
  )

  const onReorder = (ids: string[]) => {
    startTransition(async () => {
      applyOrder(ids)
      const res = await reorderHabits(ids)
      if (!res.ok) toast.error(res.error)
    })
  }

  // optimistic check-ins: UI updates instantly, server confirms in the background
  // offline check-ins: queued on the device, shown right away, sent when the connection is back
  const queueKey = `daylab:offline:${profile?.username ?? "me"}`
  const [queue, setQueue] = useState<QueuedToggle[]>([])
  const [online, setOnline] = useState(true)
  // bumped on return to the app → retry sending (Safari has no Background Sync)
  const [flushTick, setFlushTick] = useState(0)
  const flushing = useRef(false)
  const updateQueue = (fn: (q: QueuedToggle[]) => QueuedToggle[]) =>
    setQueue((q) => {
      const next = fn(q)
      saveQueue(queueKey, next)
      return next
    })

  useEffect(() => {
    // read device-only state after hydration (the server can't know it)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQueue(loadQueue(queueKey))
    setOnline(navigator.onLine)
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    const visible = () => {
      if (document.visibilityState !== "visible") return
      setOnline(navigator.onLine)
      setFlushTick((n) => n + 1)
    }
    window.addEventListener("online", on)
    window.addEventListener("offline", off)
    document.addEventListener("visibilitychange", visible)
    return () => {
      window.removeEventListener("online", on)
      window.removeEventListener("offline", off)
      document.removeEventListener("visibilitychange", visible)
    }
  }, [queueKey])

  useEffect(() => {
    if (!online || queue.length === 0 || flushing.current) return
    flushing.current = true
    const pending = [...queue]
    void (async () => {
      let sent = 0
      try {
        for (const item of pending) {
          const res = await toggleHabitLog(item.habitId, item.date, item.done, item.mini)
          if (!res.ok) toast.error(res.error)
          updateQueue((q) =>
            q.filter((x) => x !== item && !(x.habitId === item.habitId && x.date === item.date && x.done === item.done && !x.mini === !item.mini))
          )
          sent++
        }
      } catch {
        // still no connection — keep the rest for the next "online" event
      } finally {
        flushing.current = false
        if (sent) toast.success(t.offline.synced(sent))
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, queue.length, flushTick])

  const baseLogs = useMemo(
    () => applyQueue(logs, queue, (q) => ({ habit_id: q.habitId, log_date: q.date, is_mini: Boolean(q.mini) })),
    [logs, queue]
  )

  const [optimisticLogs, applyToggle] = useOptimistic(baseLogs, (state: HabitLog[], t: Toggle) =>
    t.done
      ? [...state.filter((l) => !(l.habit_id === t.habitId && l.log_date === t.date)), { habit_id: t.habitId, log_date: t.date, is_mini: Boolean(t.mini) }]
      : state.filter((l) => !(l.habit_id === t.habitId && l.log_date === t.date))
  )

  const byHabit = useMemo(() => {
    const map = new Map<string, Set<ISODate>>()
    for (const h of habits) map.set(h.id, new Set())
    for (const l of optimisticLogs) map.get(l.habit_id)?.add(l.log_date)
    return map
  }, [habits, optimisticLogs])

  // days done in the "mini" version, per habit
  const miniByHabit = useMemo(() => {
    const map = new Map<string, Set<ISODate>>()
    for (const l of optimisticLogs) if (l.is_mini) map.set(l.habit_id, (map.get(l.habit_id) ?? new Set()).add(l.log_date))
    return map
  }, [optimisticLogs])

  // vacation days and per-habit repaired days (both keep streaks alive)
  const pausedDays = useMemo(() => bridgesFor("", [], pauses), [pauses])
  const freshHabits = useMemo(
    () =>
      habits.map((h) => ({
        id: h.id,
        name: h.name,
        color: h.color,
        miniLabel: h.mini_label,
        createdOn: h.created_at.slice(0, 10) as ISODate,
        targetPerWeek: h.target_per_week,
        graduated: h.graduated_at !== null,
      })),
    [habits]
  )
  const repairedByHabit = useMemo(() => {
    const map = new Map<string, Set<ISODate>>()
    for (const r of repairs) map.set(r.habit_id, (map.get(r.habit_id) ?? new Set()).add(r.day))
    return map
  }, [repairs])
  const activePause = pauses.find((p) => p.start_date <= today && p.end_date >= today)
  const pauseReason = asPauseReason(activePause?.reason)
  // why each paused day was paused (for the 7-day strip's labels)
  const pauseReasonByDay = useMemo(() => {
    const map = new Map<ISODate, PauseReason>()
    for (const p of pauses) for (const d of daysBetween(p.start_date, p.end_date)) map.set(d, asPauseReason(p.reason))
    return map
  }, [pauses])
  // the monthly repair is used when a non-gift repair falls in this month
  const monthlyRepairUsed = (habitId: string) =>
    repairs.some((r) => r.habit_id === habitId && !r.gift && r.day.startsWith(today.slice(0, 7)))
  const bridgesOf = (habitId: string) => new Set<ISODate>([...pausedDays, ...(repairedByHabit.get(habitId) ?? [])])

  const perDay = useMemo(() => {
    const map = new Map<ISODate, number>()
    for (const [, days] of byHabit) for (const d of days) map.set(d, (map.get(d) ?? 0) + 1)
    return map
  }, [byHabit])

  // bumped when a check-in completes the day → plays the celebration once
  const [celebration, setCelebration] = useState(0)

  const onToggle = (habitId: string, tappedDate: ISODate, tappedDone: boolean, mini = false) => {
    let date = tappedDate
    let done = tappedDone
    // The screen was rendered before midnight and is still open: a tap on
    // "today" means the new day, not yesterday. Re-render for the new day too.
    const nowDay = clientToday()
    if (date === today && nowDay > today) {
      date = nowDay
      done = true
      router.refresh()
    }
    const habit = habits.find((h) => h.id === habitId)
    const days = byHabit.get(habitId)
    // comeback bonus: the first check-in after a missed day is celebrated on its own
    // (freezes and repairs protect a streak; this rewards the return itself)
    if (done && date === today && habit && days && habit.target_per_week >= 7 && canComeBackToday(days, today, bridgesOf(habitId))) {
      const withToday = new Set(days).add(today)
      const n = comebackDays(withToday, bridgesOf(habitId)).length
      const quick = isQuickComeback(withToday, today, bridgesOf(habitId))
      toast.success(t.comeback.title, { description: quick ? t.comeback.quick : t.comeback.text(n), duration: 6000 })
      setCelebration((c) => c + 1)
    }
    // the very first check-in: celebrate it and tell the one rule (once, right here; undo is in it)
    // (once per visit: checked again after an undo, it's an ordinary check-in, whatever the server says yet)
    const first = done && !celebratedFirst.current && totalCheckins === 0 && perDay.size === 0
    if (first) {
      celebratedFirst.current = true
      setFirstCheckIn({ habitId, date })
    }
    if (!done && firstCheckIn?.habitId === habitId && firstCheckIn.date === date) setFirstCheckIn(null)
    // the first week: a check-in can be taken back from the toast too (a tap on the cell also undoes)
    else if (done && !first && habit && journey.activeDays < 7) {
      toast(t.habit.checked(habit.name), {
        id: `checked:${habitId}`,
        duration: 5000,
        action: { label: t.habit.undo, onClick: () => onToggle(habitId, date, false) },
      })
    }
    if (done && date === today && !byHabit.get(habitId)?.has(today)) {
      const stillDue = habits.filter((h) => h.id !== habitId && isDueToday(byHabit.get(h.id)!, today, h.target_per_week))
      if (stillDue.length === 0) setCelebration((n) => n + 1)
    }
    if (!navigator.onLine) {
      // ask the browser not to evict the queue (iOS clears storage of unused sites)
      navigator.storage?.persist?.().catch(() => {})
      return void updateQueue((q) => enqueue(q, { habitId, date, done, mini }))
    }
    startTransition(async () => {
      applyToggle({ habitId, date, done, mini })
      try {
        const res = await toggleHabitLog(habitId, date, done, mini)
        if (!res.ok) toast.error(res.error)
        else if ("reward" in res) showReward(res.reward)
      } catch {
        // the request never reached the server: keep it for later
        updateQueue((q) => enqueue(q, { habitId, date, done, mini }))
      }
    })
  }

  // a surprise reward (rare, decided by the database): say what it is and where it lives — no fanfare
  function showReward(item: RewardItem) {
    const [kind, key] = item.split(":") as ["banner" | "accent", string]
    const name = (t.appearance.names[kind] as Record<string, string>)[key] ?? key
    toast(t.surprise[kind](name), {
      description: t.surprise.text,
      duration: 10_000,
      action: { label: t.surprise.open, onClick: () => router.push(localizePath(locale, "/settings#appearance")) },
    })
  }

  const doneToday = habits.filter((h) => byHabit.get(h.id)?.has(today)).length
  // nothing is "due" on vacation
  // graduated habits run on autopilot — never "due"
  const activeHabits = habits.filter((h) => !h.graduated_at)
  const autopilot = habits.filter((h) => h.graduated_at)
  const leftNow = activePause ? 0 : activeHabits.filter((h) => isDueToday(byHabit.get(h.id)!, today, h.target_per_week)).length

  // "N left today" on the installed app's icon
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> }
    if (!nav.setAppBadge) return
    void (leftNow > 0 ? nav.setAppBadge(leftNow) : nav.clearAppBadge?.())?.catch(() => {})
  }, [leftNow])

  // a check-in from a notification button → fetch fresh data
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "checked-in") router.refresh()
    }
    navigator.serviceWorker.addEventListener("message", onMessage)
    return () => navigator.serviceWorker.removeEventListener("message", onMessage)
  }, [router])
  // weekly habits whose target is already met aren't "left" for today
  const leftToday = activeHabits.filter((h) => isDueToday(byHabit.get(h.id)!, today, h.target_per_week)).length
  const best = habits
    .map((h) => habitStreak(byHabit.get(h.id)!, today, h.target_per_week, bridgesOf(h.id)))
    .sort((a, b) => (b.unit === "day" ? b.current : b.current * 7) - (a.unit === "day" ? a.current : a.current * 7))[0]
  const bestStreak = t.dashboard.streakShort(best?.current ?? 0, best?.unit ?? "day")
  const rate30 = habits.length
    ? habits.reduce((s, h) => s + completionRate(byHabit.get(h.id)!, today, 30, h.created_at.slice(0, 10), h.target_per_week, bridgesOf(h.id)), 0) /
      habits.length
    : 0
  const review = useMemo(
    () =>
      weeklyReview(
        habits.map((h) => ({
          id: h.id,
          name: h.name,
          target: h.target_per_week,
          createdOn: h.created_at.slice(0, 10) as ISODate,
          done: byHabit.get(h.id)!,
        })),
        today
      ),
    [habits, byHabit, today]
  )
  const insights = useMemo(
    () =>
      findInsights(
        habits.map((h) => ({
          id: h.id,
          name: h.name,
          target: h.target_per_week,
          createdOn: h.created_at.slice(0, 10) as ISODate,
          done: byHabit.get(h.id)!,
          hasPlan: Boolean(h.cue),
        })),
        today,
        3,
        new Map(Object.entries(feelings) as [ISODate, DayFeeling][])
      ),
    [habits, byHabit, today, feelings]
  )
  const totalCheckIns = [...perDay.values()].reduce((a, b) => a + b, 0)

  const name = profile?.display_name || profile?.username

  return (
    // one column, like a list you work through — not a dashboard of cards
    <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            {formatDay(locale, today, { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            {habits.length === 0 ? (
              t.dashboard.welcome(name)
            ) : activePause && leftToday > 0 ? (
              t.vacation.heading[pauseReason]
            ) : leftToday === 0 ? (
              <>
                {t.dashboard.allDone}
                {/* a quiet "done": confetti is kept for streak milestones */}
                <span key={celebration} className={cn("inline-flex", celebration > 0 && "motion-safe:animate-pop")}>
                  <DayCharacter pose="done" size={30} />
                  {/* without the character (switched off): the quiet check stays */}
                  <CircleCheckIcon aria-hidden className="day-character-fallback size-7 text-done" />
                </span>
              </>
            ) : (
              t.dashboard.leftToday(leftToday)
            )}
          </h1>
        </div>
        <div className="flex gap-2">
          {habits.length > 0 && show.share && (
            <Button variant="outline" data-early-tap="share" onClick={() => setShareOpen(true)}>
              <Share2Icon aria-hidden /> <span className="max-sm:sr-only">{t.share.button}</span>
            </Button>
          )}
          {/* with habits on the screen, checking them in is the job: the add button steps back */}
          <Button variant={habits.length > 0 ? "outline" : "default"} data-early-tap="new-habit" onClick={() => setCreateOpen(true)}>
            <PlusIcon /> {t.dashboard.newHabit}
          </Button>
        </div>
      </div>
      <AccountNotice />
      {firstCheckIn && (
        <FirstCheckIn onClose={() => setFirstCheckIn(null)} onUndo={() => onToggle(firstCheckIn.habitId, firstCheckIn.date, false)} />
      )}
      <OnceOpened open={shareOpen}>
        <ShareDialog open={shareOpen} onOpenChange={setShareOpen} />
      </OnceOpened>

      {/* friends: one quiet line, not a notification center */}
      {cheers && (cheers.highFives.length > 0 || (cheers.nudges.length > 0 && leftToday > 0)) && (
        <div className="-mt-4 grid gap-1 text-sm text-muted-foreground">
          {cheers.highFives.length > 0 && (
            <p className="flex items-center gap-2">
              <HandIcon className="size-4 shrink-0 -rotate-12 text-streak" fill="currentColor" aria-hidden />
              {t.cheers.highFives(cheers.highFives)}
            </p>
          )}
          {cheers.nudges.length > 0 && leftToday > 0 && (
            <p className="flex items-center gap-2">
              <BellRingIcon className="size-4 shrink-0" aria-hidden />
              {t.cheers.nudges(cheers.nudges)}
            </p>
          )}
        </div>
      )}

      {habits.length === 0 ? (
        <>
          <Card className="gap-5 px-4 py-6 sm:px-6">
            <div className="flex items-start gap-3">
              <DayCharacter pose="open" size={40} className="mt-0.5" />
              <div className="grid gap-1">
                <h2 className="font-medium">{t.start.title}</h2>
                <p className="max-w-md text-sm text-muted-foreground">{t.start.subtitle}</p>
              </div>
            </div>
            <StarterPicker />
          </Card>
          {/* someone who signed up from the challenge page starts here, with no habits yet: the way back */}
          {openLine}
          {labLine}
          {/* an experiment participant rates the morning here even with no habits — that rating is the result */}
          {lab && lab.kind !== "invite" && <FeelingCard today={feelings[today] ?? { mood: null, energy: null }} />}
        </>
      ) : (
        <>
          {activePause && (
            <Notice
              role="status"
              icon={TreePalmIcon}
              tone="info"
              title={t.vacation.active[pauseReason](formatDay(locale, activePause.end_date, { month: "long", day: "numeric" }))}
              action={
                <Button size="sm" variant="outline" render={<Link href="/settings#vacation" />}>
                  {t.vacation.end[pauseReason]}
                </Button>
              }
            />
          )}

          {(!online || queue.length > 0) && (
            <Notice
              role="status"
              icon={CloudOffIcon}
              tone="warning"
              title={online ? t.offline.syncing(queue.length) : t.offline.offline(queue.length)}
            />
          )}

          <SortableHabits
            habits={activeHabits}
            onReorder={onReorder}
            renderHabit={(h, dragHandle) => (
              <HabitCard
                habit={h}
                done={byHabit.get(h.id)!}
                mini={miniByHabit.get(h.id)}
                paused={pausedDays}
                pauseReasons={pauseReasonByDay}
                repaired={repairedByHabit.get(h.id)}
                monthlyRepairUsed={monthlyRepairUsed(h.id)}
                spareRepairs={spareRepairs}
                strength={strength[h.id]}
                today={today}
                onToggle={onToggle}
                todayNote={todayNotes[h.id]}
                stepsDone={todaySteps[h.id]}
                dragHandle={activeHabits.length > 1 ? dragHandle : undefined}
              />
            )}
          />

          {autopilot.length > 0 && (
            <details className="group rounded-xl border bg-card">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                <IconTile icon={GraduationCapIcon} tone="emerald" size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {t.strength.autopilot} <span className="text-muted-foreground tabular-nums">· {autopilot.length}</span>
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{t.strength.autopilotSub}</span>
                </span>
                <ChevronRightIcon className="size-5 text-muted-foreground transition group-open:rotate-90" />
              </summary>
              <div className="grid gap-3 px-4 pb-4">
                {autopilot.map((h) => (
                  <HabitCard
                    key={h.id}
                    habit={h}
                    done={byHabit.get(h.id)!}
                    mini={miniByHabit.get(h.id)}
                    paused={pausedDays}
                pauseReasons={pauseReasonByDay}
                    repaired={repairedByHabit.get(h.id)}
                    monthlyRepairUsed={monthlyRepairUsed(h.id)}
                    spareRepairs={spareRepairs}
                    today={today}
                    onToggle={onToggle}
                    todayNote={todayNotes[h.id]}
                stepsDone={todaySteps[h.id]}
                  />
                ))}
              </div>
            </details>
          )}

          {/* a landmark today (a new week, month, year, the end of a break) and habits gone quiet */}
          <FreshStartCard today={today} habits={freshHabits} done={byHabit} paused={pausedDays} pauses={pauses} />

          {/* the numbers come after the habits: checking in is the job of this screen (not in the first days: all zeros) */}
          {show.stats && (
            <SummaryStrip
              items={[
                { label: t.dashboard.statToday, value: `${doneToday}/${habits.length}` },
                { label: t.dashboard.statBestStreak, value: bestStreak },
                { label: t.dashboard.statCompletion, value: `${Math.round(rate30 * 100)}%` },
                { label: t.dashboard.statCheckIns, value: String(totalCheckIns) },
              ]}
            />
          )}

          {show.wrapped && <WrappedBanner today={today} />}

          {/* the best moment to ask: a check-in just made, and no shared streak yet (not in the first days) */}
          {show.invite && doneToday > 0 && pacts.length === 0 && (
            <InvitePrompt habits={habits.map((h) => ({ id: h.id, name: h.name, color: h.color }))} />
          )}

          <FeelingCard today={feelings[today] ?? { mood: null, energy: null }} />

          {pacts.length > 0 && (
            <PactsCard
              pacts={pacts}
              byHabit={byHabit}
              today={today}
              habits={habits.map((h) => ({ id: h.id, name: h.name, color: h.color }))}
            />
          )}
          {challenges.length > 0 && (
            <ChallengesCard challenges={challenges} habits={habits.map((h) => ({ id: h.id, name: h.name, color: h.color }))} />
          )}

          {(show.openChallenge || openChallenge?.joined) && openLine}
          {labLine}

          <Link
            href="/progress"
            className="group flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm transition-colors hover:bg-muted/50"
          >
            <span className="font-medium">{t.progress.teaserTitle}</span>
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              {!show.insights
                ? t.progress.teaserSoonShort(show.insightsProgress, THRESHOLDS.insights)
                : review.rate === null
                  ? t.progress.teaserEmpty
                  : t.progress.teaser(Math.round(review.rate * 100), insights.length)}
            </span>
            <ChevronRightIcon className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" />
          </Link>

          {archivedCount > 0 && (
            <p className="-mt-4 text-center text-sm">
              <Link href="/archive" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {t.dashboard.archivedLink(archivedCount)}
              </Link>
            </p>
          )}

          {show.profile && profile && !profile.is_public && (
            <p className="text-center text-sm text-muted-foreground">
              {t.dashboard.makePublicPrompt}{" "}
              <Link href="/settings" className="font-medium text-foreground underline underline-offset-4">
                {t.dashboard.makePublicLink}
              </Link>
            </p>
          )}
        </>
      )}

      <OnceOpened open={createOpen}>
        <HabitFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      </OnceOpened>
    </div>
  )
}

/** One quiet row, like the Progress teaser: an invitation before you're in, your count after. */
function OpenChallengeLine({ line }: { line: OpenLine }) {
  const { t } = useI18n()
  const c = t.openChallenge
  const text = !line.joined ? c.dashJoin : line.phase === "upcoming" ? c.dashIn(line.daysTo) : c.dashActive(line.days)
  return (
    <Link
      href={`/c/${OPEN_CHALLENGE}`}
      className="group flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm transition-colors hover:bg-muted/50"
    >
      <span className="min-w-0 flex-1 truncate">{text}</span>
      {!line.joined && <span className="text-muted-foreground">{c.dashJoinCta}</span>}
      <ChevronRightIcon className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" />
    </Link>
  )
}

/** The first check-in ever: a small moment (still with reduced motion) and the forgiving rule. */
function FirstCheckIn({ onClose, onUndo }: { onClose: () => void; onUndo: () => void }) {
  const { t } = useI18n()
  const f = t.firstCheckIn
  return (
    <Card role="status" className="gap-3 px-4 py-5 sm:px-6">
      <div className="flex items-start gap-3">
        <span className="relative inline-flex">
          <DayCharacter pose="done" size={40} className="motion-safe:animate-pop" />
          <CircleCheckIcon aria-hidden className="day-character-fallback size-9 text-done" />
          <ConfettiBurst count={16} distance={36} />
        </span>
        <div className="grid gap-1">
          <h2 className="font-medium">{f.title}</h2>
          <p className="text-sm text-muted-foreground">{f.tomorrow}</p>
        </div>
      </div>
      <div className="grid gap-1 rounded-lg bg-muted/60 px-3 py-2.5 text-sm">
        <p className="font-medium">{f.ruleTitle}</p>
        <p className="text-muted-foreground">{f.rule}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onClose}>
          {f.close}
        </Button>
        <Button variant="ghost" className="text-muted-foreground" onClick={onUndo}>
          {f.undo}
        </Button>
      </div>
    </Card>
  )
}
