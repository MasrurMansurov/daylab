"use client"

import { useSyncExternalStore } from "react"

import { DayCharacter } from "@/components/day-character"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { useI18n } from "@/i18n/client"

/** Device-local switch for the companion (components/day-character.tsx). The key keeps the app's storage prefix. */
const KEY = "daylab:character"

const read = () => {
  try {
    return localStorage.getItem(KEY) !== "off"
  } catch {
    return true
  }
}
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb)
  window.addEventListener("daylab:character", cb)
  return () => {
    window.removeEventListener("storage", cb)
    window.removeEventListener("daylab:character", cb)
  }
}

export function CharacterCard() {
  const { t } = useI18n()
  const on = useSyncExternalStore(subscribe, read, () => true)
  const set = (next: boolean) => {
    try {
      if (next) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, "off")
    } catch {}
    if (next) delete document.documentElement.dataset.character
    else document.documentElement.dataset.character = "off"
    window.dispatchEvent(new Event("daylab:character"))
  }
  return (
    <Card>
      <CardContent className="flex items-start gap-3">
        <span className={on ? "" : "opacity-40"}>
          <DayCharacter pose="open" size={36} className="day-character-preview" />
        </span>
        <div className="grid flex-1 gap-1">
          <p className="text-sm font-medium">{t.settings.character}</p>
          <p className="text-sm text-muted-foreground">{t.settings.characterHint}</p>
        </div>
        <Switch id="character-switch" aria-label={t.settings.character} checked={on} onCheckedChange={set} />
      </CardContent>
    </Card>
  )
}
