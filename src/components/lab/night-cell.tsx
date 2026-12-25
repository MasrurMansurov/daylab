import { cn } from "@/lib/utils"

/**
 * One night of an experiment. "As usual" (A) is a plain grey cell; the change (B) is
 * drawn like the Daylab mark: an outlined cell with its lower-right half filled along
 * the diagonal, in coral. Shape first, so it reads without colour; neither looks like
 * the "right" one. Faint until that night's morning is rated.
 *
 * `look="hatch"` draws B with the earlier diagonal hatching (only for comparing the two
 * in the redesign review).
 */
export function NightCell({
  condition,
  faint,
  today,
  look = "litmus",
  className,
}: {
  condition?: "A" | "B"
  faint?: boolean
  /** tonight: an empty outlined cell, nothing drawn yet */
  today?: boolean
  look?: "litmus" | "hatch"
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0 rounded-[3px]",
        today
          ? "shadow-[inset_0_0_0_1.5px_var(--color-foreground)]"
          : condition === "A"
            ? "bg-muted-foreground/45"
            : look === "hatch"
              ? "cell-hatch bg-change/10 text-change shadow-[inset_0_0_0_1px_var(--color-change)]"
              : "cell-litmus text-change shadow-[inset_0_0_0_1.5px_var(--color-change)]",
        faint && "opacity-35",
        className
      )}
    />
  )
}
