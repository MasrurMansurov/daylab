# Daylab design system

Daylab is a free habit tracker that runs fair experiments with you to show whether a habit actually
works for you. The look is a "clean lab": exact, calm, a lot of air, figures and charts that are worth
reading. The chrome stays quiet and the colour goes to what people come to see: their check-ins, the
nights of an experiment and its result.

Where it lives: tokens in `src/app/globals.css`, components in `src/components/`, brand assets from
`scripts/brand-assets.mjs`. `npm run lint:design` enforces the rules marked **(lint)** below, and
`node scripts/check-contrast.mjs` checks every colour pair (it runs inside `lint:design`).

## Brand

- **Name:** Daylab. Domain getdaylab.com.
- **Mark "Лакмус":** an indicator strip that has half reacted: a rounded square outlined, its
  lower-right half filled along the diagonal. One colour. `LogoMark` in `src/components/logo.tsx`;
  the same diagonal draws a "changed" night (`NightCell`).
- **Wordmark:** "daylab", lowercase, IBM Plex Mono Medium **as outlines**. No font file is loaded for
  it (`Wordmark`, about 2 KB). The lockup is mark + wordmark, gap 8 px at 24 px.
- **No character.** The companion of the previous brand is gone everywhere **(lint)**.
- **Files** (all from `node scripts/brand-assets.mjs`): `public/brand/mark.svg`, `wordmark.svg`,
  `lockup.svg`, `lockup-dark.svg`, `lockup-email.png` (emails), `mark-full-bleed.svg`;
  `src/app/icon.svg` (coral tile), `favicon.ico` (16/32/48), `apple-icon.png`;
  `public/icons/icon-192.png`, `icon-512.png`, `maskable-512.png` (the same names as before: the
  service worker caches `/icons/`).

## Colour

Light and dark are equal; the device decides, a manual choice lives in Settings → Theme.

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | `#fbfaf9` | `#0f0e0d` | the page |
| `card` | `#ffffff` | `#171615` | surfaces: lists, cards, dialogs |
| `sidebar` | one step darker than the page | one step deeper | the app sidebar |
| `foreground` | `#1a1816` | `#f2f0ee` | text |
| `muted-foreground` | `#656360` | `#a7a4a1` | secondary text (≥ 5.3:1 everywhere) |
| `border` | `#e3e1df` | white 10% | hairlines |
| `primary` = `done` = `change` | coral `#cc3529` | `#f37d65` | the brand: the main button, check-ins, experiment data |
| `done-soft` | `#ffeae7` | `#3e1f1a` | a done day in the week strip, the chosen rating |
| `destructive` | crimson `#9a273c` | `#e98092` | errors and deleting only |
| `habit-*` | six muted hues | | a habit's dot, nothing else |

Neutrals are a near-grey ramp (hue 60, chroma ≤ 0.005): the content carries the colour, not the
surfaces. Every text pair passes WCAG AA (4.5:1), rings, field borders and state cells 3:1, in both
themes; the current table is the output of `node scripts/check-contrast.mjs`.

### The coral rules

Coral is the brand, and it must never read as an error.

1. **Coral means brand and data:** the logo, the main button, check-ins on every screen, the nights and
   data of an experiment, a chosen rating.
2. **A habit's own colour is only the dot by its name.** No fills or text in habit colours **(lint)**.
3. **A missed day is grey,** never red. Frozen, repaired and paused days are grey with a small sign.
4. **Errors and deleting use crimson,** always with an icon and words. A delete button is a tint, never
   filled, and never looks like the main button **(lint: no solid `bg-destructive`)**.
5. **A result has no colour for "better" or "worse":** the verdict is words and a number with a range.
   In the result chart the coral marks the kind of night, not a judgement.
6. **One filled coral button per screen at most.** Secondary actions are outline or ghost buttons;
   the one-off rows (year in review, progress) are quiet link rows.

## Type

