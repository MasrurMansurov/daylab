import { BRAND_NAME } from "@/lib/brand"
import { ImageResponse } from "next/og"
import { connection } from "next/server"

import { getDictionary, isLocale } from "@/i18n"
import { anyProtocol, PHONE_NIGHT } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"
import { CellStrip } from "@/lib/og/cells"
import { OG_HEADING, OG_TEXT, ogFonts } from "@/lib/og/fonts"
import { LOGO } from "@/lib/og/logo"

export const alt = `A ${BRAND_NAME} experiment: a question about yourself, tested on randomly chosen nights`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// 31 nights in pairs, "as usual" (plain) and "phone outside" (hatched): an illustration, not anyone's layout
const NIGHTS = "AABBAABBBBAAAABBAABBBBAABBAABBA".split("").map((c) => (c === "A" ? ("usual" as const) : ("changed" as const)))

/** The link preview of a Lab experiment. */
export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params
  await connection() // rendered on request (the fonts are read from disk), cached by the CDN
  const t = getDictionary(isLocale(locale) ? locale : "en")
  const c = labCopy(t, anyProtocol(slug) ?? PHONE_NIGHT)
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
          <div style={{ fontFamily: OG_HEADING, fontSize: 58, lineHeight: 1.12, letterSpacing: -1 }}>{c.title}</div>
          <CellStrip cells={NIGHTS} />
          <div style={{ fontSize: 32, color: "#a7a4a1" }}>{c.dates}</div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() }
  )
}
