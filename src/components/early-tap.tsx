"use client"

import { useEffect, useRef } from "react"

/**
 * A tap that lands before the page has come alive isn't lost.
 *
 * On a slow phone Today's buttons are on screen a second or two before React
 * attaches to them, and a tap in that window did nothing. EARLY_TAP_SCRIPT
 * (src/lib/early-tap-script.ts) runs inline from the first paint: it remembers
 * a tap on any element with `data-early-tap="<key>"` and marks the element as
 * pressed. When the component that owns the key mounts, useEarlyTap runs the
 * action once. After that the key is "ready" and the script leaves taps to React.
 */

type EarlyTapWindow = Window & { __earlyTaps?: string[]; __earlyTapReady?: Record<string, boolean> }

export function useEarlyTap(key: string, onTap: () => void) {
  const action = useRef(onTap)
  useEffect(() => {
    action.current = onTap
  })
  useEffect(() => {
    const w = window as EarlyTapWindow
    const ready = (w.__earlyTapReady ??= {})
    ready[key] = true
    const queue = w.__earlyTaps ?? []
    const i = queue.indexOf(key)
    if (i >= 0) {
      queue.splice(i, 1)
      document.querySelectorAll(`[data-early-tap="${CSS.escape(key)}"]`).forEach((el) => el.removeAttribute("data-early-tapped"))
      action.current()
    }
    return () => {
      delete ready[key]
    }
  }, [key])
}
