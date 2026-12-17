"use client"

import { useEffect, useState, type ComponentType, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useI18n } from "@/i18n/client"

/**
 * A dialog whose code loads on demand (see dashboard/lazy-dialogs.tsx, guest-banner.tsx).
 *
 * A tap is never lost: if the code isn't there yet, the dialog opens at once with
 * a placeholder and fills in when the code arrives. If loading fails (no
 * connection, or a new deploy replaced the old files), it says so and offers a
 * way forward instead of doing nothing; back online, it retries by itself.
 */
type DialogProps = { open: boolean; onOpenChange: (open: boolean) => void }

export function lazyDialog<P extends DialogProps>(load: () => Promise<ComponentType<P>>) {
  let loaded: ComponentType<P> | null = null
  let pending: Promise<ComponentType<P>> | null = null
  const get = () =>
    (pending ??= load().then(
      (c) => (loaded = c),
      (e) => {
        pending = null // the next attempt starts over
        throw e
      }
    ))

  function Lazy(props: P) {
    const [Loaded, setLoaded] = useState<ComponentType<P> | null>(() => loaded)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
      if (Loaded || failed) return
      let live = true
      get().then(
        (c) => live && setLoaded(() => c),
        () => live && setFailed(true)
      )
      return () => {
        live = false
      }
    }, [Loaded, failed])

    // back online: try again by itself
    useEffect(() => {
      if (!failed) return
      const retry = () => setFailed(false)
      window.addEventListener("online", retry)
      return () => window.removeEventListener("online", retry)
    }, [failed])

    if (Loaded) return <Loaded {...props} />
    return (
      <DialogStandIn
        {...props}
        failed={failed}
        onRetry={() => setFailed(false)}
      />
    )
  }

  return { Lazy, preload: () => get().catch(() => {}) }
}

function DialogStandIn({ open, onOpenChange, failed, onRetry }: DialogProps & { failed: boolean; onRetry: () => void }) {
  const { t } = useI18n()
  const d = t.lazyDialog
  const offline = failed && typeof navigator !== "undefined" && !navigator.onLine
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-dialog-stand-in={failed ? "failed" : "loading"}>
        {!failed ? (
          <>
            <DialogHeader>
              <DialogTitle>{d.loading}</DialogTitle>
              <DialogDescription className="sr-only">{d.loading}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3" aria-hidden>
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-2/3" />
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{offline ? d.offlineTitle : d.failedTitle}</DialogTitle>
              <DialogDescription>{offline ? d.offlineText : d.failedText}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              {offline ? (
                <Button onClick={onRetry}>{d.retry}</Button>
              ) : (
                <>
                  <Button variant="outline" onClick={onRetry}>
                    {d.retry}
                  </Button>
                  <Button onClick={() => window.location.reload()}>{d.reload}</Button>
                </>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Fetch dialog code once the browser is idle, so opening one doesn't wait for the network. */
export function useIdlePreload(...dialogs: { preload: () => Promise<unknown> }[]) {
  useEffect(() => {
    const load = () => dialogs.forEach((d) => void d.preload())
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(load, { timeout: 4000 })
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(load, 1500)
    return () => clearTimeout(id)
    // the dialogs are module-level constants
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/** Renders its children from the first time `open` is true on (so a closing dialog still animates out). */
export function OnceOpened({ open, children }: { open: boolean; children: ReactNode }) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened ? children : null
}
