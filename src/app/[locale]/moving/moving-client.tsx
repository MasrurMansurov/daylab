"use client"

import { ArrowRightIcon, WifiOffIcon } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { IconTile } from "@/components/icon-tile"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useI18n } from "@/i18n/client"

type State = "working" | "offline" | "app" | "failed"

/** An installed app (the old address's Home Screen icon): it can only open the new address, not move itself. */
const installedApp = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

/**
 * Packs this browser's session and daylab:* storage under a one-time code (/api/handoff) and
 * opens the new address with the code in the URL fragment, which no request or Referer carries.
 * The page's address here is the one the person opened (the proxy rewrote it), so it is also
 * where they land on the new address.
 */
export function MovingClient({ newOrigin }: { newOrigin: string }) {
  const { locale, t } = useI18n()
  const host = new URL(newOrigin).host
  const [state, setState] = useState<State>("working")
  const busy = useRef(false)

  const move = useCallback(async () => {
    if (busy.current) return
    if (!navigator.onLine) return setState("offline")
    busy.current = true
    setState("working")
    try {
      const storage: Record<string, string> = {}
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k?.startsWith("daylab:")) storage[k] = localStorage.getItem(k) ?? ""
      }
      const res = await fetch("/api/handoff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storage }) })
      if (!res.ok) throw new Error(String(res.status))
      const { code } = (await res.json()) as { code: string | null }
      const to = `${window.location.pathname}${window.location.search}`
      if (!code) return window.location.replace(`${newOrigin}${to}`)
      // the queue now travels with the code: don't send it a second time from here later
      for (const k of Object.keys(storage)) if (k.startsWith("daylab:offline:")) localStorage.removeItem(k)
      window.location.replace(`${newOrigin}/${locale}/handoff?to=${encodeURIComponent(to)}#${code}`)
    } catch {
      busy.current = false
      setState(navigator.onLine ? "failed" : "offline")
    }
  }, [locale, newOrigin])

  useEffect(() => {
    if (installedApp()) {
      // known only in the browser; waits for a tap, since the code only lives two minutes
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState("app")
      return
    }
    void move()
    const back = () => void move()
    window.addEventListener("online", back)
    return () => window.removeEventListener("online", back)
  }, [move])

  const title = state === "app" ? t.move.appTitle(host) : t.move.title(host)
  return (
    <Card className="w-full max-w-sm items-center text-center" data-move-state={state}>
      <CardHeader className="w-full">
        <IconTile icon={state === "offline" ? WifiOffIcon : ArrowRightIcon} size="lg" className="mx-auto" />
        <CardTitle>{title}</CardTitle>
        <CardDescription role="status">
          {state === "working" && t.move.working}
          {state === "offline" && t.move.offline}
          {state === "app" && t.move.appText}
          {state === "failed" && t.move.failed}
        </CardDescription>
      </CardHeader>
      {(state === "app" || state === "failed") && (
        <CardContent className="grid w-full">
          <Button onClick={() => void move()}>{state === "app" ? t.move.open(host) : t.move.retry}</Button>
        </CardContent>
      )}
    </Card>
  )
}
