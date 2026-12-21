import { Suspense } from "react"

import { AppNav } from "@/components/app-nav"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Link } from "@/components/link"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { UserMenu } from "@/components/user-menu"
import { getT } from "@/i18n/server"
import { getCurrentUser } from "@/lib/data"
import { createClient } from "@/lib/supabase/server"

/**
 * One header for the site and the app. `app` = rendered by the signed-in app:
 * the logo goes straight to Today (on public pages it goes to "/", and the proxy
 * forwards signed-in people from there).
 */
export function SiteHeader({ app = false }: { app?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:gap-4">
        <div className="flex items-center gap-6">
          <Logo href={app ? "/dashboard" : "/"} />
          {/* signed in: the app's sections (one nav — header row on desktop, tab bar on phones);
              signed out: the public pages worth a visit (desktop only). Reads the session + URL. */}
          <Suspense fallback={null}>
            <SessionNav app={app} />
          </Suspense>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {/* reads the current URL (usePathname) → keep it out of the static shell */}
          <Suspense fallback={<div className="h-8 w-12" />}>
            <LanguageSwitcher />
          </Suspense>
          <ThemeToggle />
          {/* reads the session → streams in behind its own boundary */}
          <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
            <UserArea app={app} />
          </Suspense>
        </div>
      </div>
    </header>
  )
}

/**
 * Account holders get the app's sections everywhere. A demo guest gets them only
 * inside the app — on public pages they're a visitor reading about Daylab.
 */
async function SessionNav({ app }: { app: boolean }) {
  const [user, { t }] = await Promise.all([getCurrentUser(), getT()])
  if (user && (app || !user.isGuest)) return <AppNav />
  return (
    <nav aria-label={t.nav.main} className="hidden items-center gap-1 md:flex">
      {[
        { href: "/demo", label: t.demoPage.link },
        { href: "/templates", label: t.guides.link },
        { href: "/leaderboard", label: t.nav.leaderboard },
      ].map(({ href, label }) => (
        <Link key={href} href={href} className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
          {label}
        </Link>
      ))}
    </nav>
  )
}

async function UserArea({ app }: { app: boolean }) {
  const [user, { t }] = await Promise.all([getCurrentUser(), getT()])
  if (!user) {
    return (
      // a quiet text link: the page's own main action is the one green button
      <Button size="sm" variant="ghost" render={<Link href="/login" />}>
        {t.common.signIn}
      </Button>
    )
  }
  // a demo guest on a public page: one way back to their demo (no account menu to offer)
  if (user.isGuest && !app) {
    return (
      // quiet, like "Sign in": the page's own main action is the one green button
      <Button size="sm" variant="ghost" render={<Link href="/dashboard" />}>
        {/* the short label on phones keeps the header within 320px; the name is always the visible text */}
        <span className="sm:hidden">{t.demo.backToDemoShort}</span>
        <span className="max-sm:hidden">{t.demo.backToDemo}</span>
      </Button>
    )
  }

  const supabase = await createClient()
  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, is_public, avatar_url")
    .eq("id", user.id)
    .single()

  return (
    // phones reach all of this through the Profile tab
    <div className="max-md:hidden">
      <UserMenu
        email={user.email}
        username={profile?.username ?? "me"}
        displayName={profile?.display_name ?? null}
        isPublic={profile?.is_public ?? false}
        avatarUrl={profile?.avatar_url ?? null}
      />
    </div>
  )
}
