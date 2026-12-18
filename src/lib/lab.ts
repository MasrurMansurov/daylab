import { addDays, diffDays, type ISODate } from "./dates"
import { seededRandom, shuffle } from "./stats"

/**
 * Lab — a personal randomized experiment (n-of-1).
 *
 * This file is the pre-registration of the January pilot: the assignment, the
 * pairing and the analysis are fixed here, in code, before the first night.
 * Changing them after 1 January 2027 would mean fitting the rules to the data.
 *
 *  - Nights of the season are grouped in blocks of `blockDays` (the last block
 *    may be shorter). Blocks, not nights, are randomized: an effect that spills
 *    into the next night stays inside its block.
 *  - Balanced: half the blocks are A (as usual), half B (the change); with an
 *    odd number the seed decides the extra one. The seed is made by the
 *    database when someone joins — nobody picks a favourable layout.
 *  - Outcome: the rating of `outcome` on the day after the night
 *    (outcomeLag = 1), from the ordinary evening/morning rating (daily_moods).
 *    Unrated mornings simply drop out.
 *  - Primary estimate: mean(B) − mean(A) by assignment (intention to treat).
 *    The optional "did it happen?" taps are shown next to it and never filter
 *    it — filtering on what people managed to do would break the randomization.
 *  - p-value: re-randomize the block labels under the same balanced scheme
 *    (an exact-in-spirit randomization test, Monte Carlo). Not the
 *    within-weekday shuffle used for observational insights: here the coin
 *    flip itself is the null.
 *  - Interval: 90%, by inverting that test over a grid of constant shifts.
 *  - Levels by the smaller arm of rated nights: < 5 not enough, 5–9 early,
 *    10+ a verdict: clear (the interval excludes 0), about the same (inside
 *    ±SAME_BAND), or unclear.
 *  - Joining late: nights before the join day are not part of the person's
 *    experiment. The scheme (all blocks) stays the same, so the test is valid.
 */

export type Condition = "A" | "B"
export type Outcome = "energy" | "mood"

/**
 * One person's season: what the analysis, Today and the push work from. It is a
 * snapshot stored on the experiment row when the person joins (the database
 * fills it in) — for the January pilot exactly the protocol's 1–31 January.
 */
export type Season = {
  slug: string
  outcome: Outcome
  /** 1: the night's effect is read on the next day's rating */
  outcomeLag: 0 | 1
  blockDays: number
  /** the first and the last night of the season */
  start: ISODate
  end: ISODate
}

/** A fixed protocol: one season for everyone, with a last day to join. */
export type LabProtocol = Season & {
  /** the last day one can still join */
  joinUntil: ISODate
}

/** The January pilot: does a phone that sleeps outside the bedroom change next-day energy? */
export const PHONE_NIGHT: LabProtocol = {
  slug: "phone-night",
  outcome: "energy",
  outcomeLag: 1,
  blockDays: 2,
  start: "2027-01-01",
  end: "2027-01-31",
  joinUntil: "2027-01-10",
}
export const LAB_PROTOCOLS = [PHONE_NIGHT] as const
export const labProtocol = (slug: string): LabProtocol | null => LAB_PROTOCOLS.find((p) => p.slug === slug) ?? null

/**
 * Rolling protocols (Lab stage 2): a season of `seasonDays` nights starts on the
 * night you join. Every one is read on the next morning's rating (lag 1): the
 * night comes first, the rating after — a same-day outcome could be rated
 * before the change happened. Phrased as questions, nothing risky to do or skip.
 * Their texts live in the dictionaries (lab.protocols); their rows in the
 * protocols table must match (lab-db.test.ts). Once someone has joined, a
 * protocol never changes — a changed one gets a new slug.
 */
export type RollingProtocol = Pick<Season, "slug" | "outcome" | "outcomeLag" | "blockDays"> & { seasonDays: number }

const rolling = (slug: string, outcome: Outcome): RollingProtocol => ({ slug, outcome, outcomeLag: 1, blockDays: 2, seasonDays: 28 })
export const ROLLING_PROTOCOLS: readonly RollingProtocol[] = [
  rolling("screens-off", "energy"),
  rolling("no-late-caffeine", "energy"),
  rolling("bed-by-23", "energy"),
  rolling("evening-walk", "mood"),
  rolling("three-lines", "mood"),
]
export type AnyProtocol = LabProtocol | RollingProtocol
export const ALL_PROTOCOLS: readonly AnyProtocol[] = [...LAB_PROTOCOLS, ...ROLLING_PROTOCOLS]
export const anyProtocol = (slug: string): AnyProtocol | null => ALL_PROTOCOLS.find((p) => p.slug === slug) ?? null
export const isRolling = (p: AnyProtocol): p is RollingProtocol => "seasonDays" in p

