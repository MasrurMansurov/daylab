import "server-only"

import { readFile } from "node:fs/promises"
import { join } from "node:path"

const dir = join(process.cwd(), "src/assets/fonts")

/** Golos Text (400 and 600, Latin + Cyrillic in one file each), for next/og images — the app's own face. */
export async function ogFonts() {
  const [regular, semibold] = await Promise.all([readFile(join(dir, "golos-text-400.ttf")), readFile(join(dir, "golos-text-600.ttf"))])
  return [
    { name: "Golos", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Golos", data: semibold, weight: 600 as const, style: "normal" as const },
    // headings get a family of their own, so the renderer never falls back to the regular file
    { name: "Golos Heading", data: semibold, weight: 600 as const, style: "normal" as const },
  ]
}

export const OG_HEADING = "'Golos Heading'"
export const OG_TEXT = "Golos"
