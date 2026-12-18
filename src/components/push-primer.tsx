"use client"

import { BellIcon } from "lucide-react"

import { IconTile } from "@/components/icon-tile"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useI18n } from "@/i18n/client"

/**
 * Before the browser's own permission prompt: what reminders are for and when they come. The
 * system prompt appears only from "Allow notifications" — a click, as browsers (and iOS) require —
 * so "Not now" here leaves the browser's answer unspent.
 */
export function PushPrimer({
  open,
  time,
  onAllow,
  onLater,
}: {
  open: boolean
  /** "HH:MM", the reminder's time */
  time: string
  /** call the permission request synchronously from here */
  onAllow: () => void
  onLater: () => void
}) {
  const { t } = useI18n()
  const p = t.pushPrimer
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onLater()}>
      <DialogContent>
        <DialogHeader>
          <IconTile icon={BellIcon} />
          <DialogTitle>{p.title}</DialogTitle>
          <DialogDescription>{p.text(time)}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{p.next}</p>
        <DialogFooter>
          <Button variant="ghost" onClick={onLater}>
            {p.later}
          </Button>
          <Button onClick={onAllow}>{p.allow}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
