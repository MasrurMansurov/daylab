import { Suspense, type ReactNode } from "react"

import { Link } from "@/components/link"
import { LogoMark, Wordmark } from "@/components/logo"
import { BRAND_NAME } from "@/lib/brand"
import { getCurrentUser } from "@/lib/data"
import type { Role } from "@/lib/nav"
import { createClient } from "@/lib/supabase/server"

import { ShellBottom, type Account } from "./shell-bottom"
import { ShellNav, ShellNavFallback } from "./shell-nav"

/**
 * The one frame for the whole site — the app and the public pages alike (the (shell) layout, so it
 * stays put while you move between pages). From 1024px a sidebar (it folds to icons, remembered on
 * the device); 768–1023px the same, narrow; on phones the menu is a tab bar at the bottom and there
 * is no top bar. The frame itself is static; who you are (visitor, demo guest, account) streams into
 * a placeholder of the same size, so nothing jumps and no visitor menu flashes for an account.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div data-shell className="flex min-h-full flex-1 flex-col md:grid md:grid-cols-[4rem_minmax(0,1fr)] wide:grid-cols-[15.5rem_minmax(0,1fr)] print:block">
      <aside
        id="sidebar"
        className="max-md:contents md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:gap-5 md:border-r md:bg-sidebar md:py-4 md:pr-2 md:pl-[max(0.5rem,env(safe-area-inset-left))] wide:px-3 print:hidden"
      >
        <div className="flex h-9 items-center justify-center max-md:hidden wide:justify-start wide:px-2">
          {/* the proxy sends a signed-in person from "/" to Today */}
          <Link href="/" prefetch={false} aria-label={BRAND_NAME} className="flex items-center gap-2 rounded-md">
            <LogoMark size={24} />
            <Wordmark height={16} className="hidden translate-y-[1px] wide:block" />
          </Link>
        </div>
        <Suspense fallback={<ShellNavFallback />}>
          <Nav />
        </Suspense>
        <div className="mt-auto grid gap-0.5 max-md:hidden">
          <Suspense fallback={null}>
            <Bottom />
          </Suspense>
        </div>
      </aside>
      {/* phones: room at the bottom for the tab bar (and the home indicator), so it covers nothing */}
      <div className="flex min-w-0 flex-1 flex-col max-md:pb-[calc(4.25rem+env(safe-area-inset-bottom))] print:pb-0">{children}</div>
    </div>
  )
}

const roleOf = (user: Awaited<ReturnType<typeof getCurrentUser>>): Role => (!user ? "visitor" : user.isGuest ? "guest" : "account")

async function Nav() {
  return <ShellNav role={roleOf(await getCurrentUser())} />
}

async function Bottom() {
  const user = await getCurrentUser()
  const role = roleOf(user)
  let account: Account | null = null
  if (user && role === "account") {
    const supabase = await createClient()
    const { data: profile } = await supabase.from("profiles").select("username, display_name, is_public, avatar_url").eq("id", user.id).single()
    account = {
      email: user.email,
      username: profile?.username ?? "me",
      displayName: profile?.display_name ?? null,
      isPublic: profile?.is_public ?? false,
      avatarUrl: profile?.avatar_url ?? null,
    }
  }
  return <ShellBottom role={role} account={account} />
}
