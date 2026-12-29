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

  it("finds the experiment for what the habit is about, not for a shared word", () => {
    expect(experimentFor("Make the bed")).toBeNull()
    expect(experimentFor("Заправить кровать")).toBeNull()
    expect(experimentFor("Call mom on the phone")).toBeNull()
    expect(experimentFor("Позвонить маме по телефону")).toBeNull()
    expect(experimentFor("Coffee with a friend")).toBeNull()
    expect(experimentFor("Кофе с другом")).toBeNull()
    expect(experimentFor("Go to bed by 23:00")?.slug).toBe("bed-by-23")
    expect(experimentFor("Sleep 8 hours")?.slug).toBe("bed-by-23")
    expect(experimentFor("Без телефона перед сном")?.slug).toBe("screens-off")
    expect(experimentFor("Screen time under 2 hours")?.slug).toBe("screens-off")
    expect(experimentFor("No coffee after 2 pm")?.slug).toBe("no-late-caffeine")
    expect(experimentFor("Без кофе после обеда")?.slug).toBe("no-late-caffeine")
  })

  it("matches at the start of a word only", () => {
    expect(experimentFor("Персональный бюджет")).toBeNull() // not "сон"
    expect(experimentFor("Sidewalk chalk with kids")).toBeNull() // not "walk"
  })

  it("in Spanish too, without taking «diario» (daily) for a diary", () => {
    expect(experimentFor("Caminar 30 minutos")?.slug).toBe("evening-walk")
    expect(experimentFor("Escribir un diario")?.slug).toBe("three-lines")
    expect(experimentFor("Sin cafeína después de comer")?.slug).toBe("no-late-caffeine")
    expect(experimentFor("Acostarme antes de las 23:00")?.slug).toBe("bed-by-23")
    expect(experimentFor("Una hora sin pantallas")?.slug).toBe("screens-off")
    expect(experimentFor("Ejercicio diario")).toBeNull()
    expect(experimentFor("Leer antes de dormir")).toBeNull()
    expect(experimentFor("Llamar por teléfono a mamá")).toBeNull()
  })

  it("suggests nothing when nothing fits — never the January experiment", () => {
    expect(experimentFor("Читать 10 страниц")).toBeNull()
    expect(experimentFor("Drink a glass of water")).toBeNull()
    expect(experimentFor("Телефон вне спальни")?.slug).not.toBe("phone-night")
  })
})
