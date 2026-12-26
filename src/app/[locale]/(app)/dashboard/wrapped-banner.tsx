"use client"

import { ChevronRightIcon } from "lucide-react"

import { Link } from "@/components/link"
import { useI18n } from "@/i18n/client"
import type { ISODate } from "@/lib/dates"
import { isWrappedSeason } from "@/lib/wrapped-season"

export function WrappedBanner({ today }: { today: ISODate }) {
  const { t } = useI18n()
  if (!isWrappedSeason(today)) return null
  const year = Number(today.slice(0, 4)) - (today.slice(5) <= "01-15" ? 1 : 0)
  // a quiet row like the Progress one: the year in review is a look back, not today's job
  return (
    <Link
      href="/wrapped"
      className="group flex items-center gap-3 rounded-xl border bg-card px-4 py-3.5 text-sm transition-colors hover:bg-muted/50"
    >
      <span className="min-w-0 flex-1 font-medium">{t.wrapped.banner(year)}</span>
      <span className="text-muted-foreground">{t.wrapped.open}</span>
      <ChevronRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  )
}
