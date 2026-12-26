import type { Metadata } from "next"

import { Suspense } from "react"

import { getT } from "@/i18n/server"
import { Skeleton } from "@/components/ui/skeleton"
import { getArchivedHabits } from "@/lib/data"

import { ArchivedList } from "./archived-list"
import { BackLink } from "@/components/shell/back-link"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.meta.archive }
}

export default async function ArchivePage() {
  const { t } = await getT()
  return (
    <div className="grid max-w-2xl gap-6">
      <div className="grid gap-2">
        <BackLink from="/archive" />
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight md:text-[32px]">{t.archive.title}</h1>
        <p className="text-sm text-muted-foreground">
          {t.archive.subtitle}
        </p>
      </div>
      <Suspense
        fallback={
          // rows like the list itself
          <div className="grid gap-2">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        }
      >
        <Archive />
      </Suspense>
    </div>
  )
}

async function Archive() {
  const habits = await getArchivedHabits()
  return <ArchivedList habits={habits} />
}
