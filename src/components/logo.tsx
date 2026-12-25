import { Link } from "@/components/link"
import { BRAND_NAME } from "@/lib/brand"
import { cn } from "@/lib/utils"

/*
 * REDESIGN STEP 1 (temporary): three candidate marks, one per brand variant; CSS in
 * globals.css shows the current variant's (.brand-a / .brand-b / .brand-c). Once a
 * variant is chosen, the other two go and the chosen one becomes the only mark.
 *
 * A "Пара": two nights of an experiment side by side — one as usual (solid), one
 *   changed (hatched). The pair is how Daylab compares.
 * B "Лакмус": an indicator strip, half reacted — a test that shows a result.
 * C "Сигнал": a day (the square) with one live reading in it (the dot).
 */
function MarkA({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0 text-primary">
      <defs>
        <clipPath id="mark-a-cell">
          <rect x="35" y="19" width="23" height="26" rx="5.5" />
        </clipPath>
      </defs>
      <rect x="6" y="19" width="23" height="26" rx="5.5" fill="currentColor" />
      <g clipPath="url(#mark-a-cell)" stroke="currentColor" strokeWidth="3.4">
        <path d="M27 49 L53 15 M36 55 L62 21 M18 43 L44 9" />
      </g>
      <rect x="36.7" y="20.7" width="19.6" height="22.6" rx="3.8" fill="none" stroke="currentColor" strokeWidth="3.4" />
    </svg>
  )
}

function MarkB({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0 text-primary">
      <defs>
        <clipPath id="mark-b-square">
          <rect x="9" y="9" width="46" height="46" rx="11" />
        </clipPath>
      </defs>
      <path d="M55 9 L55 55 L9 55 Z" fill="currentColor" clipPath="url(#mark-b-square)" />
      <rect x="11" y="11" width="42" height="42" rx="9" fill="none" stroke="currentColor" strokeWidth="4" />
    </svg>
  )
}

function MarkC({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <rect x="8" y="8" width="48" height="48" rx="12" className="fill-foreground" />
      <circle cx="40" cy="40" r="7.5" className="fill-done" />
    </svg>
  )
}

/** The mark alone (favicon-like places). */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)}>
      <span className="brand-a">
        <MarkA size={size} />
      </span>
      <span className="brand-b">
        <MarkB size={size} />
      </span>
      <span className="brand-c">
        <MarkC size={size} />
      </span>
    </span>
  )
}

/** Mark + wordmark. */
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center rounded-md" aria-label={BRAND_NAME}>
      <span className="brand-a items-center gap-1.5">
        <MarkA size={28} />
        <span className="font-brand text-[19px] leading-none font-semibold tracking-[-0.03em]">Daylab</span>
      </span>
      <span className="brand-b items-center gap-2">
        <MarkB size={24} />
        <span className="font-brand text-[17px] leading-none font-medium tracking-[-0.02em]">daylab</span>
      </span>
      <span className="brand-c items-center gap-2">
        <MarkC size={24} />
        <span className="font-brand text-[19px] leading-none font-semibold tracking-[-0.02em]">Daylab</span>
      </span>
    </Link>
  )
}
