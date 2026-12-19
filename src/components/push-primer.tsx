"use client"

import { BellIcon, SmartphoneIcon } from "lucide-react"

import { IconTile } from "@/components/icon-tile"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useI18n } from "@/i18n/client"

/**
 * Opens only after the person asked for a reminder (saved a habit with a reminder time, or
 * switched reminders on in settings), never on its own.
 *
 * "ask": before the browser's own permission prompt — what reminders are for and when they come.
 * The system prompt appears only from "Allow notifications" (a click, as browsers require), so
 * "Not now" leaves the browser's answer unspent.
 * "ios": Safari on iPhone/iPad, not installed — there is nothing to ask there: notifications only
 * reach Daylab added to the Home Screen. How to add it.
 */
export function PushPrimer({
  open,
  kind = "ask",
  time,
  onAllow,
  onLater,
}: {
  open: boolean
  kind?: "ask" | "ios"
  /** "HH:MM", the reminder's time */
  time: string
  /** "ask": call the permission request synchronously from here */
  onAllow: () => void
  onLater: () => void
}) {
  const { t } = useI18n()
  const p = t.pushPrimer
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onLater()}>
      <DialogContent>
        {kind === "ios" ? (
          <>
            <DialogHeader>
              <IconTile icon={SmartphoneIcon} />
              <DialogTitle>{p.iosTitle}</DialogTitle>
              <DialogDescription>{p.iosText(time)}</DialogDescription>
            </DialogHeader>
            <ol className="grid list-decimal gap-1.5 pl-5 text-sm">
              {p.iosSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <DialogFooter>
              <Button onClick={onLater}>{p.iosDone}</Button>
            </DialogFooter>
          </>
        ) : (
          <>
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
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
