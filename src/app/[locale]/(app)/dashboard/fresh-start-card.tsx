"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import { toast } from "sonner"

import { track } from "@/app/actions/analytics"
import { archiveHabit, restoreHabit } from "@/app/actions/habits"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/client"
import type { ISODate } from "@/lib/dates"
import { freshStart, type FreshHabit } from "@/lib/fresh-start"
import { habitColor } from "@/lib/habit-colors"
import { cn } from "@/lib/utils"

/** per device: when the card was last shown / hidden (a cap and a dismissal, nothing more) */
const SHOWN_KEY = "daylab:fresh-start:shown"
const HIDDEN_KEY = "daylab:fresh-start:hidden"

function read(key: string): ISODate | null {
  try {
    return (localStorage.getItem(key) as ISODate | null) ?? null
  } catch {
    return null
  }
}
function write(key: string, value: ISODate) {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

type Habit = FreshHabit & { name: string; color: string; miniLabel: string | null }

/**
 * "A new chapter starts today" (lib/fresh-start.ts): on a landmark, the habits
 * that went quiet, each with two honest ways forward — today (with its mini
 * version, if there is one) or let it go. Sits under the habit list: it appears
 * after the page loads (the cap lives on the device) and must not push the
 * list under someone's thumb.
 */
export function FreshStartCard({
  today,
  habits,
  done,
  paused,
  pauses,
}: {
  today: ISODate
  habits: Habit[]
  done: ReadonlyMap<string, ReadonlySet<ISODate>>
  paused: ReadonlySet<ISODate>
  pauses: readonly { start_date: string; end_date: string }[]
}) {
  const { t } = useI18n()
  const f = t.freshStart
  // null until mounted: the cap is read from this device
  const [device, setDevice] = useState<{ lastShown: ISODate | null; hidden: boolean } | null>(null)
  const [gone, setGone] = useState<Set<string>>(new Set())
  const [pending, start] = useTransition()

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage after hydration
    setDevice({ lastShown: read(SHOWN_KEY), hidden: read(HIDDEN_KEY) === today })
  }, [today])

  const fresh = useMemo(
    () => (device && !device.hidden ? freshStart({ today, habits, done, paused, pauses, lastShown: device.lastShown }) : null),
    [device, today, habits, done, paused, pauses]
  )

  // counted once per landmark day and device
  useEffect(() => {
    if (!fresh || device?.lastShown === today) return
    write(SHOWN_KEY, today)
    void track("fresh_start_shown", { landmark: fresh.landmark, quiet: fresh.quiet.length })
  }, [fresh, device, today])

  const rows = fresh?.quiet.filter((q) => !gone.has(q.id)) ?? []
  if (!fresh || rows.length === 0) return null
  const byId = new Map(habits.map((h) => [h.id, h]))

  const goToday = (id: string) => {
    void track("fresh_start_acted", { landmark: fresh.landmark, action: "today" })
    const card = document.getElementById(`habit-${id}`)
    card?.scrollIntoView({ behavior: "smooth", block: "center" })
    card?.querySelector<HTMLButtonElement>("button[aria-pressed]")?.focus({ preventScroll: true })
  }

  const letGo = (habit: Habit) =>
    start(async () => {
      const res = await archiveHabit(habit.id)
      if (!res.ok) return void toast.error(res.error)
      setGone((g) => new Set(g).add(habit.id))
      void track("fresh_start_acted", { landmark: fresh.landmark, action: "let_go" })
      toast(f.letGoDone(habit.name), {
        action: { label: f.undo, onClick: () => void restoreHabit(habit.id) },
      })
    })

  return (
    <section aria-labelledby="fresh-start" className="grid gap-4 rounded-xl border bg-card px-4 py-4 text-sm shadow-xs sm:px-5">
      <div className="flex items-start justify-between gap-4">
        <div className="grid gap-1">
          <h2 id="fresh-start" className="font-medium">
            {f.title[fresh.landmark]}
          </h2>
          <p className="text-muted-foreground">{f.text}</p>
        </div>
        <button
          type="button"
          className="shrink-0 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          onClick={() => {
            write(HIDDEN_KEY, today)
            setDevice((d) => (d ? { ...d, hidden: true } : d))
          }}
        >
          {f.hide}
        </button>
      </div>
      <ul className="grid gap-2">
        {rows.map((q) => {
          const habit = byId.get(q.id)!
          return (
            <li key={q.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2.5">
              <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", habitColor(habit.color).dot)} />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="[overflow-wrap:anywhere] font-medium">{habit.name}</span>
                <span className="text-xs text-muted-foreground">
                  {f.quiet(q.quietDays)}
                  {habit.miniLabel && <> · {f.mini(habit.miniLabel)}</>}
                </span>
              </span>
              <span className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => goToday(q.id)}>
                  {f.today}
                </Button>
                <Button size="sm" variant="ghost" disabled={pending} onClick={() => letGo(habit)}>
                  {f.letGo}
                </Button>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
