"use client"

import { useEffect } from "react"
import { toast } from "sonner"

import { useI18n } from "@/i18n/client"
import { linkErrorKey } from "@/lib/auth-errors"

/**
 * Says what an email link did, once, when it lands on Today:
 * ?account=confirmed (sign-up confirmed), ?account=saved (a guest's address confirmed:
 * the demo is now an account), ?link=<error> (the link didn't work for someone signed in).
 * Then drops the parameter, so a reload doesn't say it again.
 */
export function AccountNotice() {
  const { t } = useI18n()
  useEffect(() => {
    const url = new URL(window.location.href)
    const account = url.searchParams.get("account")
    const link = url.searchParams.get("link")
    if (!account && !link) return
    if (account === "confirmed") toast.success(t.auth.emailConfirmed, { duration: 8000 })
    if (account === "saved") toast.success(t.demo.savedConfirmed, { duration: 8000 })
    if (link) toast.error(t.auth.linkErrors[linkErrorKey(link)], { duration: 12_000 })
    url.searchParams.delete("account")
    url.searchParams.delete("link")
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash)
  }, [t])
  return null
}
