"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import { useEffect, useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { requestPasswordReset, resendConfirmation, signIn, signUp } from "@/app/actions/auth"
import { IconTile } from "@/components/icon-tile"
import { Link } from "@/components/link"
import { Notice } from "@/components/notice"
import { CircleAlertIcon, MailCheckIcon, MailWarningIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { validationMessage } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { linkErrorKey } from "@/lib/auth-errors"
import { joinPage } from "@/lib/auth-links"
import { authSchema, type AuthInput } from "@/lib/validation"

import type { OAuthProvider } from "@/lib/auth-providers"

import { OAuthButtons } from "./oauth-buttons"

type Mode = "signin" | "signup" | "forgot"
/** What the card shows after a submit, instead of the form. */
type Sent = { kind: "confirm" | "reset"; email: string }

const emailOnly = authSchema.pick({ email: true })

export function LoginForm({ providers }: { providers: OAuthProvider[] }) {
  const { t } = useI18n()
  const [mode, setMode] = useState<Mode>("signin")
  const [sent, setSent] = useState<Sent | null>(null)
  // signed in with an address that isn't confirmed yet ("Confirm email" on in Supabase)
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null)
  // invite links send new people here with ?signup=1; an experiment's or challenge's page adds
  // ?next=<that page>, to come back to after signing up or in (read in the browser: the page stays static)
  const [back, setBack] = useState<string | undefined>()
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (params.get("signup") === "1") setMode("signup")
    setBack(joinPage(params.get("next")) ?? undefined)
  }, [])
  const [pending, startTransition] = useTransition()

  const form = useForm<AuthInput>({
    resolver: zodResolver(authSchema),
    defaultValues: { email: "", password: "" },
  })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const res = mode === "signin" ? await signIn(values, back) : await signUp(values, back)
      // on success the action redirects, so we only get here on error / "check email"
      if (!res.ok) {
        if (res.reason === "email_not_confirmed") setUnconfirmed(values.email)
        else toast.error(res.error)
      } else if (res.message) setSent({ kind: "confirm", email: values.email })
    })
  )

  if (sent) {
    return (
      <Card className="w-full max-w-sm items-center text-center">
        <CardHeader className="w-full">
          <IconTile icon={MailCheckIcon} size="lg" className="mx-auto" />
          <CardTitle>{t.auth.checkInbox}</CardTitle>
          <CardDescription>
            {sent.kind === "reset" ? (
              t.auth.resetSent(sent.email)
            ) : (
              <>
                {t.auth.sentLink} <span className="font-medium text-foreground">{sent.email}</span>.
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid w-full gap-3">
          <p className="text-xs text-muted-foreground">{t.auth.newestLinkHint}</p>
          {sent.kind === "confirm" && <ResendButton email={sent.email} back={back} />}
          <Button
            variant="link"
            onClick={() => {
              setSent(null)
              setMode("signin")
            }}
          >
            {t.auth.backToSignIn}
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (mode === "forgot") {
    return <ForgotForm defaultEmail={form.getValues("email")} onBack={() => setMode("signin")} onSent={(email) => setSent({ kind: "reset", email })} />
  }

  const title = mode === "signin" ? t.auth.welcomeBack : t.auth.createAccount
  const subtitle = mode === "signin" ? t.auth.signInSubtitle : t.auth.signUpSubtitle
  const submit = mode === "signin" ? t.auth.submitSignIn : t.auth.submitSignUp

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {/* only this notice reads the URL, so the form itself is in the static HTML */}
        <Suspense>
          <LinkErrorNotice />
        </Suspense>

        {unconfirmed && (
          <Notice role="alert" icon={MailWarningIcon} tone="warning" title={t.auth.notConfirmedTitle} action={<ResendButton email={unconfirmed} back={back} size="sm" />}>
            {t.auth.notConfirmedText(unconfirmed)}
          </Notice>
        )}

        <OAuthButtons providers={providers} back={back} />
        <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
          <TabsList className="w-full">
            <TabsTrigger value="signin">{t.auth.tabSignIn}</TabsTrigger>
            <TabsTrigger value="signup">{t.auth.tabSignUp}</TabsTrigger>
          </TabsList>
        </Tabs>

        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          <div className="grid gap-2">
            <Label htmlFor="email">{t.auth.email}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={t.auth.emailPlaceholder}
              aria-invalid={!!errors.email}
              {...form.register("email")}
            />
            {errors.email && <p className="text-xs text-destructive">{validationMessage(t, errors.email.message)}</p>}
          </div>
          <div className="grid gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <Label htmlFor="password">{t.auth.password}</Label>
                {mode === "signin" && (
                  <button type="button" onClick={() => setMode("forgot")} className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                    {t.auth.forgotPassword}
                  </button>
                )}
              </div>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                aria-invalid={!!errors.password}
                {...form.register("password")}
              />
              {errors.password && <p className="text-xs text-destructive">{validationMessage(t, errors.password.message)}</p>}
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t.common.pleaseWait : submit}
          </Button>
        </form>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
            {t.legal.agree}{" "}
            <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
              {t.legal.termsLink}
            </Link>{" "}
            {t.legal.and}{" "}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
              {t.legal.privacyLink}
            </Link>
          .
        </p>
      </CardContent>
    </Card>
  )
}

/** "Forgot password?": an email only. The answer doesn't say whether the address has an account. */
function ForgotForm({ defaultEmail, onBack, onSent }: { defaultEmail: string; onBack: () => void; onSent: (email: string) => void }) {
  const { t } = useI18n()
  const [pending, start] = useTransition()
  const form = useForm<{ email: string }>({ resolver: zodResolver(emailOnly), defaultValues: { email: defaultEmail } })
  const { errors } = form.formState
  const onSubmit = form.handleSubmit(({ email }) =>
    start(async () => {
      const res = await requestPasswordReset(email)
      if (res.ok) onSent(email)
      else toast.error(res.error)
    })
  )
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t.auth.forgotTitle}</CardTitle>
        <CardDescription>{t.auth.forgotSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          <div className="grid gap-2">
            <Label htmlFor="reset-email">{t.auth.email}</Label>
            <Input id="reset-email" type="email" autoComplete="email" placeholder={t.auth.emailPlaceholder} aria-invalid={!!errors.email} {...form.register("email")} />
            {errors.email && <p className="text-xs text-destructive">{validationMessage(t, errors.email.message)}</p>}
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t.common.pleaseWait : t.auth.sendLink}
          </Button>
          <Button type="button" variant="link" onClick={onBack}>
            {t.auth.backToSignIn}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

/** Sends the sign-up confirmation again. Only the newest link works after that. */
function ResendButton({ email, back, size }: { email: string; back?: string; size?: "sm" }) {
  const { t } = useI18n()
  const [pending, start] = useTransition()
  return (
    <Button
      variant="outline"
      size={size}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await resendConfirmation(email, back)
          if (res.ok) toast.success(res.message)
          else toast.error(res.error)
        })
      }
    >
      {pending ? t.common.pleaseWait : t.auth.resend}
    </Button>
  )
}

/** Explains a failed email/OAuth link (?error=otp_expired etc.). */
function LinkErrorNotice() {
  const { t } = useI18n()
  const linkError = useSearchParams().get("error")
  if (!linkError) return null
  return <Notice role="alert" icon={CircleAlertIcon} tone="warning" title={t.auth.linkErrors[linkErrorKey(linkError)]} />
}
