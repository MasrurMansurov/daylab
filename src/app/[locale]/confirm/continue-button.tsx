"use client"

import { useFormStatus } from "react-dom"

import { Button } from "@/components/ui/button"

/** The form's submit button, showing that the link is being checked. */
export function ContinueButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? pendingLabel : label}
    </Button>
  )
}
