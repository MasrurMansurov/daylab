"use client"

import { useState } from "react"

import { lazyDialog, OnceOpened, useIdlePreload } from "@/components/lazy-dialog"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/client"

const saveDialog = lazyDialog(() => import("@/components/guest-save-dialog").then((m) => m.GuestSaveDialog))
const GuestSaveDialog = saveDialog.Lazy

/**
 * A guest on a page that needs an account to take part (an experiment, the open challenge): a
 * guest already has a session, so "create an account" would only bounce back to Today. Saving the
 * guest's progress makes them an account in place — check-ins stay — and the page comes back ready
 * (right away, or from the confirmation email when that's on: `back` is where the link returns).
 */
export function GuestSaveHere({ text, back }: { text: string; back: string }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  useIdlePreload(saveDialog)
  return (
    <div className="grid gap-3">
      <p className="text-sm">{text}</p>
      <Button size="lg" className="h-11 w-fit" onClick={() => setOpen(true)}>
        {t.demo.save}
      </Button>
      <OnceOpened open={open}>
        <GuestSaveDialog open={open} onOpenChange={setOpen} back={back} />
      </OnceOpened>
    </div>
  )
}
