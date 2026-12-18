"use client"

import { ArrowRightIcon, CircleAlertIcon, UsersIcon } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { IconTile } from "@/components/icon-tile"
import { Link } from "@/components/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { localizePath } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { mergeStorageValue, safePath } from "@/lib/domain-move"

/** Keeps the code for this tab only while the claim runs, so a reload can finish it. */
const PENDING = "daylab:handoff-pending"

type Answer =
  | { status: "ok" | "signed_out"; storage: Record<string, string> }
  | { status: "conflict"; current: string; incoming: string }
  | { status: "expired" }
  | { status: "unavailable" }

export function HandoffClient() {
  const { locale, t } = useI18n()
  const [answer, setAnswer] = useState<Answer | { status: "working" }>({ status: "working" })
  const started = useRef(false)

  const finish = useCallback(
    (storage: Record<string, string>, signedIn: boolean) => {
      for (const [k, v] of Object.entries(storage)) {
        try {
          localStorage.setItem(k, mergeStorageValue(k, v, localStorage.getItem(k)))
        } catch {
          // storage unavailable: the data stays on the server side of things (the account)
        }
      }
      sessionStorage.removeItem(PENDING)
      const to = safePath(new URLSearchParams(window.location.search).get("to"), localizePath(locale, "/dashboard"))
      window.location.replace(signedIn ? to : `${localizePath(locale, "/login")}?error=moved`)
    },
    [locale]
  )

  const claim = useCallback(
    async (code: string, decision?: "keep" | "switch") => {
      setAnswer({ status: "working" })
      const a = await fetch("/api/handoff/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, decision }) })
        .then((res) => res.json() as Promise<Answer>)
        .catch((): Answer => ({ status: "unavailable" })) // offline, or no answer: the code is still good
      if (!a || !("status" in a)) return setAnswer({ status: "unavailable" })
      if (a.status === "ok") return finish(a.storage, true)
      if (a.status === "signed_out") return finish(a.storage, false)
      if (a.status === "expired") sessionStorage.removeItem(PENDING)
      setAnswer(a)
    },
    [finish]
  )

  useEffect(() => {
    if (started.current) return
    started.current = true
    // the code leaves the address bar at once (it came in the fragment: never sent to a server)
    const fromHash = window.location.hash.slice(1)
    if (fromHash) {
      sessionStorage.setItem(PENDING, fromHash)
      window.history.replaceState(null, "", window.location.pathname + window.location.search)
    }
    const code = fromHash || sessionStorage.getItem(PENDING)
    // reads the URL fragment and this tab's storage: there is nothing to render on the server
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (code) void claim(code)
    else setAnswer({ status: "expired" })
  }, [claim])

  if (answer.status === "conflict") {
    const name = (who: string) => (who === "guest" ? t.move.guest : who)
    const code = sessionStorage.getItem(PENDING) ?? ""
    return (
      <Card className="w-full max-w-sm" data-move-state="conflict">
        <CardHeader>
          <IconTile icon={UsersIcon} size="lg" />
          <CardTitle>{t.move.conflictTitle}</CardTitle>
          <CardDescription>{t.move.conflictText(name(answer.current), name(answer.incoming))}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <Button onClick={() => void claim(code, "keep")}>{t.move.keep(name(answer.current))}</Button>
          <Button variant="outline" onClick={() => void claim(code, "switch")}>
            {t.move.switchTo(name(answer.incoming))}
          </Button>
          {answer.incoming === "guest" && <p className="text-xs text-muted-foreground">{t.move.guestLost}</p>}
        </CardContent>
      </Card>
    )
  }

  if (answer.status === "unavailable") {
    const code = sessionStorage.getItem(PENDING) ?? ""
    return (
      <Card className="w-full max-w-sm items-center text-center" data-move-state="unavailable">
        <CardHeader className="w-full">
          <IconTile icon={CircleAlertIcon} size="lg" className="mx-auto" />
          <CardDescription role="status">{t.move.failed}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => void claim(code)}>{t.move.retry}</Button>
        </CardContent>
      </Card>
    )
  }

  if (answer.status === "expired") {
    return (
      <Card className="w-full max-w-sm items-center text-center" data-move-state="expired">
        <CardHeader className="w-full">
          <IconTile icon={CircleAlertIcon} size="lg" className="mx-auto" />
          <CardTitle>{t.move.expiredTitle}</CardTitle>
          <CardDescription>{t.move.expiredText}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button render={<Link href="/login" />}>{t.move.signIn}</Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-sm items-center text-center" data-move-state="working">
      <CardHeader className="w-full">
        <IconTile icon={ArrowRightIcon} size="lg" className="mx-auto" />
        <CardDescription role="status">{t.move.working}</CardDescription>
      </CardHeader>
    </Card>
  )
}
