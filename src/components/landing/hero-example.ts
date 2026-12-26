import { analyze, assignment, ROLLING_PROTOCOLS, seasonFor, type Pair } from "@/lib/lab"

/**
 * The landing's example experiment: the evening walk and morning mood — never the January
 * experiment (phone and energy): a result shown before it starts could sway how its people
 * rate their mornings. A fixed season; the example mornings (1–5) give a modest, honest difference.
 *
 * The seed is chosen so the nights look like what a coin gives: 14 pairs shuffled, never more
 * than two pairs of the same kind in a row (the old seed opened with 8 walks in a row, which
 * reads as rigged). The result comes from the same analysis as the app's (lib/lab.ts analyze).
 */
export const EXAMPLE = seasonFor(ROLLING_PROTOCOLS.find((p) => p.slug === "evening-walk")!, "2026-03-02")
export const EXAMPLE_SEED = "daylab-example-12"
const USUAL = [3, 3, 4, 3, 2, 3, 4, 3, 3, 4, 3, 3, 3, 4]
const CHANGED = [4, 3, 4, 4, 3, 4, 4, 3, 4, 4, 3, 4, 4, 4]
/** nights done so far in the "during" picture */
export const EXAMPLE_TONIGHT = 20

export function exampleExperiment() {
  const nights = assignment(EXAMPLE, EXAMPLE_SEED)
  let a = 0
  let b = 0
  const data: Pair[] = nights.map((condition, i) => ({
    night: i + 1,
    block: Math.floor(i / EXAMPLE.blockDays),
    condition,
    value: condition === "A" ? USUAL[a++ % USUAL.length] : CHANGED[b++ % CHANGED.length],
  }))
  return { nights, data, result: analyze(EXAMPLE, EXAMPLE_SEED, data, { rounds: 400 }) }
}
