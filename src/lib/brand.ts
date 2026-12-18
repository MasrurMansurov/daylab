/**
 * The product's name and brand values, in one place. Every visible use of the
 * name (metadata, manifest, link previews, UI copy, legal text) reads from here,
 * so a rename is this file plus the wordmark and symbol SVGs.
 *
 * Stored identifiers carry the name too: browser storage keys `daylab:*`, the
 * service worker's cache, the export format id `daylab.checkins/v0`. Renaming one
 * must not lose what people saved under the old one: see storage-rename-script.ts
 * for how the previous name's keys were moved.
 *
 * The reminders function (supabase/functions/send-reminders) is deployed on its
 * own and keeps its own copy of BRAND_NAME; src/lib/brand.test.ts keeps them equal.
 */
export const BRAND_NAME = "Daylab"

/** Lowercase, for the wordmark and download file names. */
export const BRAND_SLUG = "daylab"

export const BRAND_TAGLINE = { en: "Habits, honestly.", ru: "Честно о привычках." } as const

/** Paper and moss (globals.css), as hex for places that can't read CSS variables: manifest, theme-color, link previews. */
export const BRAND_COLORS = {
  paper: "#fbfaf7",
  paperDark: "#110f0c",
  ink: "#1d1a15",
  moss: "#367341",
  mossDark: "#7fc489",
} as const