/** The season a rolling protocol gets when someone joins on `startOn` (the database does the same). */
export function seasonFor(p: RollingProtocol, startOn: ISODate): Season {
  return { slug: p.slug, outcome: p.outcome, outcomeLag: p.outcomeLag, blockDays: p.blockDays, start: startOn, end: addDays(startOn, p.seasonDays - 1) }
}

export const MIN_PER_ARM = 5
export const VERDICT_PER_ARM = 10
export const SAME_BAND = 0.4
const ROUNDS = 1999
const GRID_STEP = 0.05
const GRID_MAX = 3

/** Night indexes (0-based) grouped into blocks. */
export function blocks(p: Pick<Season, "start" | "end" | "blockDays">): number[][] {
  const nights = diffDays(p.start, p.end) + 1
  const out: number[][] = []
  for (let i = 0; i < nights; i += p.blockDays) out.push(Array.from({ length: Math.min(p.blockDays, nights - i) }, (_, k) => i + k))
  return out
}

/** A balanced layout of block conditions drawn with `random`. */
function balancedLayout(nBlocks: number, random: () => number): Condition[] {
  const half = Math.floor(nBlocks / 2)
  const labels: Condition[] = [...Array<Condition>(half).fill("A"), ...Array<Condition>(half).fill("B")]
  if (nBlocks % 2) labels.push(random() < 0.5 ? "A" : "B")
  return shuffle(labels, random)
}

/** Each night's condition, from the seed (deterministic). */
export function assignment(p: Season, seed: string): Condition[] {
  const bs = blocks(p)
  const layout = balancedLayout(bs.length, seededRandom(`lab:${p.slug}:${seed}`))
  const nights: Condition[] = []
  bs.forEach((b, i) => b.forEach(() => nights.push(layout[i])))
  return nights
}

/** Tonight's condition, or null outside the season / before joining. */
export function conditionOn(p: Season, seed: string, joinedOn: ISODate, day: ISODate): { night: number; total: number; condition: Condition } | null {
  if (day < p.start || day > p.end || day < joinedOn) return null
  const night = diffDays(p.start, day)
  return { night: night + 1, total: diffDays(p.start, p.end) + 1, condition: assignment(p, seed)[night] }
}

export type Pair = { night: number; block: number; condition: Condition; value: number }

/** (night, next-day rating) pairs of one person's season so far. */
export function pairs(
  p: Season,
  seed: string,
  joinedOn: ISODate,
  ratings: ReadonlyMap<ISODate, { mood: number | null; energy: number | null }>,
  today: ISODate
): Pair[] {
  const conditions = assignment(p, seed)
  const blockOf = new Map<number, number>()
  blocks(p).forEach((b, i) => b.forEach((n) => blockOf.set(n, i)))
  const out: Pair[] = []
  conditions.forEach((condition, night) => {
    const day = addDays(p.start, night)
    if (day < joinedOn) return
    const rated = addDays(day, p.outcomeLag)
    if (rated > today) return
    const value = ratings.get(rated)?.[p.outcome]
    if (value == null) return
    out.push({ night, block: blockOf.get(night)!, condition, value })
  })
  return out
}

const meanDiff = (values: readonly number[], isB: readonly boolean[]): number => {
  let sb = 0
  let nb = 0
  let sa = 0
  let na = 0
  values.forEach((v, i) => {
    if (isB[i]) {
      sb += v
      nb++
    } else {
      sa += v
      na++
    }
  })
  return nb && na ? sb / nb - sa / na : NaN
}

/**
 * Randomization test of "no effect" (two-sided), re-drawing balanced block
 * layouts. `layouts` lets the interval reuse the same draws for every shift.
 */
function drawLayouts(nBlocks: number, random: () => number, rounds: number): Condition[][] {
  return Array.from({ length: rounds }, () => balancedLayout(nBlocks, random))
}

function pValue(values: readonly number[], blockIdx: readonly number[], observedB: readonly boolean[], layouts: readonly Condition[][]): number {
  const observed = meanDiff(values, observedB)
  if (!Number.isFinite(observed)) return 1
  let atLeast = 0
  let valid = 0
  for (const layout of layouts) {
    const d = meanDiff(
      values,
      blockIdx.map((b) => layout[b] === "B")
    )
    if (!Number.isFinite(d)) continue
    valid++
    if (Math.abs(d) >= Math.abs(observed) - 1e-12) atLeast++
  }
  return (atLeast + 1) / (valid + 1)
}

export type LabResult =
  | { level: "notEnough"; nA: number; nB: number }
  | {
      level: "early" | "clear" | "same" | "unclear"
      nA: number
      nB: number
      meanA: number
      meanB: number
      /** B − A on the outcome scale (1–5) */
      diff: number
      /** 90% interval of the effect (test inversion) */
      interval: [number, number]
      p: number
    }

const round2 = (x: number) => Math.round(x * 100) / 100

