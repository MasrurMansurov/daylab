# Daylab brand

The product's look and name, and where they live in the code. The name itself is one constant,
`BRAND_NAME` in `src/lib/brand.ts`; the wordmark and symbol are SVGs (`scripts/brand-assets.mjs`).
Browser storage, the service worker's cache and the export format carry the name too (`daylab:*`,
`daylab-v2`, `daylab.checkins/v0`); `src/lib/storage-rename-script.ts` moved what people had saved under the previous name.

## Brand
The full system (colour, type, the coral rules, components, motion) is in **docs/design-system.md**.

- Name: **Daylab**, domain getdaylab.com. No character (the companion of the 2026 rebrand is gone).
- Mark "Лакмус": a rounded square, outlined, its lower-right half filled along the diagonal; coral.
- Wordmark: "daylab" in IBM Plex Mono Medium as outlines. Type: Golos Text for everything.
- Colour: near-grey neutrals; coral oklch(0.56 0.19 29) light / oklch(0.72 0.15 33) dark for the brand,
  check-ins and experiment data; crimson only for errors and deleting.

## Contrast table
Computed from the OKLCH tokens in `src/app/globals.css` by `node scripts/check-contrast.mjs` (it runs
inside `npm run lint:design` and fails on any pair below WCAG AA). Text needs 4.5:1; focus ring, input
border and meaningful cells 3:1.

## Screens checklist
- [x] 1 shared components: button, input, card, dialog, dropdown, tabs, toasts, sidebar, tab bar, footer
- [x] 2 Today (dashboard), daily progress, summary strip
- [x] 3 habit card, check-in, streak, heatmap
- [x] 4 habit create/edit dialog, templates
- [x] 5 progress, habit page (calendar/heatmap/stats), year in pixels, wrapped
- [x] 6 me/profile, public profile, settings, archive, friends, leaderboard
- [x] 7 login (sign in/up/reset), landing, lab, challenge, invite, legal, 404
- [x] 8 empty/loading/error states everywhere
- [x] brand text and metadata, README, manifest

## Where it lives
- Tokens: `src/app/globals.css`, in OKLCH, light and dark. The colours and their rules are in
  [design-system.md](design-system.md#colour); the contrast table above is computed from them.
- Type: Golos Text for everything (`--font-sans`, `--font-heading` and `--font-data` all point to it),
  loaded with `next/font`. Link previews and share images use `src/assets/fonts/golos-text-*.ttf`. The
  wordmark is outlines in `public/brand/wordmark.svg`, so no font is loaded for it.
- Brand constant: `src/lib/brand.ts` (+ the `BRAND_NAME` copy in `supabase/functions/send-reminders/lab.ts`,
  kept equal by `src/lib/brand.test.ts`).
- Symbol and icons: `scripts/brand-assets.mjs` draws `src/app/icon.svg`, `src/app/favicon.ico` (16/32/48),
  `src/app/apple-icon.png` (180, opaque), `public/icons/{icon-192,icon-512,maskable-512}.png` and
  `public/brand/{mark,mark-full-bleed,wordmark,lockup,lockup-dark}.svg`, rasterized with sharp.
- Images: link previews, the share card and the year in review use the dark palette `OG` in
  `src/lib/og/cells.tsx`, Golos Text and the dark lockup.
- Colours that stay raw by design: the Google button (`oauth-buttons.tsx`, Google's own colours) and the
  printable sheets (black on white).
