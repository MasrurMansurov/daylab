import { Link } from "@/components/link"
import { BRAND_NAME } from "@/lib/brand"
import { cn } from "@/lib/utils"

/**
 * The Daylab mark, "Лакмус": an indicator strip that has half reacted — a test that
 * shows a result. A rounded square outlined, its lower-right half filled along the
 * diagonal. One colour (currentColor, coral by default). The same diagonal draws a
 * "changed" night in an experiment (components/lab/night-cell.tsx).
 */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={cn("shrink-0 text-primary", className)}>
      {/* the lower-right half of the outer rounded square (x, y 9–55, r 11), cut along x + y = 64 */}
      <path d="M51.78 12.22A11 11 0 0 1 55 20v24a11 11 0 0 1-11 11H20a11 11 0 0 1-7.78-3.22Z" fill="currentColor" />
      <rect x="11" y="11" width="42" height="42" rx="9" fill="none" stroke="currentColor" strokeWidth="4" />
    </svg>
  )
}

/**
 * "daylab" in IBM Plex Mono Medium, as outlines (no font file to load). Drawn from the
 * typeface's glyphs at 1000 units per em; the baseline is y = 0.
 */
export function Wordmark({ height = 16, className }: { height?: number; className?: string }) {
  return (
    <svg height={height} width={(height * 3498) / 940} viewBox="51 -740 3498 940" aria-hidden className={cn("shrink-0", className)}>
      <path fill="currentColor" d="M412 -88H406Q383 -41 345 -14Q307 12 250 12Q159 12 105 -56Q51 -124 51 -258Q51 -392 105 -460Q159 -528 250 -528Q307 -528 345 -501Q383 -475 406 -428H412V-740H521V0H412ZM295 -77Q319 -77 340 -83Q361 -89 377 -101Q393 -113 402 -130Q412 -148 412 -172V-344Q412 -368 402 -385Q393 -403 377 -415Q361 -427 340 -433Q319 -439 295 -439Q233 -439 199 -401Q166 -363 166 -300V-216Q166 -153 199 -115Q233 -77 295 -77Z M1092 0Q1045 0 1021 -24Q998 -48 993 -87H988Q973 -40 933 -14Q894 12 833 12Q754 12 707 -29Q660 -71 660 -144Q660 -219 715 -258Q771 -298 886 -298H985V-338Q985 -443 874 -443Q824 -443 793 -423Q762 -404 741 -372L676 -425Q698 -467 750 -497Q802 -528 884 -528Q982 -528 1038 -481Q1094 -434 1094 -345V-86H1159V0ZM864 -68Q917 -68 951 -92Q985 -116 985 -154V-229H888Q770 -229 770 -158V-138Q770 -103 795 -85Q820 -68 864 -68Z M1651 -516H1761L1511 100Q1491 150 1458 175Q1426 200 1365 200H1278V112H1400L1447 -7L1239 -516H1353L1435 -300L1499 -123H1505L1569 -300Z M1875 -88H2046V-652H1875V-740H2155V-88H2326V0H1875Z M2892 0Q2845 0 2821 -24Q2798 -48 2793 -87H2788Q2773 -40 2733 -14Q2694 12 2633 12Q2554 12 2507 -29Q2460 -71 2460 -144Q2460 -219 2515 -258Q2571 -298 2686 -298H2785V-338Q2785 -443 2674 -443Q2624 -443 2593 -423Q2562 -404 2541 -372L2476 -425Q2498 -467 2550 -497Q2602 -528 2684 -528Q2782 -528 2838 -481Q2894 -434 2894 -345V-86H2959V0ZM2664 -68Q2717 -68 2751 -92Q2785 -116 2785 -154V-229H2688Q2570 -229 2570 -158V-138Q2570 -103 2595 -85Q2620 -68 2664 -68Z M3079 -740H3188V-428H3194Q3217 -475 3255 -501Q3293 -528 3350 -528Q3441 -528 3495 -460Q3549 -392 3549 -258Q3549 -124 3495 -56Q3441 12 3350 12Q3293 12 3255 -14Q3217 -41 3194 -88H3188V0H3079ZM3305 -77Q3367 -77 3400 -115Q3434 -153 3434 -216V-300Q3434 -363 3400 -401Q3367 -439 3305 -439Q3281 -439 3260 -433Q3239 -427 3223 -415Q3207 -403 3197 -385Q3188 -368 3188 -344V-172Q3188 -148 3197 -130Q3207 -113 3223 -101Q3239 -89 3260 -83Q3281 -77 3305 -77Z" />
    </svg>
  )
}

/** Mark + wordmark. */
export function Logo({ href = "/", prefetch }: { href?: string; prefetch?: boolean }) {
  return (
    <Link href={href} prefetch={prefetch} className="flex items-center gap-2 rounded-md" aria-label={BRAND_NAME}>
      <LogoMark size={24} />
      <Wordmark height={16} className="translate-y-[1px]" />
    </Link>
  )
}
