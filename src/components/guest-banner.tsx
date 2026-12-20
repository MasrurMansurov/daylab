"use client"

import { usePathname } from "next/navigation"
import { useState } from "react"

import { HourglassIcon } from "lucide-react"

import { useEarlyTap } from "@/components/early-tap"
import { lazyDialog, OnceOpened, useIdlePreload } from "@/components/lazy-dialog"
import { Notice } from "@/components/notice"
import { Button } from "@/components/ui/button"
import { formatDay, splitLocale } from "@/i18n"
import { useI18n } from "@/i18n/client"
import type { ISODate } from "@/lib/dates"

// The sign-up form (zod, react-hook-form) loads when the browser is idle, not with
// the page: a guest's first look at the demo shouldn't wait for it.
const saveDialog = lazyDialog(() => import("./guest-save-dialog").then((m) => m.GuestSaveDialog))
const GuestSaveDialog = saveDialog.Lazy

/**
 * On every app page for guests. The first two days: one quiet line — how long the data is kept,
 * and a way to save it for whoever wants to (no asking on day one). From the third day, or at a
 * milestone: the offer, with the date the data goes — on Today only; Progress, Friends and the
 * Profile keep the quiet line (one ask per visit is enough, and those pages have their own job).
 */
export function GuestBanner({
  stage,
  deletesOn,
  capped,
  daysLeft,
}: {
  stage: "quiet" | "offer"
  deletesOn: ISODate
  /** the 60-day limit comes first: check-ins won't move the date */
  capped: boolean
  daysLeft: number
}) {
  const { locale, t } = useI18n()
  const onToday = splitLocale(usePathname()).path === "/dashboard"
  const show = stage === "offer" && onToday ? "offer" : "quiet"
  const [open, setOpen] = useState(false)
  useIdlePreload(saveDialog)
  // a tap before the page came alive (slow phone) still opens it
  useEarlyTap("guest-save", () => setOpen(true))
  const on = formatDay(locale, deletesOn, { month: "long", day: "numeric" })

  return (
    <>
      {show === "quiet" ? (
        <p role="status" className="mb-6 flex gap-2 text-sm text-muted-foreground">
          <HourglassIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {/* text and link side by side with the icon, never under it; the link keeps its 44px touch target */}
          <span className="grid min-w-0 justify-items-start">
            <span>{t.demo.quiet(on, capped)}</span>
            <button
              type="button"
              data-early-tap="guest-save"
              onClick={() => setOpen(true)}
              className="font-medium text-foreground underline underline-offset-4"
            >
              {t.demo.save}
            </button>
          </span>
        </p>
      ) : (
        <Notice
          role="status"
          icon={HourglassIcon}
          tone="warning"
          className="mb-6"
          title={t.demo.offer(daysLeft, on, capped)}
          action={
            <Button size="sm" data-early-tap="guest-save" onClick={() => setOpen(true)}>
              {t.demo.save}
            </Button>
          }
        >
          {t.demo.bannerHint(capped)}
        </Notice>
      )}
      <OnceOpened open={open}>
        <GuestSaveDialog open={open} onOpenChange={setOpen} />
      </OnceOpened>
    </>
  )
}
