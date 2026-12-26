// Draws Daylab's mark, wordmark and app icons from one geometry and writes every file
// that browsers, phones, emails and link previews ask for. Run after changing the mark:
//
//   node scripts/brand-assets.mjs
//
// The mark, "Лакмус": an indicator strip that has half reacted — a rounded square
// outlined, its lower-right half filled along the diagonal. One colour, no thin lines,
// so it holds at 16 px. src/components/logo.tsx draws the same shapes in JSX; the
// wordmark is "daylab" in IBM Plex Mono Medium as outlines (no font file anywhere).
import { writeFileSync } from "node:fs"
import sharp from "sharp"

export const CORAL = "#cc3529"
export const PAPER = "#fbfaf9"
export const INK = "#1a1816"

const FILL = "M51.78 12.22A11 11 0 0 1 55 20v24a11 11 0 0 1-11 11H20a11 11 0 0 1-7.78-3.22Z"
const WORD = "M412 -88H406Q383 -41 345 -14Q307 12 250 12Q159 12 105 -56Q51 -124 51 -258Q51 -392 105 -460Q159 -528 250 -528Q307 -528 345 -501Q383 -475 406 -428H412V-740H521V0H412ZM295 -77Q319 -77 340 -83Q361 -89 377 -101Q393 -113 402 -130Q412 -148 412 -172V-344Q412 -368 402 -385Q393 -403 377 -415Q361 -427 340 -433Q319 -439 295 -439Q233 -439 199 -401Q166 -363 166 -300V-216Q166 -153 199 -115Q233 -77 295 -77Z M1092 0Q1045 0 1021 -24Q998 -48 993 -87H988Q973 -40 933 -14Q894 12 833 12Q754 12 707 -29Q660 -71 660 -144Q660 -219 715 -258Q771 -298 886 -298H985V-338Q985 -443 874 -443Q824 -443 793 -423Q762 -404 741 -372L676 -425Q698 -467 750 -497Q802 -528 884 -528Q982 -528 1038 -481Q1094 -434 1094 -345V-86H1159V0ZM864 -68Q917 -68 951 -92Q985 -116 985 -154V-229H888Q770 -229 770 -158V-138Q770 -103 795 -85Q820 -68 864 -68Z M1651 -516H1761L1511 100Q1491 150 1458 175Q1426 200 1365 200H1278V112H1400L1447 -7L1239 -516H1353L1435 -300L1499 -123H1505L1569 -300Z M1875 -88H2046V-652H1875V-740H2155V-88H2326V0H1875Z M2892 0Q2845 0 2821 -24Q2798 -48 2793 -87H2788Q2773 -40 2733 -14Q2694 12 2633 12Q2554 12 2507 -29Q2460 -71 2460 -144Q2460 -219 2515 -258Q2571 -298 2686 -298H2785V-338Q2785 -443 2674 -443Q2624 -443 2593 -423Q2562 -404 2541 -372L2476 -425Q2498 -467 2550 -497Q2602 -528 2684 -528Q2782 -528 2838 -481Q2894 -434 2894 -345V-86H2959V0ZM2664 -68Q2717 -68 2751 -92Q2785 -116 2785 -154V-229H2688Q2570 -229 2570 -158V-138Q2570 -103 2595 -85Q2620 -68 2664 -68Z M3079 -740H3188V-428H3194Q3217 -475 3255 -501Q3293 -528 3350 -528Q3441 -528 3495 -460Q3549 -392 3549 -258Q3549 -124 3495 -56Q3441 12 3350 12Q3293 12 3255 -14Q3217 -41 3194 -88H3188V0H3079ZM3305 -77Q3367 -77 3400 -115Q3434 -153 3434 -216V-300Q3434 -363 3400 -401Q3367 -439 3305 -439Q3281 -439 3260 -433Q3239 -427 3223 -415Q3207 -403 3197 -385Q3188 -368 3188 -344V-172Q3188 -148 3197 -130Q3207 -113 3223 -101Q3239 -89 3260 -83Q3281 -77 3305 -77Z"

