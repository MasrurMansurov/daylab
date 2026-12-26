import { describe, expect, it } from "vitest"

import { experimentFor } from "./lab-match"

describe("experimentFor — an experiment that tests what a habit is about", () => {
  it("finds one by the habit's name, in Russian and English", () => {
    expect(experimentFor("Вечерняя прогулка")?.slug).toBe("evening-walk")
    expect(experimentFor("Walk 20 minutes")?.slug).toBe("evening-walk")
    expect(experimentFor("Без кофе после обеда")?.slug).toBe("no-late-caffeine")
    expect(experimentFor("No phone in bed")?.slug).toBe("screens-off")
    expect(experimentFor("Лечь спать до 23:00")?.slug).toBe("bed-by-23")
    expect(experimentFor("Дневник: три строки")?.slug).toBe("three-lines")
  })

  it("matches at the start of a word only", () => {
    expect(experimentFor("Персональный бюджет")).toBeNull() // not "сон"
    expect(experimentFor("Sidewalk chalk with kids")).toBeNull() // not "walk"
  })

  it("suggests nothing when nothing fits — never the January experiment", () => {
    expect(experimentFor("Читать 10 страниц")).toBeNull()
    expect(experimentFor("Drink a glass of water")).toBeNull()
    expect(experimentFor("Телефон вне спальни")?.slug).not.toBe("phone-night")
  })
})
