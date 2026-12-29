import { ES_ENABLED, type Locale } from "./locales"

/**
 * The account's language in Supabase's user metadata, which the email templates read
 * ({{ .Data.locale }}, stage 2b). Only with Spanish on — the one language whose emails will
 * differ; with it off these add nothing, so sign-up and guest sign-in send exactly what they sent.
 */
export const accountLocale = (locale: Locale): { data?: { locale: Locale } } => (ES_ENABLED ? { data: { locale } } : {})

/** signInAnonymously's argument: none with Spanish off (as before), the language with it on. */
export const guestSignIn = (locale: Locale) => (ES_ENABLED ? { options: { data: { locale } } } : undefined)
