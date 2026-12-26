import type { Metadata } from "next"

import { HomeScreenNote } from "@/components/home-screen-note"
import { Link } from "@/components/link"
import { Logo } from "@/components/logo"
import { StarterPicker } from "@/components/starter-picker"
import { TryDemoButton } from "@/components/try-demo-button"
import { Card } from "@/components/ui/card"
import { getT } from "@/i18n/server"
import { NOINDEX } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: (await getT()).t.start.metaTitle }, robots: NOINDEX }
}

/**
 * The first screen for someone new (links in posts, the landing's main button): Today with
 * one question. Static, from the CDN — no account exists until a habit is chosen.
 */
export default async function StartPage() {
  const { t } = await getT()
  return (
    <>
      {/* no menu here: one question, and only the logo (as on /login) */}
      <header className="mx-auto flex h-14 w-full max-w-3xl items-center px-4">
        <Logo />
      </header>
      <main id="main" className="flex-1">
        <div className="mx-auto grid w-full max-w-3xl gap-6 px-4 pt-4 pb-10 sm:pb-14">
          <HomeScreenNote className="max-w-none" />
          <div className="grid gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-balance">{t.start.title}</h1>
            <p className="max-w-md text-muted-foreground">{t.start.subtitle}</p>
          </div>
          {/* before the choice, where the doubt is: free, open, no account */}
          <p className="-mt-3 text-sm text-muted-foreground">{t.start.trust}</p>
          <Card className="px-4 py-5 sm:px-6">
            <StarterPicker />
          </Card>
          <div className="grid gap-1 text-sm text-muted-foreground">
            <TryDemoButton variant="ghost" source="start" className="h-auto w-fit px-0 py-1 text-left font-normal whitespace-normal underline underline-offset-4 hover:bg-transparent hover:text-foreground" label={t.landing.seeExample} />
            <p>
              {t.start.haveAccount}{" "}
              <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
                {t.start.signIn}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </>
  )
}
