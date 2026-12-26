"use client"

import { ExternalLinkIcon, LogOutIcon } from "lucide-react"

import { Link } from "@/components/link"
import { signOutEverywhere } from "@/components/sign-out-button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useI18n } from "@/i18n/client"
import { initials } from "@/lib/initials"

type Props = {
  email: string | null
  username: string
  displayName: string | null
  isPublic: boolean
  avatarUrl: string | null
}

/**
 * The account at the bottom of the sidebar: the avatar (and the name when the sidebar is wide).
 * Only what the sidebar doesn't already have — Profile and Settings are rows of their own, the
 * archive is in Profile: who is signed in, the public page and signing out.
 */
export function UserMenu({ email, username, displayName, isPublic, avatarUrl }: Props) {
  const { t } = useI18n()
  const name = displayName || username
  return (
    <DropdownMenu>
      {/* one row of the sidebar's bottom: same height, the avatar in the icon column, the name on the labels' line */}
      <DropdownMenuTrigger render={<Button variant="ghost" className="h-auto min-h-9 w-full justify-center gap-2.25 px-0 py-1.5 text-muted-foreground hover:text-foreground wide:justify-start wide:px-2" />}>
        {/* named by its content: "Account menu" + the visible initials (WCAG 2.5.3) */}
        <span className="sr-only">{t.nav.accountMenu} </span>
        <Avatar className="size-5 shrink-0">
          {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
        </Avatar>
        {/* a long name wraps (the row grows), it isn't cut */}
        <span className="sr-only min-w-0 text-left text-sm font-medium [overflow-wrap:anywhere] wide:not-sr-only">{name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <div className="[overflow-wrap:anywhere] font-medium text-foreground">{name}</div>
            {email && <div className="[overflow-wrap:anywhere] text-xs font-normal">{email}</div>}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        {isPublic && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href={`/u/${username}`} />}>
              <ExternalLinkIcon /> {t.nav.publicProfile}
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={signOutEverywhere}>
          <LogOutIcon /> {t.nav.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