/** The analysis of one person's season (or of what's in so far). */
export function analyze(p: Season, seed: string, data: readonly Pair[], options: { rounds?: number } = {}): LabResult {
  const nB = data.filter((d) => d.condition === "B").length
  const nA = data.length - nB
  if (Math.min(nA, nB) < MIN_PER_ARM) return { level: "notEnough", nA, nB }

  const values = data.map((d) => d.value)
  const blockIdx = data.map((d) => d.block)
  const isB = data.map((d) => d.condition === "B")
  const layouts = drawLayouts(blocks(p).length, seededRandom(`lab-test:${p.slug}:${seed}`), options.rounds ?? ROUNDS)

  const diff = meanDiff(values, isB)
  const p0 = pValue(values, blockIdx, isB, layouts)

  // 90% interval: the shifts δ that the test doesn't reject at 10%
  // (under "B adds δ to every night", B values minus δ have no effect left)
  const kept: number[] = []
  for (let k = -GRID_MAX / GRID_STEP; k <= GRID_MAX / GRID_STEP; k++) {
    const delta = round2(k * GRID_STEP)
    const shifted = values.map((v, i) => (isB[i] ? v - delta : v))
    if (pValue(shifted, blockIdx, isB, layouts) > 0.1) kept.push(delta)
  }
  const interval: [number, number] = kept.length ? [kept[0], kept[kept.length - 1]] : [diff, diff]

  const mean = (want: boolean) => {
    const xs = values.filter((_, i) => isB[i] === want)
    return xs.reduce((s, x) => s + x, 0) / xs.length
  }
  const level =
    Math.min(nA, nB) < VERDICT_PER_ARM
      ? "early"
      : interval[0] > 0 || interval[1] < 0
        ? "clear"
        : interval[0] >= -SAME_BAND && interval[1] <= SAME_BAND
          ? "same"
          : "unclear"
  return { level, nA, nB, meanA: round2(mean(false)), meanB: round2(mean(true)), diff: round2(diff), interval, p: p0 }
}

/**
 * The envelope stays sealed until the last night's outcome is in: the day after
 * it, or that very day once it's rated (31 January's night → 1 or 2 February).
 */
export function revealOpen(p: Season, ratings: ReadonlyMap<ISODate, { mood: number | null; energy: number | null }>, today: ISODate): boolean {
  const lastOutcome = addDays(p.end, p.outcomeLag)
  if (today > lastOutcome) return true
  return today === lastOutcome && ratings.get(lastOutcome)?.[p.outcome] != null
}

/** What Today shows for an experiment (computed on the server, plain data). */
export type LabLine =
  | { kind: "invite"; slug: string }
  | { kind: "upcoming"; slug: string; daysTo: number }
  | {
      kind: "night"
      slug: string
      night: number
      total: number
      tonight: Condition
      /** last night's outcome (this morning's rating) is still missing */
      rateMorning: boolean
      /** last night was a "B" night: ask whether it happened (null = not answered) */
      lastNightB: { day: ISODate; followed: boolean | null } | null
    }
  | { kind: "waiting"; slug: string }
  | { kind: "result"; slug: string }

export function labLine(
  protocol: AnyProtocol,
  today: ISODate,
  me: null | {
    seed: string
    joinedOn: ISODate
    /** my season (the row's snapshot); the protocol's dates when absent (fixed protocols only) */
    season?: Season
    followed: ReadonlyMap<ISODate, boolean>
    ratings: ReadonlyMap<ISODate, { mood: number | null; energy: number | null }>
  }
): LabLine | null {
  if (!me) {
    // only a fixed season with a join window is announced on Today
    if (isRolling(protocol)) return null
    return today <= protocol.joinUntil && diffDays(today, protocol.start) <= 31 ? { kind: "invite", slug: protocol.slug } : null
  }
  const p = me.season ?? (isRolling(protocol) ? null : protocol)
  if (!p) return null
  if (today < p.start) return { kind: "upcoming", slug: p.slug, daysTo: diffDays(today, p.start) }
  if (revealOpen(p, me.ratings, today)) return diffDays(addDays(p.end, p.outcomeLag), today) <= 14 ? { kind: "result", slug: p.slug } : null
  const tonight = conditionOn(p, me.seed, me.joinedOn, today)
  const yesterday = addDays(today, -1)
  const last = conditionOn(p, me.seed, me.joinedOn, yesterday)
  const rateMorning = last !== null && me.ratings.get(addDays(yesterday, p.outcomeLag))?.[p.outcome] == null
  if (!tonight) return { kind: "waiting", slug: p.slug } // the season is over, the last morning isn't rated yet
  return {
    kind: "night",
    slug: p.slug,
    night: tonight.night,
    total: tonight.total,
    tonight: tonight.condition,
    rateMorning,
    lastNightB: last?.condition === "B" ? { day: yesterday, followed: me.followed.get(yesterday) ?? null } : null,
  }
}
