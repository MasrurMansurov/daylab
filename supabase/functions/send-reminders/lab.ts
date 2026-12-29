// Daylab Lab, inside the reminders function: which kind of night tonight is.
//
// A copy of the assignment in src/lib/lab.ts (the function is deployed on its
// own and can't import from the app). The two must agree night for night —
// src/lib/lab-push.test.ts compares them on hundreds of seeds. Change both or neither.
// Pure: no Deno or network imports, so the app's test runner can load it.

/** The product name in push titles. Equal to BRAND_NAME in src/lib/brand.ts (src/lib/brand.test.ts checks). */
export const BRAND_NAME = "Daylab"

export type Condition = "A" | "B"
export type ProtocolDates = { slug: string; start: string; end: string; blockDays: number }

function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
  let a = (h ^ (h >>> 16)) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(xs: T[], random: () => number): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[xs[i], xs[j]] = [xs[j], xs[i]]
  }
  return xs
}

const dayMs = 86_400_000
const diffDays = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / dayMs)

/** Each night's condition for this seed, in order from the first night. */
export function assignment(p: ProtocolDates, seed: string): Condition[] {
  const nights = diffDays(p.start, p.end) + 1
  const blocks: number[] = []
  for (let i = 0; i < nights; i += p.blockDays) blocks.push(Math.min(p.blockDays, nights - i))
  const random = seededRandom(`lab:${p.slug}:${seed}`)
  const half = Math.floor(blocks.length / 2)
  const labels: Condition[] = [...Array<Condition>(half).fill("A"), ...Array<Condition>(half).fill("B")]
  if (blocks.length % 2) labels.push(random() < 0.5 ? "A" : "B")
  shuffle(labels, random)
  const out: Condition[] = []
  blocks.forEach((size, i) => {
    for (let k = 0; k < size; k++) out.push(labels[i])
  })
  return out
}

/** Tonight's night number and condition, or null outside the person's season. */
export function tonight(p: ProtocolDates, seed: string, joinedOn: string, day: string): { night: number; total: number; condition: Condition } | null {
  if (day < p.start || day > p.end || day < joinedOn) return null
  const night = diffDays(p.start, day)
  return { night: night + 1, total: diffDays(p.start, p.end) + 1, condition: assignment(p, seed)[night] }
}

/**
 * The evening line of each protocol's "change" night, in every language. Every
 * protocol in src/lib/lab.ts must have one (src/lib/lab-push.test.ts checks).
 * The "as usual" night has one shared line (in index.ts).
 */
export const LAB_TONIGHT_B: Record<"en" | "ru" | "es", Record<string, string>> = {
  en: {
    "phone-night": "Tonight your phone sleeps outside the bedroom.",
    "screens-off": "Tonight: no screens in the last hour before bed.",
    "no-late-caffeine": "Today: no caffeine after 2 pm.",
    "bed-by-23": "Tonight: in bed by 23:00.",
    "evening-walk": "Tonight: a 20-minute walk.",
    "three-lines": "Tonight: three lines about the day before bed.",
  },
  ru: {
    "phone-night": "Сегодня телефон ночует вне спальни.",
    "screens-off": "Сегодня последний час перед сном — без экранов.",
    "no-late-caffeine": "Сегодня без кофеина после 14:00.",
    "bed-by-23": "Сегодня в постели до 23:00.",
    "evening-walk": "Сегодня 20 минут прогулки вечером.",
    "three-lines": "Сегодня перед сном — три строки о дне.",
  },
  // a draft until a native speaker reads it (docs/i18n-es/glossary.md)
  es: {
    "phone-night": "Esta noche tu teléfono duerme fuera del dormitorio.",
    "screens-off": "Esta noche: sin pantallas en la última hora antes de dormir.",
    "no-late-caffeine": "Hoy: nada de cafeína después de las 14:00.",
    "bed-by-23": "Esta noche: en la cama antes de las 23:00.",
    "evening-walk": "Esta noche: camina 20 minutos.",
    "three-lines": "Esta noche: tres líneas sobre el día antes de dormir.",
  },
}
