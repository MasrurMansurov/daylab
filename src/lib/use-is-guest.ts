"use client"

import { useEffect, useState } from "react"

import { createClient } from "@/lib/supabase/client"

/**
 * Is this browser's session a guest (the no-sign-up mode)? Read from the session cookie, no
 * request. Guests can't get notifications (no account to send them to), so asking a browser for
 * permission on their behalf would be for nothing.
 */
export function useIsGuest(): boolean {
  const [guest, setGuest] = useState(false)
  useEffect(() => {
    void createClient()
      .auth.getSession()
      .then(({ data }) => setGuest(data.session?.user.is_anonymous === true))
  }, [])
  return guest
}
