# Daylab brand

The product's look and name, and where they live in the code. The name itself is one constant,
`BRAND_NAME` in `src/lib/brand.ts`; the wordmark and symbol are SVGs (`scripts/brand-assets.mjs`).
Browser storage, the service worker's cache and the export format carry the name too (`daylab:*`,
`daylab-v1`, `daylab.checkins/v0`); `src/lib/storage-rename-script.ts` moved what people had saved under the previous name.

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
