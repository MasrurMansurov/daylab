import { SearchIcon, UsersIcon } from "lucide-react"
import type { Metadata } from "next"
import { Suspense } from "react"

import { ChallengesCard } from "@/components/challenges/challenges-card"
import { PactsBlock } from "./pacts-block"
import { FollowButton } from "@/components/follow-button"
import { HighFiveButton } from "@/components/high-five-button"
import { IconTile } from "@/components/icon-tile"
import { PersonMenu } from "@/components/person-menu"
import { SharedStreaksCard } from "@/components/shared-streaks-card"
import { InviteDialog } from "@/components/invite-dialog"
import { Link } from "@/components/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDay, intlLocale, type Locale } from "@/i18n"
import { getT } from "@/i18n/server"
import { getChallenges, getFriendsData, getMyHabitChoices, getPactCheckins, getPacts, searchPeople, type FeedItem } from "@/lib/data"
import { addDays } from "@/lib/dates"
import { habitColor } from "@/lib/habit-colors"
import { cn } from "@/lib/utils"
import { initials } from "@/lib/initials"
import { BackLink } from "@/components/shell/back-link"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.meta.friends }
}

export default async function FriendsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { t, locale } = await getT()
  return (
    <div className="grid w-full max-w-3xl gap-6">
      <BackLink from="/friends" />
      <div className="-mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight md:text-[32px]">{t.friends.title}</h1>
          <p className="text-muted-foreground">{t.friends.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Suspense fallback={null}>
            <FriendsInvite />
          </Suspense>
        </div>
      </div>

      <form role="search" action={`/${locale}/friends`} className="grid gap-2">
        <label htmlFor="people-search" className="text-sm font-medium">
          {t.search.label}
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Suspense fallback={<Input id="people-search" name="q" placeholder={t.search.placeholder} className="pl-8" />}>
              <SearchInput searchParams={searchParams} placeholder={t.search.placeholder} />
            </Suspense>
          </div>
          <Button type="submit" variant="outline">
            {t.search.submit}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t.search.hint}</p>
      </form>

      <Suspense fallback={<Skeleton className="h-24 rounded-xl" />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <Friends />
      </Suspense>
    </div>
  )
}

async function SearchInput({ searchParams, placeholder }: { searchParams: Promise<{ q?: string }>; placeholder: string }) {
  const { q } = await searchParams
  return (
    <Input id="people-search" name="q" type="search" defaultValue={q ?? ""} placeholder={placeholder} className="pl-8" autoComplete="off" />
  )
}