/** The mark in a 64×64 box. `s` = outline stroke (thicker for tiny sizes). */
export function mark(color, s = 4) {
  const inset = 9 + s / 2
  return `<path d="${FILL}" fill="${color}"/><rect x="${inset}" y="${inset}" width="${64 - 2 * inset}" height="${64 - 2 * inset}" rx="${11 - s / 2}" fill="none" stroke="${color}" stroke-width="${s}"/>`
}

const svg = (body, box = "0 0 64 64") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>\n`
/** The mark scaled about the centre. */
const scaled = (k, color, s) => `<g transform="translate(${32 - 32 * k} ${32 - 32 * k}) scale(${k})">${mark(color, s)}</g>`

// the plain mark (coral on transparent) — README, docs, emails
writeFileSync("public/brand/mark.svg", svg(mark(CORAL)))
// the wordmark alone and the lockup (mark + wordmark), ink on transparent — emails, link previews
const wordmark = (color) => `<path fill="${color}" d="${WORD}"/>`
writeFileSync("public/brand/wordmark.svg", svg(wordmark(INK), "51 -740 3498 940"))
// lockup: mark 64 high, a gap, the wordmark scaled so its x-height sits on the mark's middle
const lockup = (markColor, wordColor) =>
  `${mark(markColor)}<g transform="translate(84 48) scale(0.0385)">` + `<g transform="translate(-51 0)">${wordmark(wordColor)}</g></g>`
writeFileSync("public/brand/lockup.svg", svg(lockup(CORAL, INK), "0 0 224 64"))
writeFileSync("public/brand/lockup-dark.svg", svg(lockup("#f37d65", "#f2f0ee"), "0 0 224 64"))
// a coral tile with the paper mark — browser tab, "any" install icons. Thicker outline at 16 px
const tile = svg(`<rect width="64" height="64" rx="14" fill="${CORAL}"/>${scaled(0.74, PAPER, 5)}`)
// full bleed — iOS home screen and Android's maskable icon (the mark stays inside the central 80% circle)
const bleed = svg(`<rect width="64" height="64" fill="${CORAL}"/>${scaled(0.58, PAPER, 4.5)}`)
writeFileSync("public/brand/mark-full-bleed.svg", bleed)
writeFileSync("src/app/icon.svg", tile)

const png = (src, size) => sharp(Buffer.from(src), { density: 72 * (size / 64) * 4 }).resize(size, size).png().toBuffer()

// the same file names as before: the service worker caches /icons/ (it's frozen until 2 Feb);
// installed apps pick up the new icon when that cache refreshes
writeFileSync("public/icons/icon-192.png", await png(tile, 192))
writeFileSync("public/icons/icon-512.png", await png(tile, 512))
writeFileSync("public/icons/maskable-512.png", await png(bleed, 512))
// apple-icon: opaque, full square (iOS rounds the corners itself)
const apple = svg(`<rect width="64" height="64" fill="${CORAL}"/>${scaled(0.68, PAPER, 4.5)}`)
writeFileSync("src/app/apple-icon.png", await sharp(await png(apple, 180)).flatten({ background: CORAL }).png().toBuffer())
// emails: a 2× PNG of the lockup (mail apps don't all show SVG)
writeFileSync("public/brand/lockup-email.png", await sharp(Buffer.from(svg(lockup(CORAL, INK), "0 0 224 64")), { density: 72 * 4 }).resize(448, 128).png().toBuffer())

// favicon.ico: PNG entries (16, 32, 48) in an ICO container
const sizes = [16, 32, 48]
const images = await Promise.all(sizes.map((n) => png(tile, n)))
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
sizes.forEach((n, i) => {
  const e = 6 + 16 * i
  header.writeUInt8(n, e)
  header.writeUInt8(n, e + 1)
  header.writeUInt16LE(1, e + 4) // planes
  header.writeUInt16LE(32, e + 6) // bits per pixel
  header.writeUInt32LE(images[i].length, e + 8)
  header.writeUInt32LE(offset, e + 12)
  offset += images[i].length
})
writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...images]))

console.log("brand assets written")
