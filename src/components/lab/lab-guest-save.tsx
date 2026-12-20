"use client"

import { useState } from "react"

import { lazyDialog, OnceOpened, useIdlePreload } from "@/components/lazy-dialog"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/client"

const saveDialog = lazyDialog(() => import("@/components/guest-save-dialog").then((m) => m.GuestSaveDialog))
const GuestSaveDialog = saveDialog.Lazy

/**
 * A guest on an experiment's page: joining needs an account (the experiment is theirs to keep),
 * and a guest already has a session, so "create an account" would only bounce back to Today.
 * Saving the guest's progress makes them an account in place — check-ins stay — and the page
 * comes back ready to join (right away, or from the confirmation email when that's on).
 */
export function LabGuestSave({ back }: { back: string }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  useIdlePreload(saveDialog)
  return (
    <div className="grid gap-3">
      <p className="text-sm">{t.lab.guest}</p>
      <Button size="lg" className="h-11 w-fit" onClick={() => setOpen(true)}>
        {t.demo.save}
      </Button>
      <OnceOpened open={open}>
        <GuestSaveDialog open={open} onOpenChange={setOpen} back={back} />
      </OnceOpened>
    </div>
  )
}
