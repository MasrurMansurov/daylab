import { describe, expect, it } from "vitest"

import { authErrorKey, linkErrorKey } from "./auth-errors"
import { en } from "../i18n/dictionaries/en"
import { ru } from "../i18n/dictionaries/ru"

describe("linkErrorKey", () => {
  it("reads Supabase's error_code before the generic error", () => {
    // an expired confirmation link comes back as error=access_denied&error_code=otp_expired
    expect(linkErrorKey("otp_expired", "access_denied")).toBe("otp_expired")
  })
  it("a cancelled OAuth sign-in has only error=access_denied", () => {
    expect(linkErrorKey(null, "access_denied")).toBe("access_denied")
  })
  it("a link opened in another browser (no PKCE verifier here)", () => {
    expect(linkErrorKey("pkce_code_verifier_not_found")).toBe("other_browser")
    expect(linkErrorKey(null, "other_browser")).toBe("other_browser")
  })
  it("anything else falls back", () => {
    expect(linkErrorKey(null, null)).toBe("default")
    expect(linkErrorKey("something_new")).toBe("default")
  })
})

describe("authErrorKey", () => {
  it.each([
    ["invalid_credentials", "invalidCredentials"],
    ["email_not_confirmed", "emailNotConfirmed"],
    ["over_email_send_rate_limit", "tooManyEmails"],
    ["user_already_exists", "userExists"],
    ["email_exists", "userExists"],
    ["same_password", "samePassword"],
    ["weak_password", "weakPassword"],
  ] as const)("%s → %s", (code, key) => expect(authErrorKey(code)).toBe(key))
  it("a bare 429 is a rate limit", () => expect(authErrorKey(undefined, 429)).toBe("tooManyAttempts"))
  it("unknown codes stay unknown", () => expect(authErrorKey("nope", 400)).toBe("unknown"))
})

describe("every key has a message in both languages", () => {
  const linkKeys = ["otp_expired", "access_denied", "other_browser", "moved", "default"] as const
  const authKeys = ["invalidCredentials", "emailNotConfirmed", "tooManyEmails", "tooManyAttempts", "userExists", "weakPassword", "samePassword", "unknown"] as const
  for (const [lang, t] of [["en", en], ["ru", ru]] as const) {
    it(lang, () => {
      for (const k of linkKeys) expect(t.auth.linkErrors[k], `${lang} linkErrors.${k}`).toBeTruthy()
      for (const k of authKeys) expect(t.auth.errors[k], `${lang} errors.${k}`).toBeTruthy()
    })
  }
})