- **Golos Text** for everything (`next/font/google`, Latin + Cyrillic, variable weight). Drawn by
  Paratype with Cyrillic at its core. Link previews use the same face (`src/assets/fonts/*.ttf`).
- Weights 400, 500 and 600. Hierarchy from size and colour, not weight. No 700+.
- Scale: 12 (meta) · 14 (secondary) · 15/16 (body) · 18 (card titles) · 20–26 (section figures) ·
  28/32 (screen titles: 28 phone, 32 desktop) · 52 (landing hero, desktop).
- Headings `letter-spacing: -0.02em` (large only; small text never gets negative tracking).
- Figures: `tabular-nums` wherever digits line up. Sentence case everywhere, no all-caps
  labels **(lint)**, no exclamation marks or emoji in copy **(lint)**.
- Russian text is never cut with "…": names and lines wrap. The night counter never breaks
  (`whitespace-nowrap`).

## Space, radius, elevation

- A 4 px grid. One content grid on every page, `shell-container` (`globals.css`): up to 72 rem,
  gutter 16 (phone) / 32 (tablet) / 40 (desktop). Text pages narrow their children (`*:max-w-2xl`),
  never the container, so every page starts at the same left edge — and at the same top (`pt-6
  md:pt-10`; the landing's hero is the one exception), so the title doesn't move between sidebar
  items. Cards pad 16 (phone) / 20–24.
- Lists are one surface with hairline dividers (`divide-y`), not a stack of cards.
- Radius: controls 8–10, check-in square 12, cards 12 (`rounded-xl`), hero card 16. Nested radii
  add up (inner = outer − padding).
- Elevation: two steps. Rows sit flat; popovers, dialogs and the landing's product card float with
  a small neutral shadow (`--shadow-soft`, `--shadow-raised`). On dark, depth comes from surface steps.

## Layout

One frame for the whole site, and no top bar anywhere: a sidebar on wide screens, a tab bar on
phones. It lives in `app/[locale]/(shell)/layout.tsx`, so it stays put between pages.

| Width | Frame |
|---|---|
| ≥ 1024 px | the sidebar, 248 px; folds to 64 px icons with tooltips (remembered on the device) |
| 768–1023 px | the 64 px icon sidebar, always |
| < 768 px | a bottom tab bar (four tabs); public pages put the logo at the top of the page, not fixed |

- **The menu follows who you are, not the page.** Signed in: Today · Experiments · Progress · Profile
  on every page, the public ones included (`/lab`, `/c/…`, `/templates`, `/u/…`, `/privacy`). A
  visitor: Home · Experiments · Demo · Templates (on phones the fourth tab is Sign in, Templates is in
  the footer). A demo guest gets the app menu inside the app and the visitor's on public pages, with
  "Back to my habits" (on phones the "My habits" tab) instead of Sign in. `lib/nav.ts` `navFor`.
- **The bottom of the sidebar:** signed in, Settings · language · the account (its menu holds only the
  name, the public page and Sign out, nothing the sidebar already has); a visitor, language · Sign in.
  Then the fold button (≥ 1024 px). On phones the language is in Settings (signed in) or the footer.
- **The current item** is the section a page belongs to, nested pages included: a habit → Today,
  `/lab/…` → Experiments, friends, archive, settings, wrapped, leaderboard → Profile. Pages outside the
  sections (`/c/…`, `/u/…`, `/privacy`; `/demo`, `/templates` for an account) mark none.
- **Back** on a nested page is one link, `components/shell/back-link.tsx`: the first thing in the page
  above the title, to the parent in the address (`backOf`).
- **No menu** on `/login`, `/confirm`, `/reset`, `/start`: only the logo.
- **Static:** the menu streams in behind a placeholder of the same size, so a signed-in person never
  sees the visitor's menu; the folded state is set on `<html data-sidebar>` by an inline script before
  the first paint (`components/shell/sidebar-state.ts`). Variants: `wide:` (≥ 1024 px and not
  folded), `collapsed:`, `keyboard:` (the phone keyboard is open: the tab bar steps aside).
- **Content width:** pages that lay out in columns use container queries (`@container`, `@4xl:`), not
  the viewport, since the sidebar takes 64–248 px of it. Today puts each habit's week inline;
  Experiments has a main column and a "Next" column.
- The tab bar clears the iPhone home indicator and the notch in landscape (`viewport-fit=cover`,
  `env(safe-area-inset-*)`); the content column keeps room for it, so it never covers the footer or a
  button. Printing hides the frame.

## Components

| Component | File | Notes |
|---|---|---|
| Logo, mark, wordmark | `components/logo.tsx` | the only place the mark is drawn in JSX |
| Frame | `components/shell/site-shell.tsx`, `shell-nav.tsx`, `shell-bottom.tsx` | sidebar ↔ tab bar, one nav for every role |
| Back | `components/shell/back-link.tsx` | one place, one look, to the parent in the address |
| Habit row | `app/[locale]/(shell)/(app)/dashboard/habit-card.tsx` | check-in (44 px square, 48 px target), name + dot, one streak line, the week, "…" menu |
| Experiment on Today | `components/lab/experiment-today.tsx` | during the season: experiment + morning rating in one card, folds to two lines once the morning is rated; before it and after the result: one row above the usual rating card |
| Night cell | `components/lab/night-cell.tsx` | SVG: grey "as usual", coral diagonal "changed", outline "tonight", faint "not rated yet" |
| Result dots | `components/lab/result-dots.tsx` | every morning a dot on a 1–5 scale, a bar for each mean; HTML, readable at any width |
| Morning rating | `app/[locale]/(shell)/(app)/dashboard/feeling-card.tsx` | the questions and the 1–5 scale are fixed (the pilot) |
| Habit page "Today" | `app/[locale]/(shell)/(app)/habits/[id]/habit-today.tsx` | check-in, mini version, steps, repair, "how automatic", autopilot |
| Notice | `components/notice.tsx` | info / warning / success; never coral |
| Buttons | `components/ui/button.tsx` | default (coral, one per screen), outline, ghost, destructive (tint) |

## Motion

CSS only, no animation library. One easing (`--ease-out-soft`), three durations (150 / 220 / 320 ms).
Motion explains something: the check-in fills from its centre, a menu fades and rises, a pressed
button scales down a touch. No loops, bounces, parallax or catch-all transitions **(lint)**.
`prefers-reduced-motion` turns animations and transitions off (`globals.css`).

## Accessibility

- WCAG AA contrast (checked), visible focus (`outline-ring`), every control reachable by keyboard.
- Touch targets ≥ 44 px on touch screens (`globals.css`); the check-in is 48 px.
- State is never colour alone: done days carry a check, changed nights a diagonal, frozen days a sign.
- `lang` on `<html>`, a skip link to `#main`, labelled regions (`aria-label` on the experiment card
  and the nav). One "Main" navigation per page; the current item has `aria-current="page"`. Folded,
  the sidebar keeps every name for screen readers and shows it as a tooltip on hover and keyboard
  focus; the fold button says what it does and has `aria-expanded`.
- `e2e/app-screens-nav.spec.ts` checks the menu on every screen, for an account, a guest and a
  visitor, at 320 / 390 / 768 / 1024 / 1440 px and folded: in view, not covered, the right item
  marked, no visitor menu flashing for an account, no layout shift.

## Link previews, share card, emails

- Previews (`opengraph-image.tsx` routes, `/api/share-card`, `/api/wrapped-card`) use the dark
  palette from `src/lib/og/cells.tsx` (`OG`), Golos Text and the dark lockup.
- Emails (`supabase/templates/*.html`, pasted into Supabase by hand): the lockup as a 2× PNG from the
  site, a coral button, the grey ramp; links and tokens are unchanged.
