"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

import { HourglassIcon } from "lucide-react"

import { Notice } from "@/components/notice"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/client"

// The sign-up form (zod, react-hook-form) loads when the browser is idle, not with
// the page: a guest's first look at the demo shouldn't wait for it.
const loadDialog = () => import("./guest-save-dialog")
const GuestSaveDialog = dynamic(() => loadDialog().then((m) => m.GuestSaveDialog), { ssr: false })

/** Shown to demo guests on every app page: the data is temporary — save it as an account. */
export function GuestBanner() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)
  if (open && !opened) setOpened(true)
  useEffect(() => {
    if (!("requestIdleCallback" in window)) return void setTimeout(loadDialog, 1500)
    const id = requestIdleCallback(() => void loadDialog(), { timeout: 4000 })
    return () => cancelIdleCallback(id)
  }, [])

  return (
    <>
      <Notice
        role="status"
        icon={HourglassIcon}
        tone="warning"
        className="mb-6"
        title={t.demo.banner}
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            {t.demo.save}
          </Button>
        }
      >
        {t.demo.bannerHint}
      </Notice>
      {opened && <GuestSaveDialog open={open} onOpenChange={setOpen} />}
    </>
  )
}
