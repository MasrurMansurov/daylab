"use client"

import { SmartphoneIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { useI18n } from "@/i18n/client"
import { cn } from "@/lib/utils"

const SEEN = "daylab:home-screen-note"
const seen = () => {
  try {
    return localStorage.getItem(SEEN) === "1"
  } catch {
    return false
  }
}

/**
 * Daylab opened from the iPhone/iPad Home Screen with nobody signed in. There the app has its own
 * storage, apart from Safari: a guest who checked in in Safari finds an empty app. One short line
 * says how to bring it over, until it's closed.
 */
export function HomeScreenNote({ className }: { className?: string }) {
  const { t } = useI18n()
  const [show, setShow] = useState(false)
  useEffect(() => {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    const homeScreen = (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia("(display-mode: standalone)").matches
    const signedIn = /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.0)?=/.test(document.cookie)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- known only in the browser
    setShow(ios && homeScreen && !signedIn && !seen())
  }, [])
  if (!show) return null
  return (
    <p role="status" className={cn("flex w-full max-w-sm items-start gap-2 rounded-xl border bg-card px-3 py-2.5 text-sm", className)}>
      <SmartphoneIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1">{t.homeScreenNote.text}</span>
      <button
        type="button"
        aria-label={t.homeScreenNote.close}
        onClick={() => {
          try {
            localStorage.setItem(SEEN, "1")
          } catch {
            // storage unavailable: it just shows again next time
          }
          setShow(false)
        }}
        className="-my-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
      >
        <XIcon className="size-4" aria-hidden />
      </button>
    </p>
  )
}
