"use client"

import { useState } from "react"

import { HourglassIcon } from "lucide-react"

import { useEarlyTap } from "@/components/early-tap"
import { lazyDialog, OnceOpened, useIdlePreload } from "@/components/lazy-dialog"
import { Notice } from "@/components/notice"
import { Button } from "@/components/ui/button"
import { formatDay } from "@/i18n"
import { useI18n } from "@/i18n/client"
import type { ISODate } from "@/lib/dates"

// The sign-up form (zod, react-hook-form) loads when the browser is idle, not with
// the page: a guest's first look at the demo shouldn't wait for it.
const saveDialog = lazyDialog(() => import("./guest-save-dialog").then((m) => m.GuestSaveDialog))
const GuestSaveDialog = saveDialog.Lazy

/**
 * On every app page for guests. The first two days: one quiet line — how long the data is kept,
 * and a way to save it for whoever wants to (no asking on day one). From the third day, or at a
 * milestone: the offer, with the date the data goes.
 */
export function GuestBanner({ stage, deleteAfter, daysLeft }: { stage: "quiet" | "offer"; deleteAfter: ISODate; daysLeft: number }) {
  const { locale, t } = useI18n()
  const [open, setOpen] = useState(false)
  useIdlePreload(saveDialog)
  // a tap before the page came alive (slow phone) still opens it
  useEarlyTap("guest-save", () => setOpen(true))
  const until = formatDay(locale, deleteAfter, { month: "long", day: "numeric" })

  return (
    <>
      {stage === "quiet" ? (
        <p role="status" className="mb-6 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <HourglassIcon className="size-4 shrink-0" aria-hidden />
          <span>{t.demo.quiet(until)}</span>
          <button
            type="button"
            data-early-tap="guest-save"
            onClick={() => setOpen(true)}
            className="font-medium text-foreground underline underline-offset-4"
          >
            {t.demo.save}
          </button>
        </p>
      ) : (
        <Notice
          role="status"
          icon={HourglassIcon}
          tone="warning"
          className="mb-6"
          title={t.demo.offer(daysLeft, until)}
          action={
            <Button size="sm" data-early-tap="guest-save" onClick={() => setOpen(true)}>
              {t.demo.save}
            </Button>
          }
        >
          {t.demo.bannerHint}
        </Notice>
      )}
      <OnceOpened open={open}>
        <GuestSaveDialog open={open} onOpenChange={setOpen} />
      </OnceOpened>
    </>
  )
}
