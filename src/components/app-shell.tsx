import { Suspense, type ReactNode } from "react"

import { AppNav, AppNavFallback } from "@/components/app-nav"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Logo } from "@/components/logo"
import { UserMenu } from "@/components/user-menu"
import { getCurrentUser } from "@/lib/data"
import { createClient } from "@/lib/supabase/server"

/**
 * The signed-in app's frame. From 768px: a sidebar on the left (logo, the four
 * sections, the language and the account at the bottom) and a wide content area,
 * like a desktop app, not a stretched phone. On phones: a slim top bar and the
 * same navigation as a tab bar at the bottom. One <nav>, placed in the sidebar:
 * on phones the sidebar box dissolves (display: contents) and the nav pins itself
 * to the bottom edge.
 */
export function AppShell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col md:grid md:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="max-md:contents md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:gap-6 md:border-r md:bg-sidebar md:px-3 md:py-4">
        <div className="flex h-9 items-center px-2 max-md:hidden">
          <Logo href="/dashboard" />
        </div>
        {/* reads the URL (the current section) → outside the static shell */}
        <Suspense fallback={<AppNavFallback />}>
          <AppNav />
        </Suspense>
        <div className="mt-auto grid gap-1 max-md:hidden">
          <div className="px-1">
            <Suspense fallback={<div className="h-8" />}>
              <LanguageSwitcher />
            </Suspense>
          </div>
          <Suspense fallback={<div className="h-10" />}>
            <Account />
          </Suspense>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background px-4 md:hidden">
          <Logo href="/dashboard" />
          <Suspense fallback={<div className="h-8 w-12" />}>
            <LanguageSwitcher />
          </Suspense>
        </header>
        <main id="main" className="mx-auto w-full max-w-[72rem] flex-1 px-4 pt-6 pb-10 md:px-10 md:pt-10 md:pb-16">
          {children}
        </main>
        {footer}
      </div>
    </div>
  )
}

async function Account() {
  const user = await getCurrentUser()
  if (!user || user.isGuest) return null
  const supabase = await createClient()
  const { data: profile } = await supabase.from("profiles").select("username, display_name, is_public, avatar_url").eq("id", user.id).single()
  return (
    <UserMenu
      wide
      email={user.email}
      username={profile?.username ?? "me"}
      displayName={profile?.display_name ?? null}
      isPublic={profile?.is_public ?? false}
      avatarUrl={profile?.avatar_url ?? null}
    />
  )
}
