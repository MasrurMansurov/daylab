/** Link-preview colours (dark: previews sit in feeds of any theme; the app's dark palette). */
export const OG = {
  bg: "#0f0e0d",
  ink: "#f2f0ee",
  muted: "#a7a4a1",
  faint: "#7d7a77",
  line: "#2a2827",
  /** check-ins and experiment data */
  coral: "#f37d65",
  coralDim: "#93463a",
  coralFaint: "#4a2620",
  empty: "#24221f",
  future: "#1a1816",
  /** an "as usual" night */
  usual: "#5a5856",
} as const

/** A changed night, drawn like the mark: outline + the lower-right half filled (an SVG, so the diagonal is clean). */
const LITMUS = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M15.121 0.879A3 3 0 0 1 16 3v10a3 3 0 0 1-3 3H3a3 3 0 0 1-2.121-0.879Z" fill="${OG.coral}"/><rect x="0.75" y="0.75" width="14.5" height="14.5" rx="2.25" fill="none" stroke="${OG.coral}" stroke-width="1.5"/></svg>`
).toString("base64")}`

/** A strip of day or night cells for link previews (next/og). */
export function CellStrip({ cells, size = 26, gap = 7 }: { cells: ("done" | "empty" | "changed" | "usual")[]; size?: number; gap?: number }) {
  return (
    <div style={{ display: "flex", gap }}>
      {cells.map((c, i) =>
        c === "changed" ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/og renders <img>, not next/image
          <img key={i} src={LITMUS} width={size} height={size} alt="" />
        ) : (
          <div key={i} style={{ width: size, height: size, borderRadius: Math.round(size * 0.19), backgroundColor: c === "done" ? OG.coral : c === "usual" ? OG.usual : OG.empty }} />
        )
      )}
    </div>
  )
}
