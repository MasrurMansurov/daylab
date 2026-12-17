"use client"

import { useState } from "react"

import { HourglassIcon } from "lucide-react"

import { useEarlyTap } from "@/components/early-tap"
import { lazyDialog, OnceOpened, useIdlePreload } from "@/components/lazy-dialog"
import { Notice } from "@/components/notice"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/client"

// The sign-up form (zod, react-hook-form) loads when the browser is idle, not with
// the page: a guest's first look at the demo shouldn't wait for it.
const saveDialog = lazyDialog(() => import("./guest-save-dialog").then((m) => m.GuestSaveDialog))
const GuestSaveDialog = saveDialog.Lazy

/** Shown to demo guests on every app page: the data is temporary — save it as an account. */
export function GuestBanner() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  useIdlePreload(saveDialog)
  // a tap before the page came alive (slow phone) still opens it
  useEarlyTap("guest-save", () => setOpen(true))

  return (
    <>
      <Notice
        role="status"
        icon={HourglassIcon}
        tone="warning"
        className="mb-6"
        title={t.demo.banner}
        action={
          <Button size="sm" data-early-tap="guest-save" onClick={() => setOpen(true)}>
            {t.demo.save}
          </Button>
        }
      >
        {t.demo.bannerHint}
      </Notice>
      <OnceOpened open={open}>
        <GuestSaveDialog open={open} onOpenChange={setOpen} />
      </OnceOpened>
    </>
  )
}
