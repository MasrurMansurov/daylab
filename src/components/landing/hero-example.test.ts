import { describe, expect, it } from "vitest"

import { EXAMPLE_TONIGHT, exampleExperiment } from "./hero-example"

const longestRun = (nights: readonly string[]) => {
  let longest = 0
  let run = 0
  nights.forEach((c, i) => {
    run = i > 0 && nights[i - 1] === c ? run + 1 : 1
    longest = Math.max(longest, run)
  })
  return longest
}

describe("the landing's example experiment", () => {
  const { nights, result } = exampleExperiment()

  it("looks like a coin: never more than two pairs of the same nights in a row", () => {
    expect(nights).toHaveLength(28)
    expect(longestRun(nights)).toBeLessThanOrEqual(4)
  })

  it("the nights shown so far are about half and half", () => {
    const shown = nights.slice(0, EXAMPLE_TONIGHT)
    const walks = shown.filter((c) => c === "B").length
    expect(Math.abs(walks - (shown.length - walks))).toBeLessThanOrEqual(2)
  })

  it("the result is what the app's analysis gives for these mornings: +0.5, likely +0.2…+0.8", () => {
    expect(result.level).toBe("clear")
    if (result.level === "notEnough") return
    expect(result.diff).toBeCloseTo(0.5, 5)
    expect(result.interval[0]).toBeCloseTo(0.2, 5)
    expect(result.interval[1]).toBeCloseTo(0.8, 5)
  })
})
