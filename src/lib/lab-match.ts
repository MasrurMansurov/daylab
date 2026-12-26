import { ROLLING_PROTOCOLS, type RollingProtocol } from "./lab"

/**
 * Word stems (RU and EN) that tie a habit's name to an experiment testing the same thing.
 * Matched at the start of a word, so "сон" doesn't catch "персона". Kept short on purpose:
 * no experiment is better than a far-fetched one.
 */
const STEMS: Record<RollingProtocol["slug"], readonly string[]> = {
  "evening-walk": ["прогул", "гулять", "walk"],
  "three-lines": ["дневник", "три строки", "journal", "diary"],
  "screens-off": ["экран", "телефон", "смартфон", "соцсет", "screen", "phone", "social media"],
  "no-late-caffeine": ["кофе", "кофеин", "coffee", "caffeine"],
  "bed-by-23": ["спать", "сон", "отбой", "ложиться", "sleep", "bed"],
}

/**
 * The experiment that could test a habit fairly, found by the habit's name — one of the
 * 28-night experiments that start any day (never the January one). Null when nothing fits.
 */
export function experimentFor(habitName: string): RollingProtocol | null {
  const name = habitName.toLowerCase()
  for (const p of ROLLING_PROTOCOLS) {
    if ((STEMS[p.slug] ?? []).some((stem) => new RegExp(`(^|[^\\p{L}])${stem}`, "u").test(name))) return p
  }
  return null
}
