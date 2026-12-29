#!/usr/bin/env node
/**
 * lint:design — keeps Daylab from sliding back into the template look.
 * See docs/design-system.md (the system) and docs/design/PRINCIPLES.md.
 *
 *   node scripts/lint-design.mjs        → exits 1 and lists every problem
 *
 * Checks (the rules are in docs/design-system.md)
 *  1. UI code (.tsx): no raw Tailwind palette colors (bg-emerald-500, text-sky-700 …)
 *     — use the tokens: primary, done, change, destructive, muted, heat-0…4, habit-* (dots only).
 *  2. UI code: no backdrop-blur (glassmorphism), no all-caps labels (`uppercase`), no looping or
 *     bouncy motion (animate-ping, hover:scale, transition-all).
 *  3. The coral rules: a habit's own colour is only the dot by its name (no color.soft / color.text
 *     fills — check-ins are coral); destructive is never a filled button (no solid bg-destructive).
 *  4. The companion is gone: no DayCharacter.
 *  4b. Text is never cut with "…" (Russian runs long): no `truncate`, except on Latin handles
 *     (@username) and email addresses, and on the print sheet.
 *  5. Dictionaries: no exclamation marks, no emoji, no stock AI-copy words.
 *  6. Colour tokens: every text/surface pair passes WCAG AA in both themes (scripts/check-contrast.mjs).
 */
import { spawnSync } from "node:child_process"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"

const ROOT = new URL("..", import.meta.url).pathname

/** Files allowed to use raw colors, each with the reason. */
const COLOR_ALLOW = {
  // print sheets: fixed ink on paper, independent of the theme
  "src/app/[locale]/(shell)/(site)/habit-tracker-printable/printable-tracker.tsx": "print sheet",
  "src/app/[locale]/(shell)/(site)/year-in-pixels/year-in-pixels.tsx": "print sheet",
}
/** Image routes (OG, share cards) style with inline CSS for the renderer, not the UI. */
const SKIP_DIRS = ["src/app/api", "node_modules"]

const PALETTE =
  /\b(?:bg|text|border|ring|from|to|via|fill|stroke|outline|decoration|shadow|marker:text|placeholder)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/g
const BLUR = /\bbackdrop-blur(?:-\w+)?\b/g
const MOTION = /\b(?:animate-ping|transition-all|hover:scale-[\w.[\]]+)\b/g
const HABIT_FILL = /\bcolor\.(?:soft|text)\b/g
const SOLID_DESTRUCTIVE = /\bbg-destructive(?![\w/-])/g
const COMPANION = /\bDayCharacter\b/g
const TRUNCATE = /(?<![\w-])truncate(?![\w-])/
const CAPS = /(?:className=|cn\(|["'`\s])uppercase\b/g

const BANNED_EN = /\b(?:unlock(?:ed|s)?|supercharge|seamless(?:ly)?|effortless(?:ly)?|elevate|empower|oops|dive in)\b/i
const BANNED_RU = /(?:прокача|бесшовн|упс\b|легко и просто|откройте для себя)/i
// Spanish (stage 2c fills es.ts): the same stock words, and the opening "¡" of an exclamation
const BANNED_ES = /(?:desbloque|sin esfuerzo|sin fisuras|potencia tu|al siguiente nivel|descubre el poder|¡)/i
// pictographic emoji (keeps typographic symbols like → · — ×)
const EMOJI = /\p{Extended_Pictographic}/u

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const rel = relative(ROOT, path)
    if (SKIP_DIRS.some((d) => rel === d || rel.startsWith(`${d}/`))) continue
    if (statSync(path).isDirectory()) walk(path, out)
    else if (name.endsWith(".tsx")) out.push(rel)
  }
  return out
}

const problems = []
const lineOf = (text, index) => text.slice(0, index).split("\n").length

for (const file of walk(join(ROOT, "src"))) {
  const text = readFileSync(join(ROOT, file), "utf8")
  if (!(file in COLOR_ALLOW)) {
    for (const m of text.matchAll(PALETTE)) problems.push(`${file}:${lineOf(text, m.index)}  raw color "${m[0]}" — use a token`)
  }
  for (const m of text.matchAll(BLUR)) problems.push(`${file}:${lineOf(text, m.index)}  "${m[0]}" — opaque surfaces, no glass`)
  for (const m of text.matchAll(CAPS)) problems.push(`${file}:${lineOf(text, m.index)}  "uppercase" — no all-caps labels`)
  for (const m of text.matchAll(MOTION)) problems.push(`${file}:${lineOf(text, m.index)}  "${m[0]}" — motion explains something; no loops, bounces or catch-all transitions`)
  for (const m of text.matchAll(HABIT_FILL)) problems.push(`${file}:${lineOf(text, m.index)}  "${m[0]}" — a habit's colour is only its dot; check-ins are coral (bg-done / text-done)`)
  for (const m of text.matchAll(SOLID_DESTRUCTIVE)) problems.push(`${file}:${lineOf(text, m.index)}  "bg-destructive" — destructive is never filled: a tint (bg-destructive/10) with an icon and words`)
  for (const m of text.matchAll(COMPANION)) problems.push(`${file}:${lineOf(text, m.index)}  "DayCharacter" — the companion is gone`)
  if (!(file in COLOR_ALLOW)) {
    text.split("\n").forEach((line, i) => {
      if (TRUNCATE.test(line) && !/@\{|\{email\}/.test(line)) problems.push(`${file}:${i + 1}  "truncate" — let the text wrap ([overflow-wrap:anywhere]); only handles and emails may be cut`)
    })
  }
}

// dictionaries: only the string literals
for (const [file, banned] of [
  ["src/i18n/dictionaries/en.ts", BANNED_EN],
  ["src/i18n/dictionaries/ru.ts", BANNED_RU],
  ["src/i18n/dictionaries/es.ts", BANNED_ES],
  ["supabase/functions/send-reminders/text-es.ts", BANNED_ES],
]) {
  const text = readFileSync(join(ROOT, file), "utf8")
  for (const m of text.matchAll(/(["`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
    const str = m[2]
    const at = `${file}:${lineOf(text, m.index)}`
    if (/!(?:\s|$)/.test(str)) problems.push(`${at}  "!" in "${str.slice(0, 50)}" — calm voice, no exclamation marks`)
    if (EMOJI.test(str)) problems.push(`${at}  emoji in "${str.slice(0, 50)}"`)
    const word = str.match(banned)
    if (word) problems.push(`${at}  "${word[0]}" — stock AI copy, say the concrete thing`)
  }
}

// colour tokens: WCAG AA in both themes
const contrast = spawnSync(process.execPath, [join(ROOT, "scripts/check-contrast.mjs")], { encoding: "utf8" })
if (contrast.status !== 0) problems.push(...contrast.stdout.split("\n").filter((l) => l.includes("FAIL")).map((l) => `src/app/globals.css  contrast ${l.trim()}`))

if (problems.length) {
  console.error(`lint:design — ${problems.length} problem(s):\n${problems.map((p) => `  ${p}`).join("\n")}`)
  process.exit(1)
}
console.log("lint:design — clean")
