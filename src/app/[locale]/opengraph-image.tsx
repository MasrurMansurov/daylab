import { BRAND_NAME } from "@/lib/brand"
import { ImageResponse } from "next/og"

import { getDictionary, isLocale, locales } from "@/i18n"
import { OG_HEADING, OG_TEXT, ogFonts } from "@/lib/og/fonts"
import { CellStrip } from "@/lib/og/cells"
import { LOGO } from "@/lib/og/logo"

export const alt = `${BRAND_NAME} — a free habit tracker that tests whether a habit works for you`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

/**
 * The default link preview (Telegram, X, Reddit, Habr…) for every page that
 * has no image of its own: the landing page, leaderboard, demo, legal pages.
 * Profiles and invites keep their personal previews.
 */
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  const t = getDictionary(isLocale(raw) ? raw : "en")
  // a fortnight of an experiment: as-usual and changed nights, in pairs
  const nights = ["usual", "changed", "changed", "usual", "usual", "changed", "changed", "usual", "changed", "usual", "usual", "changed", "empty", "empty"] as const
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
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, color: "#a7a4a1" }}>
          <img src={LOGO} width={182} height={52} alt="" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 66, fontFamily: OG_HEADING, fontWeight: 600, letterSpacing: -2, lineHeight: 1.08 }}>
            {t.home.title}
          </div>
          <CellStrip cells={[...nights]} size={40} gap={8} />
        </div>
        <div style={{ fontSize: 30, color: "#a7a4a1" }}>{t.landing.badge}</div>
      </div>
    ),
    { ...size, fonts: await ogFonts() }
  )
}
