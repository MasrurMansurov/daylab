import { readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"

import { LOCALE_COOKIE } from "@/i18n/config"
import { ATTRIBUTION_COOKIE } from "@/lib/attribution"
import { TIMEZONE_COOKIE } from "@/lib/dates"
import { INVITE_COOKIE } from "@/lib/invite"

import { LEGAL } from "./legal"

/**
 * Every cookie the code sets is described in the privacy policy, in both languages (the founder,
 * 27 Dec 2026). The code is scanned for every place a cookie is written; each one must resolve to a
 * cookie listed here, and each cookie listed here must be named in the policy's text. A new cookie
 * fails the first test until it is described in src/content/legal.ts and added below.
 */
const SESSION = "sb-…-auth-token"
const COOKIES: Record<string, string> = {
  [LOCALE_COOKIE]: LOCALE_COOKIE,
  [TIMEZONE_COOKIE]: TIMEZONE_COOKIE,
  [INVITE_COOKIE]: INVITE_COOKIE,
  [ATTRIBUTION_COOKIE]: ATTRIBUTION_COOKIE,
  // Supabase's session cookie (sb-<project ref>-auth-token, whole or in chunks), written by @supabase/ssr
  [SESSION]: SESSION,
}

/** Which cookie each write is, by the expression that names it (and the file, where the name is generic). */
const WRITES: { file: RegExp; name: string; cookie: string }[] = [
  { file: /.*/, name: "LOCALE_COOKIE", cookie: LOCALE_COOKIE },
  { file: /.*/, name: "TIMEZONE_COOKIE", cookie: TIMEZONE_COOKIE },
  { file: /.*/, name: "INVITE_COOKIE", cookie: INVITE_COOKIE },
  { file: /.*/, name: "ATTRIBUTION_COOKIE", cookie: ATTRIBUTION_COOKIE },
  // imported as `ATTRIBUTION_COOKIE as COOKIE`
  { file: /^src\/components\/attribution\.tsx$/, name: "COOKIE", cookie: ATTRIBUTION_COOKIE },
  // the Supabase clients pass on the session cookies the library hands them
  { file: /^src\/lib\/supabase\/(server|proxy)\.ts$/, name: "name", cookie: SESSION },
  { file: /^src\/lib\/supabase\/proxy\.ts$/, name: "c", cookie: SESSION },
  // the domain move clears the old address's session cookies
  { file: /^src\/app\/api\/handoff\/route\.ts$/, name: "c.name", cookie: SESSION },
]

const ROOT = join(__dirname, "..", "..")
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    if (e.isDirectory()) return sources(path)
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [path] : []
  })
}

/** Every place the code writes a cookie: document.cookie = `${NAME}=…`, cookies().set(NAME, …), x.cookies.set(NAME, …). */
function writes(): { file: string; name: string }[] {
  const patterns = [/document\.cookie\s*=\s*`\$\{([\w.]+)\}=/g, /cookies\(\)\)?\.set\(\s*([\w.]+)/g, /\.cookies\.set\(\s*([\w.]+)/g, /cookieStore\.set\(\s*([\w.]+)/g]
  return sources(join(ROOT, "src")).flatMap((path) => {
    const text = readFileSync(path, "utf8")
    const file = relative(ROOT, path).split("\\").join("/")
    return patterns.flatMap((re) => [...text.matchAll(re)].map((m) => ({ file, name: m[1] })))
  })
}

const policyText = (locale: "en" | "ru") => {
  const doc = LEGAL.privacy[locale]
  return [doc.intro, ...doc.sections.flatMap((s) => [s.heading, ...(s.items ?? []), ...(s.paragraphs ?? [])])].join("\n")
}

describe("privacy policy: cookies", () => {
  it("finds the places the code writes cookies (the scan itself works)", () => {
    const found = writes()
    expect(found.length).toBeGreaterThanOrEqual(6)
    expect(found.some((w) => w.name === "TIMEZONE_COOKIE")).toBe(true)
  })

  it("every cookie the code writes is a known one", () => {
    const unknown = writes().filter((w) => !WRITES.some((k) => k.name === w.name && k.file.test(w.file)))
    expect(unknown, "a new cookie: describe it in src/content/legal.ts (EN and RU), then add it to this test").toEqual([])
  })

  for (const locale of ["en", "ru"] as const) {
    it(`the policy names every cookie, with what it is for and how long it lasts (${locale})`, () => {
      const text = policyText(locale)
      for (const cookie of Object.values(COOKIES)) {
        const line = text.split("\n").find((l) => l.includes(`(${cookie})`))
        expect(line, `${cookie} in the ${locale} policy`).toBeDefined()
        // a lifetime in the same line: days, a year or "until you sign out"
        expect(line, `${cookie}: how long it lasts (${locale})`).toMatch(/\d+ (days?|year|дн|год)|\d+ дней|1 год/)
      }
    })
  }

  it("no line still says the site uses only what it needs", () => {
    expect(policyText("en")).not.toMatch(/only use what the app needs/i)
    expect(policyText("ru")).not.toMatch(/только необходимое/i)
  })
})
