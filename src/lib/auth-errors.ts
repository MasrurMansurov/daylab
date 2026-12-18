/**
 * Supabase auth error codes → the messages people see (keys of t.auth.linkErrors /
 * t.auth.errors). The code paths work the same with "Confirm email" on or off:
 * with it off, the confirmation-related codes simply never arrive.
 */

/** An email link that didn't work (Supabase's ?error / ?error_code, or our own). */
export type LinkErrorKey = "otp_expired" | "access_denied" | "other_browser" | "moved" | "default"

export function linkErrorKey(errorCode: string | null | undefined, error?: string | null): LinkErrorKey {
  const code = errorCode ?? error
  switch (code) {
    case "otp_expired":
    case "flow_state_expired":
    case "flow_state_not_found":
      return "otp_expired"
    case "access_denied":
      return "access_denied"
    // our own: the link was opened in a different browser than the one that asked for it
    case "pkce_code_verifier_not_found":
    case "other_browser":
      return "other_browser"
    // our own: the domain move carried the data but not the sign-in (src/lib/domain-move.ts)
    case "moved":
      return "moved"
    default:
      return "default"
  }
}

/** A failed sign-in / sign-up / password call. */
export type AuthErrorKey =
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "tooManyEmails"
  | "tooManyAttempts"
  | "userExists"
  | "weakPassword"
  | "samePassword"
  | "unknown"

export function authErrorKey(code: string | undefined, status?: number): AuthErrorKey {
  switch (code) {
    case "invalid_credentials":
      return "invalidCredentials"
    case "email_not_confirmed":
      return "emailNotConfirmed"
    case "over_email_send_rate_limit":
      return "tooManyEmails"
    case "over_request_rate_limit":
      return "tooManyAttempts"
    case "user_already_exists":
    case "email_exists":
      return "userExists"
    case "weak_password":
      return "weakPassword"
    case "same_password":
      return "samePassword"
    default:
      return status === 429 ? "tooManyAttempts" : "unknown"
  }
}
