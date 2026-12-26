"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"

import { joinOpenChallenge, leaveOpenChallenge } from "@/app/actions/open-challenge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/i18n/client"
import { habitColor } from "@/lib/habit-colors"
import { cn } from "@/lib/utils"

const NEW = "new"

/** Pick one of your daily habits (or name a new one), see what others will see, join. */
export function JoinForm({ slug, habits }: { slug: string; habits: { id: string; name: string; color: string }[] }) {
  const { t } = useI18n()
  const c = t.openChallenge
  const [choice, setChoice] = useState<string>(habits[0]?.id ?? NEW)
  const [name, setName] = useState("")
  const [pending, start] = useTransition()
  const ready = choice !== NEW || name.trim().length > 0

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!ready) return
        start(async () => {
          const res = await joinOpenChallenge(choice === NEW ? { slug, newHabit: name.trim() } : { slug, habitId: choice })
          if (res.ok) toast.success(res.message ?? c.joined)
          else toast.error(res.error)
        })
      }}
    >
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{c.yourHabit}</legend>
        {habits.map((h) => (
          <label
            key={h.id}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
              choice === h.id ? "border-foreground/40 bg-muted/60" : "hover:bg-muted/40"
            )}
          >
            <input type="radio" name="habit" value={h.id} checked={choice === h.id} onChange={() => setChoice(h.id)} className="sr-only" />
            <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", habitColor(h.color).dot)} />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{h.name}</span>
          </label>
        ))}
        <div
          className={cn(
            "grid gap-2 rounded-lg border text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
            choice === NEW ? "border-foreground/40 bg-muted/60 pb-2.5" : "hover:bg-muted/40"
          )}
        >
          <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
            <input type="radio" name="habit" value={NEW} checked={choice === NEW} onChange={() => setChoice(NEW)} className="sr-only" />
            <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full border-[1.5px]", choice === NEW ? "border-foreground bg-foreground" : "border-muted-foreground")} />
            {c.newHabit}
          </label>
          {choice === NEW && (
            <Input
              aria-label={c.newHabitName}
              className="mx-3 w-auto"
              value={name}
              maxLength={60}
              placeholder={c.newHabitPlaceholder}
              onChange={(e) => setName(e.target.value)}
              autoFocus={habits.length > 0}
            />
          )}
        </div>
      </fieldset>
      <p className="text-xs text-muted-foreground">{c.consent}</p>
      <Button type="submit" size="lg" className="h-11 w-full sm:w-fit" disabled={pending || !ready}>
        {c.join}
      </Button>
    </form>
  )
}

export function LeaveButton({ slug }: { slug: string }) {
  const { t } = useI18n()
  const [pending, start] = useTransition()
  return (
    <button
      type="button"
      disabled={pending}
      className="w-fit text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
      onClick={() =>
        start(async () => {
          const res = await leaveOpenChallenge(slug)
          if (res.ok) toast(res.message ?? t.openChallenge.left)
          else toast.error(res.error)
        })
      }
    >
      {t.openChallenge.leave}
    </button>
  )
}

/** The link is the whole distribution plan: share sheet on phones, clipboard elsewhere. */
export function CopyLinkButton({ url }: { url: string }) {
  const { t } = useI18n()
  const c = t.openChallenge
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        const coarse = window.matchMedia("(pointer: coarse)").matches
        if (coarse && navigator.share) {
          try {
            await navigator.share({ text: c.shareText, url })
            return
          } catch {
            // closed the sheet — nothing to do
            return
          }
        }
        try {
          await navigator.clipboard.writeText(url)
          toast.success(c.copied)
        } catch {
          toast(url)
        }
      }}
    >
      {c.copyLink}
    </Button>
  )
}
