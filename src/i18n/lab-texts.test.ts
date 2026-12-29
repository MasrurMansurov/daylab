import { describe, expect, it } from "vitest"

import { en } from "./dictionaries/en"
import { ru } from "./dictionaries/ru"

// Texts of the experiment's screens fixed after the 1–3 February rehearsal (29 Dec 2026).
describe("rated mornings: the noun agrees with the number", () => {
  it("in Russian, after «из»: 1, 21, 31 → утра; 2, 11, 22, 28 → утр", () => {
    for (const [total, word] of [[1, "утра"], [21, "утра"], [31, "утра"], [2, "утр"], [11, "утр"], [22, "утр"], [28, "утр"]] as const) {
      expect(ru.lab.rated(0, total), String(total)).toBe(`Пока оценено 0 из ${total} ${word}. Результат запечатан до конца.`)
      expect(ru.experiments.rated(0, total), String(total)).toBe(`Оценено 0 из ${total} ${word}`)
    }
  })
  it("in English: 1 of 1 morning, 5 of 21 mornings", () => {
    expect(en.lab.rated(1, 1)).toBe("1 of 1 morning so far rated. The result is sealed until the end.")
    expect(en.lab.rated(5, 21)).toBe("5 of 21 mornings so far rated. The result is sealed until the end.")
    expect(en.experiments.rated(1, 1)).toBe("1 of 1 morning rated")
  })
})

describe("an early look", () => {
  it("says at least one kind is under 10, not each (13 and 9 is an early look too)", () => {
    expect(ru.lab.result.early).toBe("Пока меньше 10 оценённых утр хотя бы одного вида, так что это только первый взгляд.")
    expect(en.lab.result.early).toBe("Fewer than 10 rated mornings of at least one kind so far, so this is an early look only.")
  })
})

describe("leaving an experiment", () => {
  it("names what goes and what stays", () => {
    expect(ru.lab.leaveText).toBe("Ваши ночи и ответы в этом опыте удалятся, вернуть их нельзя. Утренние оценки останутся.")
    expect([ru.lab.leaveStay, ru.lab.leaveConfirm]).toEqual(["Остаться", "Выйти и удалить"])
    expect([en.lab.leaveStay, en.lab.leaveConfirm]).toEqual(["Stay", "Leave and delete"])
  })
})
