import { BRAND_SLUG } from "@/lib/brand"
import { ImageResponse } from "next/og"
import type { NextRequest } from "next/server"

import { getDictionary, intlLocale, isLocale, type Locale } from "@/i18n"
import { getShareData } from "@/lib/data"
import { addDays, weekdayMon0, type ISODate } from "@/lib/dates"
import { LOGO } from "@/lib/og/logo"
import { OG_HEADING, OG_TEXT, ogFonts } from "@/lib/og/fonts"
import { dayLevel, emojiGrid, SHARE_PERIODS, summarize, type SharePeriod, type ShareSummary } from "@/lib/share"

const SIZE = 1080
const COLORS: Record<string, string> = {
  emerald: "#f37d65",
  sky: "#7bb3d4",
  violet: "#c09bcc",
  rose: "#e88e8b",
  amber: "#d69f58",
  slate: "#aeaba8",
}
const EMPTY = "#24221f"
const FUTURE = "#1a1816"
const LEVEL = [EMPTY, "#4a2620", "#f37d65"]

function headings(period: SharePeriod, s: ShareSummary, locale: Locale) {
  const t = getDictionary(locale).share
  const date = (d: ISODate, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intlLocale[locale], { ...o, timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`))
  if (period === "week") {
    return { title: t.heading.week, subtitle: `${date(s.start, { day: "numeric", month: "short" })} – ${date(s.end, { day: "numeric", month: "short" })}` }
  }
  if (period === "month") {
    return { title: t.heading.month(date(s.start, { month: "long" })), subtitle: date(s.start, { year: "numeric" }) }
  }
  return { title: t.heading.year(s.start.slice(0, 4)), subtitle: "" }
}

/**
 * Shareable progress card (PNG) or its Wordle-style text, for the signed-in user.
 *   GET /api/share-card?period=week|month|year&locale=en|ru[&format=text]
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const period = (SHARE_PERIODS as string[]).includes(q.get("period") ?? "") ? (q.get("period") as SharePeriod) : "week"
  const locale: Locale = isLocale(q.get("locale")) ? (q.get("locale") as Locale) : "en"
  const t = getDictionary(locale)

  const data = await getShareData(period)
  if (!data) return Response.json({ error: "unauthorized" }, { status: 401 })
  const { today, name, habits } = data
  const s = summarize(habits, period, today)
  const { title, subtitle } = headings(period, s, locale)
  const streakText = `${s.streak.current} ${t.share.streak(s.streak.unit)}`
  const noStore = { "Cache-Control": "private, no-store" }

  if (q.get("format") === "text") {
    const text = t.share.text(`${title}${subtitle ? ` · ${subtitle}` : ""}`, emojiGrid(s, period, today), s.checkins, streakText)
    return new Response(`${text}\n${request.nextUrl.origin}`, { headers: { "Content-Type": "text/plain; charset=utf-8", ...noStore } })
  }

  const stat = (value: string | number, label: string) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "28px 32px", borderRadius: 28, background: "#1a1816" }}>
      <div style={{ fontFamily: OG_HEADING, fontSize: 64, fontWeight: 600, lineHeight: 1 }}>{String(value)}</div>
      <div style={{ marginTop: 12, fontSize: 26, color: "#a7a4a1" }}>{label}</div>
    </div>
  )

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: 72,
          background: "#0f0e0d",
          color: "#f2f0ee",
          fontFamily: OG_TEXT,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} width={210} height={60} alt="" />
            <div style={{ fontFamily: OG_HEADING, fontSize: 38, fontWeight: 600 }}>{BRAND_SLUG}</div>
          </div>
          <div style={{ fontSize: 30, color: "#a7a4a1" }}>{name}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <div style={{ fontFamily: OG_HEADING, fontSize: 72, fontWeight: 600, lineHeight: 1.05 }}>{title}</div>
          {subtitle && <div style={{ marginTop: 14, fontSize: 32, color: "#a7a4a1" }}>{subtitle}</div>}
        </div>

        <div style={{ display: "flex", gap: 20, marginTop: 44 }}>
          {stat(s.checkins, t.share.checkins)}
          {stat(`${s.activeDays}/${s.daysSoFar}`, t.share.activeDaysShort)}
          {stat(s.streak.current, t.share.streak(s.streak.unit))}
        </div>

        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", marginTop: 36 }}>
          {s.checkins === 0 ? (
            <div style={{ fontSize: 34, color: "#7d7a77" }}>{t.share.empty}</div>
          ) : period === "week" ? (
            <WeekGrid habits={habits} s={s} today={today} locale={locale} />
          ) : period === "month" ? (
            <MonthGrid s={s} today={today} />
          ) : (
            <YearGrid s={s} today={today} />
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#7d7a77" }}>
          <div style={{ display: "flex" }}>
            {period === "year" && s.topHabit ? t.share.topHabit(s.topHabit.name, s.topHabit.checkins) : t.share.longestRun(s.longestRun)}
          </div>
          <div style={{ display: "flex" }}>{request.nextUrl.host}</div>
        </div>
      </div>
    ),
    { width: SIZE, height: SIZE, fonts: await ogFonts(), headers: noStore }
  )
}

/** One row per habit (up to 5), Mon–Sun squares in the habit's colour. */
function WeekGrid({
  habits,
  s,
  today,
  locale,
}: {
  habits: { id: string; name: string; color: string; done: ReadonlySet<ISODate> }[]
  s: ShareSummary
  today: ISODate
  locale: Locale
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(s.start, i))
  const weekday = (d: ISODate) =>
    new Intl.DateTimeFormat(intlLocale[locale], { weekday: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`)).slice(0, 2)
  const rows = habits.slice(0, 5)
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", gap: 12, marginLeft: 280 }}>
        {days.map((d) => (
          <div key={d} style={{ width: 72, display: "flex", justifyContent: "center", fontSize: 22, color: "#7d7a77",  }}>
            {weekday(d)}
          </div>
        ))}
      </div>
      {rows.map((h) => (
        <div key={h.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 268, display: "flex", alignItems: "center", gap: 12, fontSize: 26, lineHeight: 1.2, color: "#d4d2cf" }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, flexShrink: 0, background: COLORS[h.color] ?? COLORS.emerald }} />
            {/* wraps onto a second line rather than being cut */}
            <div style={{ display: "flex" }}>{h.name}</div>
          </div>
          {days.map((d) => (
            <div
              key={d}
              style={{
                width: 72,
                height: 48,
                borderRadius: 12,
                // check-ins are coral on every screen; the habit's own colour is the dot by its name
                background: h.done.has(d) ? "#f37d65" : d > today ? FUTURE : EMPTY,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

/** Calendar month: weeks as rows, each day coloured by how many habits were done. */
function MonthGrid({ s, today }: { s: ShareSummary; today: ISODate }) {
  const first = addDays(s.start, -weekdayMon0(s.start))
  const weeks: ISODate[][] = []
  for (let w = first; w <= s.end; w = addDays(w, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(w, i)))
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {weeks.map((week) => (
        <div key={week[0]} style={{ display: "flex", gap: 12 }}>
          {week.map((d) => {
            const outside = d < s.start || d > s.end
            return (
              <div
                key={d}
                style={{
                  width: 76,
                  height: 46,
                  borderRadius: 12,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 20,
                  color: "#a7a4a1",
                  background: outside ? "transparent" : d > today ? FUTURE : LEVEL[dayLevel(s.perDay.get(d) ?? 0, s.habits)],
                }}
              >
                {outside ? "" : String(Number(d.slice(8)))}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** GitHub-style year heatmap: 53 weeks × 7 days. */
function YearGrid({ s, today }: { s: ShareSummary; today: ISODate }) {
  const first = addDays(s.start, -weekdayMon0(s.start))
  const columns: ISODate[][] = []
  for (let w = first; w <= s.end; w = addDays(w, 7)) columns.push(Array.from({ length: 7 }, (_, i) => addDays(w, i)))
  return (
    <div style={{ display: "flex", gap: 3 }}>
      {columns.map((col) => (
        <div key={col[0]} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {col.map((d) => (
            <div
              key={d}
              style={{
                width: 14,
                height: 14,
                borderRadius: 3,
                background: d < s.start || d > s.end ? "transparent" : d > today ? FUTURE : LEVEL[dayLevel(s.perDay.get(d) ?? 0, s.habits)],
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
