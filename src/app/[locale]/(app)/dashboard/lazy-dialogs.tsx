"use client"

import { lazyDialog, useIdlePreload } from "@/components/lazy-dialog"

export { OnceOpened } from "@/components/lazy-dialog"

/**
 * Today's dialogs load on demand, not with the page. The habit form alone brings
 * zod and react-hook-form, and every card used to mount its own closed copy, so a
 * phone parsed and hydrated all of it before the first tap worked. Now the code
 * arrives after the page is interactive (on idle) and a dialog mounts the first
 * time it opens; see lazyDialog for what a tap does before the code is there.
 */
const habitForm = lazyDialog(() => import("./habit-form-dialog").then((m) => m.HabitFormDialog))
const share = lazyDialog(() => import("./share-dialog").then((m) => m.ShareDialog))
const note = lazyDialog(() => import("@/components/note-dialog").then((m) => m.NoteDialog))

export const HabitFormDialog = habitForm.Lazy
export const ShareDialog = share.Lazy
export const NoteDialog = note.Lazy

export const usePreloadDialogs = () => useIdlePreload(habitForm, share, note)
