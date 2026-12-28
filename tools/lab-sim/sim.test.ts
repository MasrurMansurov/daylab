import { expect, it } from "vitest"

import { addDays, type ISODate } from "@/lib/dates"
import { analyze, assignment, pairs, ROLLING_PROTOCOLS, seasonFor, type Season } from "@/lib/lab"
import { seededRandom } from "@/lib/stats"

/**
 * How often a 28-night experiment gets it right: the analysis of src/lib/lab.ts, run on simulated
 * people. The 28-night row of the README's table and the table on /guides/does-this-habit-work.
 *
 * The model: each simulated person does every changed night and rates every morning 1–5 (energy).
 * A rating is 3, plus the effect after a changed night, plus noise: the sum of three uniform draws
 * minus 1.5, times 1.6 (a standard deviation of 0.8), rounded and kept within 1–5. "Found" = the
 * analysis says "clear" (its 90% interval leaves out zero), in the right direction for a real effect.
 *
 * The seeds are the ones of the runs behind the published numbers (27–29 Dec 2026), so running this
 * gives the same counts. Run: npx vitest run -c tools/lab-sim/vitest.config.ts (about 15 minutes).
 */
type Ratings = Map<ISODate, { mood: number | null; energy: number | null }>

function ratings(p: Season, seed: string, effect: number): Ratings {
  const random = seededRandom(`w:${seed}`)
  const r: Ratings = new Map()
  assignment(p, seed).forEach((c, n) => {
    const v = Math.round(3 + (c === "B" ? effect : 0) + (random() + random() + random() - 1.5) * 1.6)
    r.set(addDays(p.start, n + 1), { mood: null, energy: Math.min(5, Math.max(1, v)) })
  })
  return r
}

const ROWS: { effect: number; runs: [prefix: string, count: number][]; found: number }[] = [
  { effect: 0, runs: [["sim-roll-0", 1000], ["sim2-roll-0", 2000]], found: 179 },
  { effect: 1, runs: [["sim-roll-1", 1000], ["sim3-roll-1", 1000]], found: 1653 },
  { effect: 0.5, runs: [["sim4-roll-0.5", 1000]], found: 330 },
]

const p = seasonFor(ROLLING_PROTOCOLS[0], "2027-02-01")

for (const row of ROWS) {
  const total = row.runs.reduce((s, [, n]) => s + n, 0)
  it(`28 nights, effect ${row.effect}: ${row.found} of ${total} found`, () => {
    let found = 0
    for (const [prefix, count] of row.runs) {
      for (let i = 0; i < count; i++) {
        const seed = `${prefix}-${i}`
        const res = analyze(p, seed, pairs(p, seed, p.start, ratings(p, seed, row.effect), addDays(p.end, 2)))
        if (res.level === "clear" && (row.effect === 0 || res.diff > 0)) found++
      }
    }
    console.log(`28 nights, effect ${row.effect}: clear ${found}/${total} = ${((100 * found) / total).toFixed(1)}%`)
    expect(found).toBe(row.found)
  })
}
