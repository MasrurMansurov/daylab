# Daylab brand

The product's look and name, and where they live in the code. The name itself is one constant,
`BRAND_NAME` in `src/lib/brand.ts`; the wordmark and symbol are SVGs (`scripts/brand-assets.mjs`).
Browser storage, the service worker's cache and the export format carry the name too (`daylab:*`,
`daylab-v1`, `daylab.checkins/v0`); `src/lib/storage-rename-script.ts` moved what people had saved under the previous name.

## Brand
- Name: **Daylab**, with a small companion (the open cell with eyes, `src/components/day-character.tsx`). Domains daylab.day and getdaylab.com were free on 2026-12-04 (Vercel registrar).
- Tagline: "Habits, honestly." / «Честно о привычках.»
- Symbol: 2×2 cell grid, three filled, one outlined, single color. Flame retired.
- Type: Onest (UI) + Martian Mono (numbers, dates, Lab data); Unbounded only in the wordmark.
- Color: warm near-neutral paper/ink (hue 85), accent "moss" oklch(0.50 0.10 148) light / oklch(0.76 0.11 148) dark; clay oklch(0.50 0.12 38) only for Lab "change" nights.


## Contrast table
WCAG 2.x ratios computed from the OKLCH tokens in `src/app/globals.css` (every color inside sRGB). Text needs 4.5:1; focus ring, input border and meaningful icons/cells 3:1.

| Theme | Kind | Pair | Ratio | Result |
|---|---|---|---|---|
| light | text | foreground on background | 16.58 | AA |
| light | text | foreground on card | 17.31 | AA |
| light | text | muted-foreground on background | 5.75 | AA |
| light | text | muted-foreground on card | 6.00 | AA |
| light | text | muted-foreground on muted | 5.26 | AA |
| light | text | primary-foreground on primary | 5.49 | AA |
| light | text | primary on background | 5.49 | AA |
| light | text | primary on card | 5.73 | AA |
| light | text | destructive on card | 6.48 | AA |
| light | text | change on card | 5.81 | AA |
| light | text | info on card | 6.45 | AA |
| light | text | warning on card | 5.67 | AA |
| light | text | done on done-soft | 5.00 | AA |
| light | text | foreground on done-soft | 15.12 | AA |
| light | text | streak on card | 13.64 | AA |
| light | text | warning on muted | 4.97 | AA |
| light | text | info on muted | 5.66 | AA |
| light | ui | input on card | 3.36 | ok |
| light | ui | ring on background | 5.49 | ok |
| light | ui | ring on card | 5.73 | ok |
| light | ui | done on card | 5.73 | ok |
| light | ui | heat-4 on card | 5.73 | ok |
| light | ui | heat-3 on card | 3.49 | ok |
| light | ui | heat-2 on card | 2.16 | <3 |
| light | ui | heat-1 on card | 1.50 | <3 |
| light | ui | missed on card | 1.53 | <3 |
| light | ui | border on card | 1.35 | <3 |
| light | ui | change on card | 5.81 | ok |
| light | ui | pause on card | 4.04 | ok |
| light | ui | freeze on card | 5.92 | ok |
| dark | text | foreground on background | 16.77 | AA |
| dark | text | foreground on card | 15.54 | AA |
| dark | text | muted-foreground on background | 7.71 | AA |
| dark | text | muted-foreground on card | 7.14 | AA |
| dark | text | muted-foreground on muted | 6.36 | AA |
| dark | text | primary-foreground on primary | 9.26 | AA |
| dark | text | primary on background | 9.29 | AA |
| dark | text | primary on card | 8.61 | AA |
| dark | text | destructive on card | 6.15 | AA |
| dark | text | change on card | 7.42 | AA |
| dark | text | info on card | 8.38 | AA |
| dark | text | warning on card | 9.38 | AA |
| dark | text | done on done-soft | 6.76 | AA |
| dark | text | foreground on done-soft | 12.20 | AA |
| dark | text | streak on card | 13.15 | AA |
| dark | text | warning on muted | 8.35 | AA |
| dark | text | info on muted | 7.46 | AA |
| dark | ui | input on card | 3.12 | ok |
| dark | ui | ring on background | 9.29 | ok |
| dark | ui | ring on card | 8.61 | ok |
| dark | ui | done on card | 8.61 | ok |
| dark | ui | heat-4 on card | 8.61 | ok |
| dark | ui | heat-3 on card | 4.88 | ok |
| dark | ui | heat-2 on card | 2.69 | <3 |
| dark | ui | heat-1 on card | 1.60 | <3 |
| dark | ui | missed on card | 1.40 | <3 |
| dark | ui | border on card | 1.33 | <3 |
| dark | ui | change on card | 7.42 | ok |
| dark | ui | pause on card | 9.38 | ok |
| dark | ui | freeze on card | 8.38 | ok |

Known exceptions (by design, not text):
- `border` (hairlines between rows) is decorative; form fields use `input` (≥ 3.1:1).
- `heat-1`/`heat-2` (the lighter heatmap steps) and `missed` are below 3:1. The count is always also given in text (tooltip/label), so color is never the only carrier (WCAG 1.4.1).
- Habit colors: dot ≥ 3.8:1 (light) / 7.3:1 (dark), ink text ≥ 6.5:1.
- The check mark on a filled check-in cell (habit color): white on the light dot ≥ 3.78:1; in dark mode the mark is the paper color (#110f0c) on the dot, ≥ 7.9:1 (white there was 2.2:1 — fixed).


## Screens checklist
- [x] 1 shared components: button, input, card, dialog, dropdown, tabs, toasts, header, bottom nav, footer
- [x] 2 Today (dashboard), daily progress, summary strip
- [x] 3 habit card, check-in, streak, heatmap
- [x] 4 habit create/edit dialog, templates
- [x] 5 progress, habit page (calendar/heatmap/stats), year in pixels, wrapped
- [x] 6 me/profile, public profile, settings, archive, friends, leaderboard
- [x] 7 login (sign in/up/reset), landing, lab, challenge, invite, legal, 404
- [x] 8 empty/loading/error states everywhere
- [x] brand text and metadata, README, manifest


## Color notes
- Tokens: `src/app/globals.css` (values changed, names kept; new: `change`, `habit-*`, `font-data`, `shadow-soft`, `duration-*`).
- Brand constant: `src/lib/brand.ts` (+ `BRAND_NAME` copy in `supabase/functions/send-reminders/lab.ts`, kept equal by `src/lib/brand.test.ts`).
- Fonts: Onest (UI), Martian Mono (`font-data`), Unbounded only for the wordmark (Cyrillic subset kept until phase 4 moves the remaining `font-brand` headings to Onest).
- Symbol and icons: `scripts/brand-assets.mjs` draws `src/app/icon.svg`, `src/app/favicon.ico` (16/32/48), `src/app/apple-icon.png` (180, opaque), `public/icons/{icon-192,icon-512,maskable-512}.png`, `public/brand/{mark,mark-full-bleed}.svg`. Same paths as before. Rasterized with sharp.
- Hard-coded colors moved to the palette: OG/share/wrapped images (dark paper + moss), confetti, activity chart, habit colors, ranks, profile banners/accents (keys unchanged). Still raw, by design: Google button colors (`oauth-buttons.tsx`), print sheets; landing demo and year-in-pixels are restyled in phase 4.
