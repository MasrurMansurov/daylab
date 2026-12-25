#!/usr/bin/env node
/**
 * WCAG contrast of the colour tokens in src/app/globals.css, for every theme block:
 * text pairs need 4.5:1, focus rings, form-field borders and state icons 3:1.
 * Translucent tokens (white at 10% …) are composited over the surface first.
 * Run: node scripts/check-contrast.mjs   (exit 1 when a pair fails)
 */
import { readFileSync } from "node:fs"

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8")

/** Custom properties declared directly in the block that starts with `selector {`. */
function block(selector) {
  const at = css.indexOf(`\n${selector} {`)
  if (at < 0) return {}
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("\n}", at))
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
}

/** oklch(L C H [/ A]) → linear sRGB + alpha. */
function parse(value, vars, depth = 0) {
  const ref = /^var\(--([\w-]+)\)$/.exec(value)
  if (ref) {
    if (depth > 8 || !(ref[1] in vars)) return null
    return parse(vars[ref[1]], vars, depth + 1)
  }
  const m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/.exec(value)
  if (!m) return null
  const L = Number(m[1]) / (m[2] ? 100 : 1)
  const C = Number(m[3])
  const h = (Number(m[4]) * Math.PI) / 180
  const alpha = m[5] === undefined ? 1 : Number(m[5]) / (m[6] ? 100 : 1)
  const a = C * Math.cos(h)
  const b = C * Math.sin(h)
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b
  const [l, mm, s] = [l_ ** 3, m_ ** 3, s_ ** 3]
  const rgb = [
    4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s,
  ].map((c) => Math.min(1, Math.max(0, c)))
  return { rgb, alpha }
}

const over = (top, bottom) => ({ rgb: top.rgb.map((c, i) => c * top.alpha + bottom.rgb[i] * (1 - top.alpha)), alpha: 1 })
const lum = ({ rgb }) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
function ratio(fg, bg) {
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x)
  return (a + 0.05) / (b + 0.05)
}

// [foreground token, surface token, minimum]
const PAIRS = [
  ["foreground", "background", 4.5],
  ["foreground", "card", 4.5],
  ["muted-foreground", "background", 4.5],
  ["muted-foreground", "card", 4.5],
  ["muted-foreground", "muted", 4.5],
  ["primary-foreground", "primary", 4.5],
  ["primary", "background", 3],
  ["primary", "card", 3],
  ["ring", "background", 3],
  ["ring", "card", 3],
  ["input", "card", 3],
  ["done", "card", 3],
  ["change", "card", 3],
  ["destructive", "card", 4.5],
  ["foreground", "done-soft", 4.5],
]

const root = block(":root")
const dark = block(".dark")
const THEMES = [["A light", root], ["A dark", { ...root, ...dark }]]
for (const v of ["b", "c"]) {
  const base = { ...root, ...block(`:root[data-brand="${v}"]`) }
  THEMES.push([`${v.toUpperCase()} light`, { ...base, ...block(`:root[data-brand="${v}"]:not(.dark)`) }])
  THEMES.push([`${v.toUpperCase()} dark`, { ...base, ...dark, ...block(`:root[data-brand="${v}"].dark`) }])
}

let failed = 0
for (const [name, vars] of THEMES) {
  const rows = []
  for (const [f, b, min] of PAIRS) {
    const bg = parse(vars[b], vars)
    const fg0 = parse(vars[f], vars)
    if (!bg || !fg0) {
      rows.push(`  ? ${f} on ${b}: not parsed`)
      continue
    }
    const r = ratio(over(fg0, bg), bg)
    const ok = r >= min
    if (!ok) failed++
    rows.push(`  ${ok ? "ok" : "FAIL"} ${r.toFixed(2).padStart(5)} ≥ ${min}  ${f} on ${b}`)
  }
  console.log(`${name}\n${rows.join("\n")}`)
}
if (failed) {
  console.error(`\n${failed} pair(s) below WCAG AA`)
  process.exit(1)
}
console.log("\ncontrast — all pairs pass WCAG AA")
