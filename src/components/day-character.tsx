import { cn } from "@/lib/utils"

/**
 * Daylab's small companion: the open cell of the symbol, with eyes. It keeps
 * you company in a few quiet places (an empty Today, a finished day, the Lab,
 * a lost page) and nothing else:
 *  - it never reacts to a miss — there is no sad, hungry or disappointed pose;
 *  - a Lab result gets the same pose whatever the outcome ("no clear
 *    difference" is an answer too);
 *  - it never speaks, never appears on errors, and can be switched off in
 *    Settings (`daylab:character` = "off" → html[data-character="off"], see
 *    globals.css and the inline script in the root layout).
 *
 * Drawn by hand on a 48 grid: a few shapes, no thin strokes, one color
 * (currentColor) plus the paper for the eyes on a filled cell.
 */
export type CharacterPose = "open" | "done" | "lab"

export function DayCharacter({ pose = "open", size = 40, className }: { pose?: CharacterPose; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden
      data-day-character=""
      className={cn("day-character shrink-0", pose === "done" ? "text-done" : "text-foreground", className)}
    >
      {pose === "done" ? (
        <>
          {/* filled: the day is marked. Eyes closed in two soft arcs — content, not cheering */}
          <rect x="6" y="6" width="36" height="36" rx="10" fill="currentColor" />
          <path d="M16.5 23.5q2.5-3 5 0M26.5 23.5q2.5-3 5 0" fill="none" stroke="var(--background)" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* open: the cell waiting for today */}
          <rect x="8" y="8" width="32" height="32" rx="8.5" fill="none" stroke="currentColor" strokeWidth="4" />
          <circle cx="19.5" cy="22" r="2.6" fill="currentColor" />
          <circle cx="28.5" cy="22" r="2.6" fill="currentColor" />
          {pose === "lab" && (
            // the Lab: it holds the sealed result — a small clay envelope, same for every outcome
            <g className="text-change">
              <rect x="27" y="29" width="17" height="12.5" rx="2.5" fill="var(--background)" stroke="currentColor" strokeWidth="2.6" />
              <path d="M28.5 31l7 5 7-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
        </>
      )}
    </svg>
  )
}
