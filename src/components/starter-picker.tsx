"use client"

import { ArrowLeftIcon, PlusIcon } from "lucide-react"
import { useEffect, useRef, useState, useTransition } from "react"
import { toast } from "sonner"

import { startWithHabit } from "@/app/actions/start"
import { IconTile } from "@/components/icon-tile"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useI18n } from "@/i18n/client"
import type { HabitColor } from "@/lib/habit-colors"
import { STARTER_HABITS, type StarterKey } from "@/lib/starter-habits"
import { cn } from "@/lib/utils"

type Choice = { name: string; color: HabitColor; starter: StarterKey | null }

/**
 * "Which habit shall we start with?": a tiny starter or one's own, then one optional step —
 * after what (an if-then cue) — and the habit is on Today with its check-in button.
 * Used by /start (no account yet: a guest is made on the final tap) and an empty Today.
 */
export function StarterPicker() {
  const { t } = useI18n()
  // when the screen came alive in this tab (time to first check-in starts here)
  const opened = useRef<number | null>(null)
  useEffect(() => {
    opened.current = performance.now()
  }, [])
  const [choice, setChoice] = useState<Choice | null>(null)
  const [own, setOwn] = useState<string | null>(null)
  const [moment, setMoment] = useState("")
  const [pending, startTransition] = useTransition()

  const submit = (cue: string) =>
    startTransition(async () => {
      const res = await startWithHabit({
        name: choice!.name,
        cue,
        color: choice!.color,
        starter: choice!.starter,
        msOnScreen: Math.round(performance.now() - (opened.current ?? performance.now())),
      })
      // success leaves for Today; only a failure comes back here
      if (!res.ok) toast.error(res.error)
    })

  if (choice) {
    const typed = moment.trim()
    return (
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          submit(typed ? cueSentence(t.start.cueText, typed) : "")
        }}
      >
        <div className="grid gap-1">
          <h2 className="font-medium">{t.start.cueTitle(choice.name)}</h2>
          <p className="max-w-md text-sm text-muted-foreground">{t.start.cueSubtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.start.cueLabel}>
          {t.start.cues.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={typed === c}
              onClick={() => setMoment(typed === c ? "" : c)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-sm transition outline-none focus-visible:ring-2 focus-visible:ring-ring",
                typed === c ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/30"
              )}
            >
              {t.start.cueText(c)}
            </button>
          ))}
        </div>
        <div className="grid max-w-sm gap-1.5">
          <Label htmlFor="start-cue">{t.start.cueLabel}</Label>
          <Input id="start-cue" value={moment} maxLength={70} placeholder={t.start.cuePlaceholder} onChange={(e) => setMoment(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="lg" className="h-12 px-5" disabled={pending}>
            {pending ? t.start.adding : t.start.done}
          </Button>
          <Button type="button" size="lg" variant="ghost" className="h-12" disabled={pending} onClick={() => submit("")}>
            {t.start.skip}
          </Button>
          <Button type="button" size="lg" variant="ghost" className="h-12 text-muted-foreground" disabled={pending} onClick={() => setChoice(null)}>
            <ArrowLeftIcon aria-hidden /> {t.start.back}
          </Button>
        </div>
      </form>
    )
  }

  return (
    <div className="grid gap-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {STARTER_HABITS.map(({ key, icon, color }) => (
          <button
            key={key}
            type="button"
            onClick={() => setChoice({ name: t.start.items[key], color, starter: key })}
            className="group flex min-h-14 items-center gap-3 rounded-xl border bg-card p-3 text-left transition outline-none hover:border-foreground/20 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            <IconTile icon={icon} />
            <span className="min-w-0 flex-1 text-sm font-medium">{t.start.items[key]}</span>
          </button>
        ))}
      </div>
      {own === null ? (
        <div>
          <Button variant="outline" size="lg" className="h-12" onClick={() => setOwn("")}>
            <PlusIcon aria-hidden /> {t.start.own}
          </Button>
        </div>
      ) : (
        <form
          className="grid max-w-sm gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            if (own.trim()) setChoice({ name: own.trim(), color: "emerald", starter: null })
          }}
        >
          <Label htmlFor="start-own">{t.start.ownLabel}</Label>
          <div className="flex gap-2">
            <Input id="start-own" autoFocus value={own} maxLength={60} placeholder={t.start.ownPlaceholder} onChange={(e) => setOwn(e.target.value)} className="h-12" />
            <Button type="submit" size="lg" className="h-12" disabled={!own.trim()}>
              {t.start.next}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

/** "lunch" → "After lunch"; something already phrased ("After lunch", "После обеда") stays as typed. */
function cueSentence(cueText: (m: string) => string, typed: string) {
  const prefix = cueText("").trim().toLowerCase()
  return typed.toLowerCase().startsWith(prefix) ? typed : cueText(typed)
}
