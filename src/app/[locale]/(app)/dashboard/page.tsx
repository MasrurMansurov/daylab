import type { Metadata } from "next"

import { getT } from "@/i18n/server"
import { Suspense } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { evaluateAchievements } from "@/lib/achievements"
import { getDashboardData, getPendingInvites, getRecentCheers, getTodayLab } from "@/lib/data"

import { DashboardView } from "./dashboard-view"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.meta.dashboard }
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  )
}

async function Dashboard() {
  // pacts, challenges and the open challenge live in Profile now: Today doesn't ask for them
  const [{ user, habits, logs, today, profile, todayNotes, todaySteps, stats, repairs, pauses, strength, feelings, spareRepairs }, cheers, lab, invites] =
    await Promise.all([getDashboardData(), getRecentCheers(), getTodayLab(), getPendingInvites()])
  return (
    <DashboardView
      habits={habits}
      logs={logs}
      today={today}
      profile={profile}
      todayNotes={todayNotes}
      todaySteps={todaySteps}
      achievements={evaluateAchievements(stats)}
      repairs={repairs}
      pauses={pauses}
      strength={strength}
      feelings={feelings}
      cheers={cheers}
      spareRepairs={spareRepairs}
      lab={lab}
      invites={invites}
      journey={{
        guest: user.isGuest,
        since: (profile?.created_at ?? today).slice(0, 10),
        today,
        activeDays: new Set(logs.map((l) => l.log_date)).size,
        bestStreak: stats.bestStreak,
      }}
      totalCheckins={stats.totalCheckins}
    />
  )
}

function DashboardSkeleton() {
  return (
    <div className="grid w-full gap-8">
      <div className="grid gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-56" />
      </div>
      <Skeleton className="h-40 rounded-xl" />
      <div className="divide-y rounded-xl border">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="m-4 h-12 rounded-lg" />
        ))}
      </div>
    </div>
  )
}
