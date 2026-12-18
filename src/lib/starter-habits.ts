import { BookOpenIcon, DropletIcon, DumbbellIcon, PenLineIcon, StretchHorizontalIcon, WindIcon, type LucideIcon } from "lucide-react"

import type { HabitColor } from "./habit-colors"

/**
 * The first habit for someone new (/start and an empty Today): tiny, doable right now, every
 * day. Names live in the dictionaries (t.start.items). The bigger templates (lib/templates.ts)
 * stay for the public templates page.
 */
export const STARTER_HABITS = [
  { key: "water", icon: DropletIcon, color: "sky" },
  { key: "stretch", icon: StretchHorizontalIcon, color: "amber" },
  { key: "page", icon: BookOpenIcon, color: "emerald" },
  { key: "squats", icon: DumbbellIcon, color: "rose" },
  { key: "breathe", icon: WindIcon, color: "violet" },
  { key: "line", icon: PenLineIcon, color: "slate" },
] as const satisfies readonly { key: string; icon: LucideIcon; color: HabitColor }[]

export type StarterKey = (typeof STARTER_HABITS)[number]["key"]

export const isStarterKey = (v: unknown): v is StarterKey => STARTER_HABITS.some((s) => s.key === v)
