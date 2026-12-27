# Daylab design principles

The one rule: **Daylab must never look AI-generated or template-made.**
Every screen should read as a product with its own ideas — the forgiving streak,
the mini version, the seven-day strip — not as a default component kit.

The system itself (colours, type, spacing, layout, components, motion, with exact values) is
**[docs/design-system.md](../design-system.md)**; where this page and that one differ, that one is
right. This page is the why and the checklist.

## Three principles

1. **The day cell is the hero.** Real product UI (the check-in square, the 7-day strip,
   the year grid, an experiment's nights and its result) instead of decorative illustrations,
   icon tiles or stat rows. The mark "Лакмус" is the same idea: a square whose lower-right half
   has reacted, the way a changed night is drawn.
2. **Calm, specific, forgiving.** A missed day is information, never an alarm:
   no red for misses, no guilt, no exclamation marks. Facts instead of adjectives.
3. **One system.** Colors, type, motion and words come from the tokens and lists
   below. A new screen adds content, not a new style.

## Palette

Near-grey neutrals (the content carries the colour, not the surfaces) and one accent with a
meaning: coral = the brand, check-ins and an experiment's data. Crimson only for errors and
deleting, always with an icon and words. A missed day is grey, never red. No gradients, no purple,
no second bright accent. The coral rules are in
[design-system.md](../design-system.md#the-coral-rules); every colour pair is checked by
`node scripts/check-contrast.mjs` inside `npm run lint:design` (text ≥ 4.5:1; ring, input border,
state cells ≥ 3:1).

## Tokens (src/app/globals.css)

| Use | Token |
|---|---|
| Brand, links, the main button (coral) | `primary` |
| A completed check-in, progress bars (coral) | `done`, `done-soft` |
| The streak count (ink — the flame is retired) | `streak` |
| An experiment's "change" night (coral, drawn with a diagonal; "as usual" is grey) | `change` |
| Errors and deleting (crimson) | `destructive` |
| The sidebar's surface | `sidebar` |
| Habit colors (dot / text) | `habit-<key>`, `habit-<key>-ink` |
| Freeze / repair, info text | `freeze`, `info` |
| Pause / vacation, caution text | `pause`, `warning` |
| A missed day (quiet gray) | `missed` |
| Heatmap, year grid, charts | `heat-0` … `heat-4`, `chart-1…5` |
| Floating surfaces (popovers, dialogs, the landing's product card) | `shadow-soft`, `shadow-raised` |

Habit colors come from `src/lib/habit-colors.ts`. Raw Tailwind hues
(`bg-emerald-500`, `text-sky-700` …) are not used in UI code — `npm run lint:design`
fails on them (exceptions with reasons are listed in `scripts/lint-design.mjs`).

## Type

- **Golos Text** for everything, headings and figures included (weights 400, 500, 600; no 700+).
  Hierarchy from size and colour, not weight. Figures use `tabular-nums` wherever digits line up.
- The `daylab` wordmark is IBM Plex Mono Medium **as outlines** (`Wordmark`): no font is loaded
  for it.
- Sentence case everywhere. No all-caps labels.
- Russian strings go through `typo()` (`src/lib/typography.ts`) on public pages:
  short words and numbers stay with the next word.

## Layout and components

- One frame for the whole site: a sidebar on wider screens, a tab bar on phones, no top bar.
  One content grid, `shell-container` (up to 72 rem), with the same left edge and the same top
  on every page. Today uses the width: each habit's week inline. The rules are in
  [design-system.md](../design-system.md#layout).
- Opaque sidebar and tab bar, no `backdrop-blur`, no glassmorphism, no gradients
  (the only exception: the profile banner's single-colour fade).
- Empty states are left-aligned, with one action — no dashed box with a centered
  icon in a circle.
- Notices: neutral surface, color only in the icon (`components/notice.tsx`).
- Avatars: a real photo or `initials()` (`src/lib/initials.ts`) — never the first
  two letters of a name.

## Motion

- CSS only: one easing (`--ease-out-soft`), three durations (150 / 220 / 320 ms); transform
  and opacity; `prefers-reduced-motion` turns decorative motion off.
- Confetti is for streak milestones (7, 30, 66, 100, 365) and the very first check-in,
  not for every check-in.

## Before every UI commit

1. `npm run lint:design`, `npm run lint`, `npm test`, and the rules in `docs/design-system.md`.
2. Screenshots: EN + RU, light + dark, 1280 px + 390 px (and 320 px for tight
   layouts). Look at them.
3. The checklist in `docs/design/VOICE.md` for any new text.
