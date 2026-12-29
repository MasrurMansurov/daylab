import { describe, expect, it } from "vitest"

import { LETTER_SYSTEM, letterPrompt, type LetterFacts } from "./letter"

describe("letterPrompt", () => {
  it("passes only aggregated facts and the locale", () => {
    const prompt = letterPrompt({
      name: "Masrur",
      locale: "ru",
      habits: [{ name: "Read", doneThisWeek: 5, target: 7, streak: "12 дней" }],
      review: { rate: 0.71, previous: 0.86, top: { name: "Read", done: 5, target: 7 }, behind: null },
      insights: [{ kind: "recovery", rate: 0.68, slips: 12 }],
      mood: { avg: 3.8, energyAvg: null, days: 4 },
    })
    expect(prompt).toContain("locale: ru")
    expect(prompt).toContain('"thisWeekCompletion": "71%"')
    expect(prompt).toContain('"sameDaysLastWeek": "86%"')
    expect(prompt).not.toMatch(/\d{4}-\d{2}-\d{2}/) // no raw dates / logs
  })

  const facts = (locale: LetterFacts["locale"]): LetterFacts => ({
    name: "Ana",
    locale,
    habits: [{ name: "Leer", doneThisWeek: 5, target: 7, streak: "12 días" }],
    review: { rate: 0.71, previous: null, top: null, behind: null },
    insights: [],
    mood: { avg: null, energyAvg: null, days: 0 },
  })

  it("in Spanish: the language and its rules come with the facts", () => {
    const prompt = letterPrompt(facts("es"))
    expect(prompt).toMatch(/^locale: es\nlanguage: write in Spanish \(es\)[^\n]*"tú", never "vosotros"[^\n]*\nname: Ana\n/)
  })

  it("in English and Russian: the prompt and the system text as before", () => {
    expect(letterPrompt(facts("en"))).toMatch(/^locale: en\nname: Ana\nfacts \(JSON\):\n/)
    expect(letterPrompt(facts("ru"))).toMatch(/^locale: ru\nname: Ana\nfacts \(JSON\):\n/)
    expect(LETTER_SYSTEM).toContain('- Write in the language given by "locale" (ru = Russian, en = English), addressing the person informally by first name if one is given.')
    expect(LETTER_SYSTEM).not.toMatch(/span|es =/i)
  })
})
