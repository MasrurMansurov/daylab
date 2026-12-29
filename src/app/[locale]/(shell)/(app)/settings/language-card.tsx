"use client"

import { useSwitchLocale } from "@/components/language-switcher"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { localeNames, locales } from "@/i18n"
import { useI18n } from "@/i18n/client"
import { cn } from "@/lib/utils"

/** The app's language (on phones the only place for it: there is no top bar). Like the theme card. */
export function LanguageCard() {
  const { locale, t } = useI18n()
  const switchTo = useSwitchLocale()
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.settings.language.title}</CardTitle>
        <CardDescription>{t.settings.language.text}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* one column per language served: two, or three with Spanish on */}
        <div
          role="radiogroup"
          aria-label={t.settings.language.title}
          className={cn("grid gap-1 rounded-lg border bg-muted/40 p-1", locales.length > 2 ? "grid-cols-3" : "grid-cols-2")}
        >
          {locales.map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              lang={l}
              aria-checked={locale === l}
              onClick={() => switchTo(l)}
              className={cn(
                "flex h-11 items-center justify-center rounded-md text-sm transition-colors",
                locale === l ? "bg-card font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {localeNames[l]}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
