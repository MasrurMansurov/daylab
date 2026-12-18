"use client"

import { ArrowRightIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { Link } from "@/components/link"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/client"
import { cn } from "@/lib/utils"

/**
 * The landing's main action: "Start without signing up" → /start. Someone who already has a
 * session here (a guest: accounts are sent to Today before the landing renders) gets "Back to my
 * habits" instead. Decided in the browser, so the landing stays one cached page for everyone.
 */
export function StartButton({ className }: { className?: string }) {
  const { t } = useI18n()
  const [returning, setReturning] = useState(false)
  useEffect(() => {
    // the Supabase session cookie (sb-<ref>-auth-token, maybe in chunks); its value isn't read
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReturning(/(?:^|;\s*)sb-[^=;]+-auth-token(?:\.0)?=/.test(document.cookie))
  }, [])
  return (
    <Button size="lg" className={cn("h-12 px-5", className)} render={<Link href={returning ? "/dashboard" : "/start"} />}>
      {returning ? t.landing.continue : t.landing.start} <ArrowRightIcon aria-hidden />
    </Button>
  )
}
