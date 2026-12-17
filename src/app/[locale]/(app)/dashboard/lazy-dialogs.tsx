"use client"

import dynamic from "next/dynamic"
import { useEffect, useState, type ReactNode } from "react"

/**
 * Today's dialogs load on demand, not with the page. The habit form alone brings
 * zod and react-hook-form, and every card used to mount its own closed copy, so a
 * phone parsed and hydrated all of it before the first tap worked. Now the code
 * arrives after the page is interactive (on idle) and a dialog mounts the first
 * time it opens.
 */
const loaders = {
  habitForm: () => import("./habit-form-dialog"),
  share: () => import("./share-dialog"),
  note: () => import("@/components/note-dialog"),
}

export const HabitFormDialog = dynamic(() => loaders.habitForm().then((m) => m.HabitFormDialog), { ssr: false })
export const ShareDialog = dynamic(() => loaders.share().then((m) => m.ShareDialog), { ssr: false })
export const NoteDialog = dynamic(() => loaders.note().then((m) => m.NoteDialog), { ssr: false })

/** Fetch the dialog code once the browser is idle, so opening one doesn't wait for the network. */
export function usePreloadDialogs() {
  useEffect(() => {
    const load = () => Object.values(loaders).forEach((l) => void l())
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(load, { timeout: 4000 })
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(load, 1500)
    return () => clearTimeout(id)
  }, [])
}

/** Renders its children from the first time `open` is true on (so a closing dialog still animates out). */
export function OnceOpened({ open, children }: { open: boolean; children: ReactNode }) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened ? children : null
}
