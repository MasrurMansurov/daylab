import { getCurrentUser, getGuestJourney } from "@/lib/data"
import { guestSave } from "@/lib/journey"

import { GuestBanner } from "./guest-banner"

/** Server half: guests see where their data stands, and from the third day an offer to save it. */
export async function GuestGate() {
  const user = await getCurrentUser()
  if (!user?.isGuest) return null
  return <GuestBanner {...guestSave(await getGuestJourney(user.id))} />
}
