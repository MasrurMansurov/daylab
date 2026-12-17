"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { KeyRoundIcon, LinkIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { setNewPassword } from "@/app/actions/auth"
import { IconTile } from "@/components/icon-tile"
import { Link } from "@/components/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { localizePath, validationMessage } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { authSchema } from "@/lib/validation"

const passwordOnly = authSchema.pick({ password: true })

export function ResetForm({ email }: { email: string }) {
  const { locale, t } = useI18n()
  const router = useRouter()
  const [pending, start] = useTransition()
  const form = useForm<{ password: string }>({ resolver: zodResolver(passwordOnly), defaultValues: { password: "" } })
  const { errors } = form.formState
  const onSubmit = form.handleSubmit(({ password }) =>
    start(async () => {
      const res = await setNewPassword(password)
      if (!res.ok) return void toast.error(res.error)
      toast.success(res.message)
      router.replace(localizePath(locale, "/dashboard"))
    })
  )
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <IconTile icon={KeyRoundIcon} size="lg" />
        <CardTitle>{t.auth.newPasswordTitle}</CardTitle>
        <CardDescription>{t.auth.newPasswordFor(email)}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          {/* lets the browser's password manager save it under the right account */}
          <input type="email" autoComplete="username" value={email} readOnly hidden />
          <div className="grid gap-2">
            <Label htmlFor="new-password">{t.auth.newPassword}</Label>
            <Input id="new-password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
            {errors.password && <p className="text-xs text-destructive">{validationMessage(t, errors.password.message)}</p>}
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t.common.pleaseWait : t.auth.savePassword}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export function ResetExpired() {
  const { t } = useI18n()
  return (
    <Card className="w-full max-w-sm items-center text-center">
      <CardHeader className="w-full">
        <IconTile icon={LinkIcon} size="lg" className="mx-auto" />
        <CardTitle>{t.auth.resetExpiredTitle}</CardTitle>
        <CardDescription>{t.auth.resetExpiredText}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button render={<Link href="/login" />}>{t.auth.goToSignIn}</Button>
      </CardContent>
    </Card>
  )
}
