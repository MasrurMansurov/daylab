import { NightCell } from "@/components/lab/night-cell"
import { ResultDots } from "@/components/lab/result-dots"
import { intlLocale, type Dictionary, type Locale } from "@/i18n"
import { analyze, assignment, ROLLING_PROTOCOLS, seasonFor, type Pair } from "@/lib/lab"
import { labCopy } from "@/lib/lab-copy"

/**
 * The example is the evening walk and morning mood — never the January experiment (phone
 * and energy): a result shown before it starts could sway how its people rate their mornings.
 * A fixed season and seed; the example mornings (1–5) give a modest, honest difference.
 */
const EXAMPLE = seasonFor(ROLLING_PROTOCOLS.find((p) => p.slug === "evening-walk")!, "2026-03-02")
const USUAL = [3, 3, 4, 3, 2, 3, 4, 3, 3, 4, 3, 3, 3, 4]
const CHANGED = [4, 3, 4, 4, 3, 4, 4, 3, 4, 4, 3, 4, 4, 4]
const SEED = "daylab-example"
const TONIGHT = 20 // nights done so far in the "during" picture

/**
 * The landing's product view: one experiment told in two moments. During it, the real
 * night grid (the same coin as the app: lib/lab.ts assignment, a fixed seed) with the
 * result sealed; after the last night, the result as the app shows it — a difference with
 * a range, every morning a dot. The numbers come from the real analysis of example data.
 */
export function HeroLab({ t, locale }: { t: Dictionary; locale: Locale }) {
  const h = t.home
  const c = labCopy(t, ROLLING_PROTOCOLS.find((p) => p.slug === EXAMPLE.slug)!)
  const nights = assignment(EXAMPLE, SEED)
  let a = 0
  let b = 0
  const data: Pair[] = nights.map((condition, i) => ({
    night: i + 1,
    block: Math.floor(i / EXAMPLE.blockDays),
    condition,
    value: condition === "A" ? USUAL[a++ % USUAL.length] : CHANGED[b++ % CHANGED.length],
  }))
  const r = analyze(EXAMPLE, SEED, data, { rounds: 400 })
  const signed = new Intl.NumberFormat(intlLocale[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" })
  const f = (v: number) => signed.format(v).replace("-", "−")
  const cols = Math.ceil(nights.length / 2)

  return (
    <figure className="grid gap-5 rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] md:p-6">
      <figcaption className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium">{c.short}</span>
        <span className="whitespace-nowrap text-muted-foreground">{h.example}</span>
      </figcaption>

      <div className="grid gap-2.5">
        <p className="flex items-baseline justify-between gap-4 text-sm">
          <span className="text-muted-foreground">{h.duringLabel}</span>
          <span className="whitespace-nowrap text-muted-foreground tabular-nums">{t.lab.night(TONIGHT + 1, nights.length)}</span>
        </p>
        <div aria-hidden className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {nights.map((condition, i) =>
            i < TONIGHT ? (
              <NightCell key={i} condition={condition} className="aspect-square w-full" />
            ) : i === TONIGHT ? (
              <NightCell key={i} today className="aspect-square w-full" />
            ) : (
              <span key={i} className="aspect-square w-full rounded-[3px] bg-muted" />
            )
          )}
        </div>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <NightCell condition="A" className="size-3" /> {t.lab.legendA}
          </span>
          <span className="flex items-center gap-1.5">
            <NightCell condition="B" className="size-3" /> {c.legendB}
          </span>
        </p>
        <p className="text-sm text-muted-foreground">{h.duringNote}</p>
      </div>

      {r.level !== "notEnough" && (
        <div className="grid gap-3 border-t pt-5">
          <p className="text-sm text-muted-foreground">{h.afterLabel}</p>
          <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="text-[34px] leading-none font-semibold tracking-tight">{f(r.diff)}</span>
            <span className="text-muted-foreground">{h.afterResult}</span>
          </p>
          <p className="text-sm text-muted-foreground tabular-nums">{h.afterRange(f(r.interval[0]), f(r.interval[1]))}</p>
          <ResultDots data={data} labelA={upper(t.lab.legendA)} labelB={upper(c.legendB)} axis={t.experiments.axisLabel} note={t.experiments.exampleNote} />
          <p className="text-sm text-pretty">{h.oftenSame}</p>
        </div>
      )}
    </figure>
  )
}

const upper = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)