async function SearchResults({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams
  const query = q.trim()
  if (!query) return null
  const { t } = await getT()
  if (query.replace(/^@/, "").length < 2) return <p className="text-sm text-muted-foreground">{t.search.tooShort}</p>
  const people = await searchPeople(query)
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.search.results(query)}</CardTitle>
      </CardHeader>
      <CardContent>
        {people.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.search.none}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3">
            {people.map((p) => (
              <li key={p.id} className="flex min-w-0 items-center gap-3">
                <Avatar className="size-9">
                  {p.avatarUrl && <AvatarImage src={p.avatarUrl} alt="" />}
                  <AvatarFallback>{initials(p.name)}</AvatarFallback>
                </Avatar>
                <Link href={`/u/${p.username}`} className="min-w-0 flex-1 hover:underline">
                  <div className="[overflow-wrap:anywhere] font-medium">{p.name}</div>
                  <div className="[overflow-wrap:anywhere] text-xs text-muted-foreground">
                    @{p.username}
                    {p.bio ? ` · ${p.bio}` : ""}
                  </div>
                </Link>
                <FollowButton profileId={p.id} name={p.name} following={p.following} signedIn />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

async function Friends() {
  const [{ people, feed, today, timeZone, highFived, nudgedToday, sharedStreaks }, { locale, t }, pacts, myHabits, challenges] = await Promise.all([
    getFriendsData(),
    getT(),
    getPacts(),
    getMyHabitChoices(),
    getChallenges(),
  ])
  // pacts live here now (they were on Today): invitations, shared streaks, proofs, ending one
  const pactCheckins = await getPactCheckins(pacts.flatMap((p) => (p.myHabit ? [p.myHabit.id] : [])))
  const challengesCard = (
    <>
      {pacts.length > 0 && <PactsBlock pacts={pacts} checkins={pactCheckins} today={today} habits={myHabits} />}
      <ChallengesCard challenges={challenges} habits={myHabits} people={people} />
    </>
  )
  const inPact = new Set(pacts.map((p) => p.partner.username))

  if (people.length === 0) {
    return (
      <div className="grid gap-6">
      {challengesCard}
      <Card className="items-center border-dashed py-12 text-center">
        <IconTile icon={UsersIcon} tone="sky" size="lg" />
        <div className="grid gap-1">
          <h2 className="font-medium">{t.friends.emptyTitle}</h2>
          <p className="max-w-sm text-sm text-muted-foreground">{t.friends.emptyText}</p>
        </div>
        <Button variant="outline" render={<Link href="/u/demo" />}>
          {t.friends.tryDemo}
        </Button>
      </Card>
      </div>
    )
  }

  // a nudge only makes sense for someone with no check-in today
  const checkedInToday = new Set(feed.filter((f) => f.date === today).map((f) => f.person.id))

  // group the feed by day, newest first
  const days = new Map<string, FeedItem[]>()
  const sorted = [...feed].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  for (const item of sorted) days.set(item.date, [...(days.get(item.date) ?? []), item])

  const dayLabel = (date: string) =>
    date === today
      ? t.friends.today
      : date === addDays(today, -1)
        ? t.friends.yesterday
        : formatDay(locale, date, { weekday: "long", month: "long", day: "numeric" })

  return (
    <div className="grid gap-6">
      <SharedStreaksCard rows={sharedStreaks} locale={locale} />
      {challengesCard}
      <Card>
        <CardHeader>
          <CardTitle>{t.friends.peopleTitle}</CardTitle>
          <CardDescription>{t.friends.followingCount(people.length)}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-1 gap-3">
            {people.map((p) => (
              <li key={p.id} className="flex min-w-0 items-center gap-3">
                <Avatar className="size-9">
                  {p.avatarUrl && <AvatarImage src={p.avatarUrl} alt="" />}
                  <AvatarFallback>{initials(p.name)}</AvatarFallback>
                </Avatar>
                <Link href={`/u/${p.username}`} className="min-w-0 flex-1 hover:underline">
                  <div className="[overflow-wrap:anywhere] font-medium">{p.name}</div>
                  <div className="[overflow-wrap:anywhere] text-xs text-muted-foreground">
                    {inPact.has(p.username) ? `${t.pacts.inPact} · ` : ""}
                    {p.status ? p.status : `@${p.username}`}
                  </div>
                </Link>
                <PersonMenu
                  profileId={p.id}
                  name={p.name}
                  habits={myHabits}
                  inPact={inPact.has(p.username)}
                  canNudge={!checkedInToday.has(p.id) && !nudgedToday.has(p.id)}
                />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {feed.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">{t.friends.feedEmpty}</p>
      ) : (
        <>
          {[...days].slice(0, 3).map(([date, items]) => (
            <FeedDay
              key={date}
              date={date}
              label={dayLabel(date)}
              items={items}
              locale={locale}
              timeZone={timeZone}
              highFived={highFived}
              // high fives are for fresh check-ins: today and yesterday
              cheerable={date >= addDays(today, -1)}
            />
          ))}
          {days.size > 3 && (
            <details className="group grid gap-6">
              <summary className="cursor-pointer list-none text-center text-sm text-muted-foreground hover:text-foreground">
                {t.friends.olderDays(days.size - 3)}
              </summary>
              <div className="mt-6 grid gap-6">
                {[...days].slice(3).map(([date, items]) => (
                  <FeedDay
              key={date}
              date={date}
              label={dayLabel(date)}
              items={items}
              locale={locale}
              timeZone={timeZone}
              highFived={highFived}
              // high fives are for fresh check-ins: today and yesterday
              cheerable={date >= addDays(today, -1)}
            />
                ))}
              </div>
            </details>
          )}
        </>
      )}
    </div>
  )
}

/** One day of the feed: one row per person, their check-ins as a quiet line, and a high five. */
function FeedDay({
  date,
  label,
  items,
  locale,
  timeZone,
  highFived,
  cheerable,
}: {
  date: string
  label: string
  items: FeedItem[]
  locale: Locale
  timeZone: string
  highFived: Set<string>
  cheerable: boolean
}) {
  const byPerson = new Map<string, FeedItem[]>()
  for (const item of items) byPerson.set(item.person.username, [...(byPerson.get(item.person.username) ?? []), item])
  const time = (iso: string) =>
    // "8:05", "20:15" in Russian; "8:05 AM" in English — no leading zero
    new Intl.DateTimeFormat(intlLocale[locale], { hour: "numeric", minute: "2-digit", timeZone }).format(new Date(iso))
  return (
    <section className="grid gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">{label}</h2>
      <Card className="gap-0 py-0">
        <ul className="divide-y">
          {[...byPerson.values()].map((done) => {
            const person = done[0].person
            return (
              <li key={person.username} className="flex items-start gap-3 px-4 py-3">
                <Avatar className="size-8">
                  {person.avatarUrl && <AvatarImage src={person.avatarUrl} alt="" />}
                  <AvatarFallback className="text-xs">{initials(person.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <Link href={`/u/${person.username}`} className="[overflow-wrap:anywhere] text-sm font-medium hover:underline">
                      {person.name}
                    </Link>
                    {/* newest check-in of the day */}
                    <time className="shrink-0 text-xs text-muted-foreground">{time(done[0].createdAt)}</time>
                  </div>
                  {/* plain text with a color dot per habit — a sentence, not a wall of badges */}
                  <ul className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                    {done.map((item, i) => (
                      <li key={i} className="inline-flex items-center gap-1.5">
                        <span className={cn("size-1.5 rounded-full", habitColor(item.habit.color).dot)} aria-hidden />
                        {item.habit.name}
                      </li>
                    ))}
                  </ul>
                </div>
                {cheerable && (
                  <HighFiveButton toId={person.id} name={person.name} day={date} given={highFived.has(`${person.id}:${date}`)} />
                )}
              </li>
            )
          })}
        </ul>
      </Card>
    </section>
  )
}

/** "Invite a friend" in the header (needs the user's habits for the optional pact). */
async function FriendsInvite() {
  const habits = await getMyHabitChoices()
  return <InviteDialog habits={habits} />
}
