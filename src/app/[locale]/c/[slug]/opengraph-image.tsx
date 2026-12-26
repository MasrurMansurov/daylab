import { BRAND_NAME } from "@/lib/brand"
import { ImageResponse } from "next/og"
import { connection } from "next/server"

import { getDictionary, isLocale } from "@/i18n"
import { CellStrip } from "@/lib/og/cells"
import { OG_HEADING, OG_TEXT, ogFonts } from "@/lib/og/fonts"
import { LOGO } from "@/lib/og/logo"

export const alt = `January: never miss twice — an open habit challenge in ${BRAND_NAME}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// a month of check-ins with single misses here and there — never two in a row: the rule, drawn
const MONTH = "1111011111110111111011111111011".split("").map((c) => (c === "1" ? ("done" as const) : ("empty" as const)))

/** The link preview of the open challenge (LinkedIn, Telegram, X…). */
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  await connection() // rendered on request (the fonts are read from disk), cached by the CDN
  const t = getDictionary(isLocale(locale) ? locale : "en")
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0f0e0d",
          color: "#f2f0ee",
          fontFamily: OG_TEXT,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, color: "#a7a4a1" }}>
          <img src={LOGO} width={168} height={48} alt="" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <div style={{ fontFamily: OG_HEADING, fontSize: 64, lineHeight: 1.1, letterSpacing: -1 }}>{t.openChallenge.title}</div>
          <CellStrip cells={MONTH} />
          <div style={{ fontSize: 32, color: "#a7a4a1" }}>{t.openChallenge.dates}</div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() }
  )
}
