import { readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"

import { ALL_LOCALES } from "./locales"

/**
 * Next's matcher and headers() need literal strings, so the languages are spelled out in
 * src/proxy.ts and next.config.ts. Every language of LOCALE_SETTINGS must be in each of them
 * (with its flag off the code turns it away, see src/proxy.ts); everywhere else a two-language
 * pattern like "(en|ru)" must not come back — those are built from `locales` at runtime.
 */
const ROOT = join(__dirname, "..", "..")
const read = (file: string) => readFileSync(join(ROOT, file), "utf8")
/** "(en|ru|es)" groups of two-letter codes */
const groups = (text: string) => [...text.matchAll(/\(((?:[a-z]{2}\|)+[a-z]{2})\)/g)].map((m) => m[1].split("|"))

describe("route patterns know every language", () => {
  it.each(["src/proxy.ts", "next.config.ts"])("%s: every language group has all of them", (file) => {
    const found = groups(read(file)).filter((g) => g.includes("en"))
    expect(found.length, file).toBeGreaterThan(0)
    for (const g of found) expect([...g].sort(), file).toEqual([...ALL_LOCALES].sort())
  })

  it("src/proxy.ts: the 'no language yet' matcher leaves every language alone", () => {
    const first = read("src/proxy.ts").match(/"\/\(\(\?!([^"]+)\)\.\*\)"/)
    expect(first, "matcher 1").not.toBeNull()
    for (const l of ALL_LOCALES) expect(first![1]).toContain(`${l}(?:/|$)`)
  })

  it("no other source file spells out the languages in a pattern", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = join(dir, e.name)
        return e.isDirectory() ? files(p) : /\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : []
      })
    const offenders = files(join(ROOT, "src"))
      .filter((p) => !p.endsWith("src/proxy.ts"))
      .flatMap((p) => {
        const text = readFileSync(p, "utf8")
        return groups(text)
          .filter((g) => g.includes("en") && g.includes("ru"))
          .map((g) => `${relative(ROOT, p)}: (${g.join("|")})`)
      })
    expect(offenders).toEqual([])
  })
})
