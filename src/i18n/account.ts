import { ES_ENABLED, type Locale } from "./locales"

/**
 * The account's language in Supabase's user metadata, which the email templates read
 * ({{ .Data.daylab_locale }}, supabase/templates). Our own key, not "locale": on every OAuth sign-in
 * Supabase copies the provider's claims into user_metadata, and its claims have a "locale" field
 * (GoTrue v2.199: Claims.Locale, merged by UpdateUserMetaData). Google doesn't fill it today,
 * LinkedIn and generic OIDC do; one upstream change and it would overwrite ours with "es-419".
 *
 * Only with Spanish on — the one language whose emails differ; with it off these add nothing, so
 * sign-up and guest sign-in send exactly what they sent.
 */
export const ACCOUNT_LOCALE_KEY = "daylab_locale"

export const accountLocale = (locale: Locale): { data?: { [ACCOUNT_LOCALE_KEY]: Locale } } =>
  ES_ENABLED ? { data: { [ACCOUNT_LOCALE_KEY]: locale } } : {}

/** signInAnonymously's argument: none with Spanish off (as before), the language with it on. */
export const guestSignIn = (locale: Locale) => (ES_ENABLED ? { options: accountLocale(locale) } : undefined)

/** The language stored on the account, if any. */
export const storedAccountLocale = (metadata: Record<string, unknown> | null | undefined): unknown => metadata?.[ACCOUNT_LOCALE_KEY]
