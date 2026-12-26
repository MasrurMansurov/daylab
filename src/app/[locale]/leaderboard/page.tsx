import { TrophyIcon } from "lucide-react"
import type { Metadata } from "next"
import { Suspense } from "react"

import { Link } from "@/components/link"
import { Notice } from "@/components/notice"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { Dictionary } from "@/i18n"
import { getT } from "@/i18n/server"
import { getCurrentUser, getLeaderboard, type LeaderboardRow } from "@/lib/data"
import { nextRank, rankFor, RANKS } from "@/lib/ranks"
import { createClient } from "@/lib/supabase/server"
import { indexableMetadata } from "@/lib/seo"
import { cn } from "@/lib/utils"
import { initials } from "@/lib/initials"

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getT()
  return { title: t.leaderboard.title, description: t.leaderboard.subtitle, ...indexableMetadata(locale, "/leaderboard") }
}

export default async function LeaderboardPage() {
  const [{ t }, rows] = await Promise.all([getT(), getLeaderboard()])
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <div className="mx-auto grid max-w-3xl gap-6 px-4 py-10">
          {/* signed in: the leaderboard is the second view of Friends */}
          <div className="grid gap-2">
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
              {t.leaderboard.title}
            </h1>
            <p className="text-sm text-muted-foreground">{t.leaderboard.subtitle}</p>
            <p className="text-xs text-muted-foreground">{t.leaderboard.how}</p>
          </div>

          <Suspense fallback={null}>
            <YourPlace rows={rows} t={t} />
          </Suspense>

          {rows.length === 0 ? (
            <Card className="items-center border-dashed py-12 text-center text-sm text-muted-foreground">{t.leaderboard.empty}</Card>
          ) : (
            <Card className="gap-0 overflow-hidden py-0">
              <table className="w-full table-fixed text-sm">
                <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="w-12 px-3 py-2.5 text-left font-medium">{t.leaderboard.place}</th>
                    <th scope="col" className="px-3 py-2.5 text-left font-medium">{t.leaderboard.person}</th>
                    <th scope="col" className="hidden w-24 px-3 py-2.5 text-right font-medium sm:table-cell">{t.leaderboard.checkins}</th>
                    <th scope="col" className="hidden w-28 px-3 py-2.5 text-right font-medium sm:table-cell">{t.leaderboard.activeDays}</th>
                    <th scope="col" className="w-20 px-3 py-2.5 text-right font-medium">{t.leaderboard.score}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((r, i) => (
                    <Row key={r.username} row={r} place={i + 1} t={t} />
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          <section className="grid gap-3">
            <h2 className="text-sm font-medium">{t.leaderboard.ranksTitle}</h2>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              {RANKS.map((r) => (
                <li key={r.key} className="flex items-center gap-1.5">
                  <span className={cn("size-2 rounded-full", r.dot)} />
                  <span className={cn("font-medium", r.text)}>{t.leaderboard.ranks[r.key]}</span>
                  <span className="text-muted-foreground tabular-nums">{r.min}+</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}

function Row({ row, place, t }: { row: LeaderboardRow; place: number; t: Dictionary }) {
  const rank = rankFor(row.score)
  return (
    <tr className="transition-colors hover:bg-muted/40">
      <td className="px-3 py-2.5 tabular-nums">
        {/* the place is a number in the brand face; only the leader gets a mark */}
        {place === 1 ? <TrophyIcon className="size-4 text-streak" aria-label="#1" /> : <span className="font-data tabular-nums">{place}</span>}
      </td>
      <td className="px-3 py-2.5">
        <Link href={`/u/${row.username}`} className="flex min-w-0 items-center gap-2.5">
          <Avatar className="size-8 shrink-0">
            {row.avatarUrl && <AvatarImage src={row.avatarUrl} alt="" />}
            <AvatarFallback className="text-xs">{initials(row.name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1">
            <span className="block [overflow-wrap:anywhere] font-medium hover:underline">{row.name}</span>
            <span className="block [overflow-wrap:anywhere] text-xs text-muted-foreground">
              <span className={cn("mr-1 inline-block size-1.5 rounded-full align-middle", rank.dot)} aria-hidden />
              {t.leaderboard.ranks[rank.key]} · @{row.username}
            </span>
          </span>
        </Link>
      </td>
      <td className="hidden px-3 py-2.5 text-right tabular-nums sm:table-cell">{row.checkins}</td>
      <td className="hidden px-3 py-2.5 text-right tabular-nums sm:table-cell">{row.activeDays}</td>
      <td className="px-3 py-2.5 text-right font-heading font-semibold tabular-nums">{row.score}</td>
    </tr>
  )
}

/** Signed-in viewers: where they stand and what's next. */
async function YourPlace({ rows, t }: { rows: LeaderboardRow[]; t: Dictionary }) {
  const user = await getCurrentUser()
  if (!user) return null
  const supabase = await createClient()
  const { data: me } = await supabase.from("profiles").select("username, is_public").eq("id", user.id).single()
  if (!me) return null
  const index = rows.findIndex((r) => r.username === me.username)
  if (index === -1) {
    return (
      <Card className="flex-row flex-wrap items-center justify-between gap-3 p-4 text-sm">
        <span className="text-muted-foreground">{t.leaderboard.notListed}</span>
        {!me.is_public && (
          <Button size="sm" variant="outline" render={<Link href="/settings" />}>
            {t.leaderboard.makePublic}
          </Button>
        )}
      </Card>
    )
  }
  const row = rows[index]
  const next = nextRank(row.score)
  return (
    <Notice icon={TrophyIcon} tone="success" title={t.leaderboard.yourPlace(index + 1, row.score)}>
      {next && t.leaderboard.nextRank(t.leaderboard.ranks[next.rank.key], next.missing)}
    </Notice>
  )
}
