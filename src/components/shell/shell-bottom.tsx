"use client"

import { CircleCheckBigIcon, LogInIcon, SettingsIcon, type LucideIcon } from "lucide-react"
import { usePathname } from "next/navigation"

import { LanguageSwitcher } from "@/components/language-switcher"
import { Link } from "@/components/link"
import { RailTip } from "@/components/shell/rail-tooltip"
import { UserMenu } from "@/components/user-menu"
import { splitLocale } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { navFor, type Role } from "@/lib/nav"

import { SidebarToggle } from "./sidebar-toggle"

export type Account = { email: string | null; username: string; displayName: string | null; isPublic: boolean; avatarUrl: string | null }

/**
 * The bottom of the sidebar (from 768px; phones reach all of it through the tab bar and Profile):
 * in the app — Settings, the language, the account; for a visitor — the language and "Sign in";
 * for a demo guest on a public page — the language and the way back to their habits. Then the fold.
 */
export function ShellBottom({ role, account }: { role: Role; account: Account | null }) {
  const { t } = useI18n()
  const model = navFor(role, splitLocale(usePathname()).path)
  return (
    <>
      {model.kind === "app" && <BottomLink href="/settings" icon={SettingsIcon} label={t.nav.settings} />}
      <LanguageSwitcher />
      {model.kind === "app" ? (
        account && <UserMenu {...account} />
      ) : model.guest ? (
        <BottomLink href="/dashboard" icon={CircleCheckBigIcon} label={t.nav.backToHabits} />
      ) : (
        <BottomLink href="/login" icon={LogInIcon} label={t.nav.signIn} />
      )}
      <SidebarToggle />
    </>
  )
}

function BottomLink({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  return (
    // the name in the rail's one tooltip (shell-nav mounts it)
    <RailTip
      label={label}
      render={
        <Link
          href={href}
          className="flex h-9 items-center justify-center gap-2.5 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground wide:justify-start wide:px-2.5"
        />
      }
    >
      <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="sr-only wide:not-sr-only">{label}</span>
    </RailTip>
  )
}
