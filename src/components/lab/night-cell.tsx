import { cn } from "@/lib/utils"

/**
 * One night of an experiment, drawn in SVG so the diagonal is smooth at any size.
 * "As usual" (A) is a plain grey cell; the change (B) is drawn like the Daylab mark:
 * an outlined cell with its lower-right half filled along the diagonal, in coral.
 * Shape first, so it reads without colour; neither looks like the "right" one.
 * Faint until that night's morning is rated; tonight is an empty outline.
 */
export function NightCell({
  condition,
  faint,
  today,
  className,
}: {
  condition?: "A" | "B"
  faint?: boolean
  today?: boolean
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className={cn("inline-block shrink-0", today ? "text-foreground" : condition === "A" ? "text-muted-foreground/45" : "text-change", faint && "opacity-35", className)}
    >
      {today ? (
        <rect x="0.75" y="0.75" width="14.5" height="14.5" rx="2.25" fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      ) : condition === "A" ? (
        <rect width="16" height="16" rx="3" fill="currentColor" />
      ) : (
        <>
          {/* the lower-right half of the rounded cell (r 3), cut along x + y = 16 */}
          <path d="M15.121 0.879A3 3 0 0 1 16 3v10a3 3 0 0 1-3 3H3a3 3 0 0 1-2.121-0.879Z" fill="currentColor" />
          <rect x="0.75" y="0.75" width="14.5" height="14.5" rx="2.25" fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
  )
}
