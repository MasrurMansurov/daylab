import { ROLLING_PROTOCOLS, type RollingProtocol } from "./lab"

/**
 * Word stems (RU, EN and ES) that tie a habit's name to an experiment testing the same thing.
 * Matched at the start of a word, so "сон" doesn't catch "персона". Kept short on purpose:
 * no experiment is better than a far-fetched one.
 */
const STEMS: Record<RollingProtocol["slug"], readonly string[]> = {
  "evening-walk": ["прогул", "гулять", "walk", "caminar", "camina", "paseo", "pasear"],
  "three-lines": ["дневник", "три строки", "journal", "diary", "un diario", "el diario", "tres líneas"],
  // the phone as a screen, not as a call ("Call mom on the phone" is not this experiment)
  "screens-off": ["экран", "без телефона", "телефон вне", "смартфон", "соцсет", "screen", "no phone", "phone out", "phone-free", "social media", "pantalla", "sin teléfono", "sin móvil", "sin celular", "redes sociales"],
  // caffeine late in the day, not coffee as such ("Coffee with a friend")
  "no-late-caffeine": ["кофеин", "без кофе", "кофе до", "кофе после", "caffeine", "no coffee", "coffee before", "coffee after", "cafeína", "sin café", "café antes", "café después"],
  // going to bed, not "Make the bed"
  "bed-by-23": ["лечь спать", "ложиться", "спать до", "отбой", "сон", "go to bed", "in bed by", "bedtime", "sleep", "lights out", "acostar", "a la cama", "ir a dormir", "irme a dormir", "hora de dormir", "dormir temprano"],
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
