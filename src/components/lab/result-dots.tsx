import type { Pair } from "@/lib/lab"
import { cn } from "@/lib/utils"

/**
 * Every rated morning as a dot, on one 1–5 scale: "as usual" nights in grey, nights with
 * the change in coral (the kind of night, never "better" or "worse"); a bar marks each mean.
 * Plain HTML, not a scaled SVG, so the labels stay readable at any width.
 */
export function ResultDots({ data, labelA, labelB, axis, note }: { data: Pair[]; labelA: string; labelB: string; axis: string; note: string }) {
  const at = (v: number) => `${((v - 1) / 4) * 100}%`
  const rows = [
    { cond: "A" as const, label: labelA, dot: "bg-muted-foreground" },
    { cond: "B" as const, label: labelB, dot: "bg-change" },
  ]
  const scale = (children: React.ReactNode, className?: string) => (
    // the 1–5 track, inset so the dots at 1 and 5 stay inside
    <div className={cn("relative mx-4", className)}>{children}</div>
  )
  return (
    <figure className="grid gap-2">
      <div className="grid grid-cols-1 items-center gap-x-4 sm:grid-cols-[auto_minmax(0,1fr)]">
        {rows.map((row) => {
          const values = data.filter((d) => d.condition === row.cond).map((d) => d.value)
          const count = new Map<number, number>()
          for (const v of values) count.set(v, (count.get(v) ?? 0) + 1)
          const seen = new Map<number, number>()
          const mean = values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length)
          return (
            <div key={row.cond} className="contents">
              <span className="text-sm max-sm:pt-2">{row.label}</span>
              {scale(
                <>
                  {[1, 2, 3, 4, 5].map((v) => (
                    <span key={v} aria-hidden className="absolute inset-y-0 w-px bg-border" style={{ left: at(v) }} />
                  ))}
                  {values.map((v, i) => {
                    const k = seen.get(v) ?? 0
                    seen.set(v, k + 1)
                    // up to five side by side, centred on the value; more go to the next line
                    const inRow = Math.min(5, (count.get(v) ?? 1) - Math.floor(k / 5) * 5)
                    const dx = ((k % 5) - (inRow - 1) / 2) * 8
                    const lines = Math.ceil((count.get(v) ?? 1) / 5)
                    const dy = (Math.floor(k / 5) - (lines - 1) / 2) * 9
                    return (
                      <span
                        key={i}
                        aria-hidden
                        className={cn("absolute size-[7px] -translate-1/2 rounded-full opacity-80", row.dot)}
                        style={{ left: `calc(${at(v)} + ${dx}px)`, top: `calc(50% + ${dy}px)` }}
                      />
                    )
                  })}
                  {values.length > 0 && <span aria-hidden className="absolute inset-y-2 w-[2.5px] -translate-x-1/2 rounded-full bg-foreground" style={{ left: at(mean) }} />}
                </>,
                "h-14"
              )}
            </div>
          )
        })}
        <span className="max-sm:hidden" />
        {scale(
          [1, 2, 3, 4, 5].map((v) => (
            <span key={v} className="absolute -translate-x-1/2 text-xs text-muted-foreground tabular-nums" style={{ left: at(v) }}>
              {v}
            </span>
          )),
          "h-5"
        )}
      </div>
      <figcaption className="text-xs text-muted-foreground">
        {note} · {axis}
      </figcaption>
    </figure>
  )
}

