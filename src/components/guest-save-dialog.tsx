"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { convertGuest, resendGuestConfirmation } from "@/app/actions/demo"
import { acceptInvite } from "@/app/actions/invites"
import { inviteAcceptedMessage } from "@/lib/invite"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { validationMessage } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { authSchema } from "@/lib/validation"

const schema = authSchema.extend({ keepSamples: z.boolean() })
type Values = z.infer<typeof schema>

/** Save the demo as an account. Loaded separately from the banner (see guest-banner.tsx). */
export function GuestSaveDialog({
  open,
  onOpenChange,
  back,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** come back to this page after the email link (an experiment's page), instead of Today */
  back?: string
}) {
  const { t } = useI18n()
  const router = useRouter()
  const setOpen = onOpenChange
  const [pending, start] = useTransition()
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "", keepSamples: false } })
  const { errors } = form.formState
  const keepSamples = useWatch({ control: form.control, name: "keepSamples" })
  // "Confirm email" on in Supabase: the address waits for its link; until then it's still the demo
  const [waitingFor, setWaitingFor] = useState<string | null>(null)

  const onSubmit = form.handleSubmit((values) =>
    start(async () => {
      const res = await convertGuest({ ...values, back })
      if (!res.ok) return void toast.error(res.error)
      if (res.pending) {
        setWaitingFor(values.email)
        return void router.refresh() // sample habits may be gone already
      }
      toast.success(res.message, { duration: 8000 })
      setOpen(false)
      // an invite opened before the demo applies now that there's an account
      const invite = await acceptInvite().catch(() => null)
      if (invite) toast.success(inviteAcceptedMessage(t.invite, invite), { duration: 8000 })
      router.refresh()
    })
  )

  if (waitingFor) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.demo.pendingTitle}</DialogTitle>
            <DialogDescription>{t.demo.pendingText(waitingFor)}</DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">{t.auth.newestLinkHint}</p>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await resendGuestConfirmation(waitingFor, back)
                if (res.ok) toast.success(res.message)
                else toast.error(res.error)
              })
            }
          >
            {pending ? t.common.pleaseWait : t.auth.resend}
          </Button>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.demo.dialogTitle}</DialogTitle>
          <DialogDescription>{t.demo.dialogText}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          <div className="grid gap-2">
            <Label htmlFor="guest-email">{t.auth.email}</Label>
            <Input id="guest-email" type="email" autoComplete="email" placeholder={t.auth.emailPlaceholder} aria-invalid={!!errors.email} {...form.register("email")} />
            {errors.email && <p className="text-xs text-destructive">{validationMessage(t, errors.email.message)}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="guest-password">{t.auth.password}</Label>
            <Input id="guest-password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
            {errors.password && <p className="text-xs text-destructive">{validationMessage(t, errors.password.message)}</p>}
          </div>
          <div className="flex items-start justify-between gap-4">
            <div className="grid gap-0.5">
              <Label htmlFor="guest-keep">{t.demo.keepSamples}</Label>
              <p className="text-xs text-muted-foreground">{t.demo.keepSamplesHint}</p>
            </div>
            <Switch id="guest-keep" checked={keepSamples} onCheckedChange={(v) => form.setValue("keepSamples", v)} />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? t.common.pleaseWait : t.demo.submit}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
