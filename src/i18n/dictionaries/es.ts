import type { Dictionary } from "./en"
import { en } from "./en"

/**
 * Spanish. Stage 2a: the English dictionary stands in, so the site builds and every test runs with
 * Spanish switched on (NEXT_PUBLIC_LOCALE_ES=1). Stage 2c replaces it with the translation
 * (docs/i18n-es/glossary.md), section by section.
 */
export const es: Dictionary = en
