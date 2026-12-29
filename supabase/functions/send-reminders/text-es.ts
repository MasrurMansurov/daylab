// The push texts in Spanish (stage 2b, docs/i18n-es/plan.md). In their own file because it's pure:
// the app's test runner loads it (src/lib/push-es.test.ts checks that it has every key of the
// English texts in index.ts, with the same arguments). Keys that the redesign rewrites
// (docs/release/push-texts.md: title, riskTitle, risk, checkIn, comeback…, labTitle, labRate…,
// labLast…) are translated from the new texts there; the others from today's English in index.ts.
// Rules: docs/i18n-es/glossary.md (tú, no gendered words about the person, «…», 14:00, no ¡).
// A draft until a native speaker reads it (glossary.md → "Проверить с носителем").
// No imports, so the app's type check can follow the test into it: `testTitle` (the product name)
// is added in index.ts.

const left = (n: number) => (n === 1 ? "queda 1 hábito" : `quedan ${n} hábitos`)

export const PUSH_ES = {
  title: "Hábitos de hoy",
  one: (name: string) => `«${name}» todavía te espera hoy.`,
  many: (n: number, names: string) => `Hoy ${left(n)}: ${names}`,
  testBody: "Los recordatorios están activados. Hasta la noche.",
  riskTitle: (n: number) => `Tu racha de ${n} días te espera`,
  risk: (name: string, n: number) => `«${name}»: ${n} días seguidos. Márcalo hoy y la cuenta sigue.`,
  checkIn: (name: string) => `Marcar: ${name}`,
  done: "Marcado:",
  cue: (cue: string, name: string) => `${cue} → es hora de «${name}».`,
  pactTurnTitle: "Hay una marca nueva en tu pacto",
  pactTurn: (name: string, habit: string) => `${name} ya marcó «${habit}». Te toca a ti para mantener la racha compartida.`,
  pactBothTitle: "Pacto cumplido hoy",
  pactBoth: (name: string) => `${name} también marcó: la racha compartida crece.`,
  highFiveTitle: (name: string) => `${name} chocó los cinco contigo`,
  highFive: "Por tus días marcados.",
  nudgeTitle: (name: string) => `${name} te anima`,
  nudge: "Hoy aún no hay nada marcado. Un paso pequeño cuenta.",
  comebackTitle: "Ayer sin marcar",
  comeback: (name: string) => `Marca «${name}» hoy: así vuelves y la racha empieza de nuevo.`,
  freshTitle: { year: "Hoy empieza un año nuevo", month: "Hoy empieza un mes nuevo" },
  fresh: (name: string) => `Buen día para retomar «${name}». Hoy basta con la versión mini.`,
  labTitle: (n: number, total: number) => `Noche ${n} de ${total} · experimento`,
  labB: "Esta noche tu teléfono duerme fuera del dormitorio.",
  labA: "Esta noche es normal: todo como siempre.",
  labRate: "Por la mañana, puntúa tu energía: es el resultado de anoche.",
  labRateMood: "Por la mañana, puntúa tu ánimo: es el resultado de anoche.",
  labAlso: (n: number) => `Hoy ${left(n)}.`,
  labLastTitle: "La última mañana del experimento",
  labLast: "Puntúa tu energía: es la última noche del experimento. Tras esta puntuación se abre tu resultado.",
  labLastMood: "Puntúa tu ánimo: es la última noche del experimento. Tras esta puntuación se abre tu resultado.",
}
