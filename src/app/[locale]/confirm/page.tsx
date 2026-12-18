import type { Metadata } from "next"
import { Suspense } from "react"

import { confirmEmailLink } from "@/app/actions/auth"
import { IconTile } from "@/components/icon-tile"
import { Logo } from "@/components/logo"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getT } from "@/i18n/server"
import { NOINDEX } from "@/lib/seo"

import { ContinueButton } from "./continue-button"
import { MailCheckIcon } from "lucide-react"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auth.confirmLink.continue, robots: NOINDEX }
}

type Search = Promise<Record<string, string | string[] | undefined>>

/**
 * Where an email link lands (via /auth/confirm). Nothing is checked yet: the one-time token is
 * used only when the person presses "Continue" (confirmEmailLink), so a mail scanner opening
 * the link spends nothing. A plain form: it works before the page's scripts load, and without them.
 */
export default function ConfirmPage({ searchParams }: { searchParams: Search }) {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo />
      <Suspense fallback={<Skeleton className="h-64 w-full max-w-sm rounded-xl" />}>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function Confirm({ searchParams }: { searchParams: Search }) {
  const [params, { t }] = await Promise.all([searchParams, getT()])
  const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "")
  const type = one("type")
  const copy = type === "recovery" ? t.auth.confirmLink.recovery : type === "email_change" ? t.auth.confirmLink.email_change : t.auth.confirmLink.email
  return (
    <Card className="w-full max-w-sm items-center text-center">
      <CardHeader className="w-full">
        <IconTile icon={MailCheckIcon} size="lg" className="mx-auto" />
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.text}</CardDescription>
      </CardHeader>
      <CardContent className="grid w-full gap-3">
        <form action={confirmEmailLink} className="grid">
          <input type="hidden" name="token_hash" value={one("token_hash")} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="next" value={one("next")} />
          <ContinueButton label={t.auth.confirmLink.continue} pendingLabel={t.common.pleaseWait} />
        </form>
        <p className="text-xs text-muted-foreground">{t.auth.confirmLink.why}</p>
      </CardContent>
    </Card>
  )
}
