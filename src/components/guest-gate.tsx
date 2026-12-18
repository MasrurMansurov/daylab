import { getCurrentUser, getGuestJourney } from "@/lib/data"
import { guestSave } from "@/lib/journey"

import { GuestBanner } from "./guest-banner"

/** Server half: guests see the day their data is deleted, and from the third day an offer to save it. */
export async function GuestGate() {
  const user = await getCurrentUser()
  if (!user?.isGuest) return null
  const { journey, deletesOn } = await getGuestJourney(user.id)
  return <GuestBanner {...guestSave(journey, deletesOn)} />
}
