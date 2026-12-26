"use client"

import { useMemo } from "react"

import type { ISODate } from "@/lib/dates"
import type { Pact } from "@/lib/pacts"

import { PactsCard } from "../dashboard/pacts-card"

/** The pacts card on Friends: plain data from the server, the day sets built here. */
export function PactsBlock({
  pacts,
  checkins,
  today,
  habits,
}: {
  pacts: Pact[]
  checkins: Record<string, string[]>
  today: ISODate
  habits: { id: string; name: string; color: string }[]
}) {
  const byHabit = useMemo(() => new Map(Object.entries(checkins).map(([id, days]) => [id, new Set(days as ISODate[])])), [checkins])
  return <PactsCard pacts={pacts} byHabit={byHabit} today={today} habits={habits} />
}
