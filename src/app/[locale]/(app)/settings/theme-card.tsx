"use client"

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useI18n } from "@/i18n/client"
import { cn } from "@/lib/utils"

/**
 * Light or dark: by default as the device is set; a manual choice lives here (the
 * header button is gone). Stored by next-themes on this device.
 */
export function ThemeCard() {
  const { t } = useI18n()
  const { theme, setTheme } = useTheme()
  // the stored choice is only known in the browser
  const [mounted, setMounted] = useState(false)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])
  const current = mounted ? (theme ?? "system") : "system"
  const options = [
    { value: "system", label: t.settings.theme.system, Icon: MonitorIcon },
    { value: "light", label: t.settings.theme.light, Icon: SunIcon },
    { value: "dark", label: t.settings.theme.dark, Icon: MoonIcon },
  ] as const
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.settings.theme.title}</CardTitle>
        <CardDescription>{t.settings.theme.text}</CardDescription>
      </CardHeader>
      <CardContent>
        <div role="radiogroup" aria-label={t.settings.theme.title} className="grid grid-cols-1 gap-1 rounded-lg border bg-muted/40 p-1 min-[420px]:grid-cols-3">
          {options.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={current === value}
              onClick={() => setTheme(value)}
              className={cn(
                "flex h-11 items-center justify-center gap-2 rounded-md text-sm transition-colors",
                current === value ? "bg-card font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
