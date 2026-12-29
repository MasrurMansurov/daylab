import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { PUSH_ES } from "../../supabase/functions/send-reminders/text-es"

/**
 * The reminders function (Deno, deployed on its own) carries its texts in index.ts; Spanish lives
 * in text-es.ts. A key missing in Spanish would throw inside the sending loop ("t.x is not a
 * function"), so: every English key, the same kind of value, the same number of arguments.
 * (`deno check` checks the same through `TEXT.es satisfies typeof TEXT.en`.)
 */
const index = readFileSync(join(__dirname, "../../supabase/functions/send-reminders/index.ts"), "utf8")
const english = index.slice(index.indexOf("\n  en: {"), index.indexOf("\n  ru: {"))
/** key → number of arguments (-1: not a function), from the English block's own lines */
const shape = new Map(
  [...english.matchAll(/^ {4}(\w+): (\([^)]*\) =>|\{|"|`|BRAND_NAME)/gm)].map((m) => [
    m[1],
    m[2].startsWith("(") ? (m[2].match(/:/g)?.length ?? 0) : -1,
  ])
)

describe("the Spanish push texts", () => {
  it("have every English key, with the same arguments", () => {
    expect(shape.size).toBeGreaterThan(25)
    // testTitle is the product name, added in index.ts
    expect([...Object.keys(PUSH_ES), "testTitle"].sort()).toEqual([...shape.keys()].sort())
    for (const [key, args] of [...shape].filter(([k]) => k !== "testTitle")) {
      const value = PUSH_ES[key as keyof typeof PUSH_ES]
      expect(typeof value === "function" ? value.length : -1, key).toBe(args)
    }
    expect(Object.keys(PUSH_ES.freshTitle).sort()).toEqual(["month", "year"])
  })

  it("count habits in Spanish, one and many", () => {
    expect(PUSH_ES.labAlso(1)).toBe("Hoy queda 1 hábito.")
    expect(PUSH_ES.labAlso(3)).toBe("Hoy quedan 3 hábitos.")
    expect(PUSH_ES.many(2, "Leer, Meditar")).toBe("Hoy quedan 2 hábitos: Leer, Meditar")
    expect(PUSH_ES.riskTitle(5)).toBe("Tu racha de 5 días te espera")
    expect(PUSH_ES.labTitle(9, 28)).toBe("Noche 9 de 28 · experimento")
  })

  it("follow the glossary: «…» quotes, no ¡, no English left", () => {
    const all = Object.values(PUSH_ES)
      .flatMap((v) => (typeof v === "function" ? [(v as (...a: unknown[]) => string)("X", 2)] : typeof v === "string" ? [v] : Object.values(v)))
      .join("\n")
    expect(all).not.toMatch(/[“”"¡]/)
    expect(all).toContain("«X»")
    expect(all).not.toMatch(/\b(the|your|today|habit|streak)\b/i)
  })
})
