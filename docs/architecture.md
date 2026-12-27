# Daylab architecture

How Daylab is built: the code, the data, the main decisions, the checks, and how to host your own copy.
What it does for people is in [features.md](features.md).

- [Libraries](#libraries)
- [Code structure](#code-structure)
- [Data model](#data-model)
- [How some of it works](#how-some-of-it-works)
- [Security in depth](#security-in-depth)
- [Tests and CI](#tests-and-ci)
- [Deployment](#deployment)
- [External services](#external-services)
- [Self-hosting](#self-hosting)

## Libraries

| | |
|---|---|
| Framework | **Next.js 16**: App Router, Server Actions, Cache Components (`"use cache"`, `cacheTag` / `updateTag`), Partial Prefetching, `proxy.ts`, `next/og`; React 19 |
| Language | TypeScript in strict mode |
| Interface | Tailwind CSS 4, shadcn/ui on Base UI, lucide-react, dnd-kit, sonner, next-themes; charts in plain CSS; Golos Text |
| Forms | react-hook-form + zod: the same schemas validate in the browser and in Server Actions |
| Backend | **Supabase**: Postgres with row level security, Auth (email and Google), Storage, Edge Functions (Deno), `pg_cron`, `pg_net`, Vault |
| Push | Web Push (VAPID) with `web-push` in the Edge Function; a service worker for notifications, actions and offline |
| Letter of the week | the Anthropic SDK, server-side only |
| Tests | Vitest (unit), Playwright (end-to-end on a desktop and a phone profile), axe |
| CI/CD | GitHub Actions (lint, design lint, typecheck, unit tests, build) · Vercel (deploys from `main`, functions in `fra1` next to the database) |

## Code structure

```
src/
├── proxy.ts                    # locale redirect, auth guard + session refresh, only where needed
├── app/
│   ├── [locale]/               # every page lives under /en or /ru
│   │   ├── (shell)/            # the one frame: sidebar on wider screens, tab bar on phones
│   │   │   ├── (app)/          # signed in: dashboard (Today), experiments, progress, me (Profile),
│   │   │   │                   #   habits/[id], friends, archive, settings, wrapped
│   │   │   └── (site)/         # public: the landing, lab/[slug], demo, templates, c/[slug], i/[code],
│   │   │                       #   u/[username], leaderboard, year-in-pixels,
│   │   │                       #   habit-tracker-printable, privacy, terms
│   │   ├── lab/ c/ i/ u/       # only the link-preview images (opengraph-image.tsx); a file inside a
│   │   │                       #   route group would get a hashed URL
│   │   ├── login/ confirm/ reset/ start/   # no menu, only the logo
│   │   └── moving/ handoff/    # the move to getdaylab.com (sign-in and data carried over)
│   ├── actions/                # Server Actions: each re-checks the session and validates with zod
│   ├── api/checkin/            # one-tap check-in for notification buttons (same origin only)
│   ├── api/share-card/         # PNG / emoji text share card (next/og)
│   ├── api/wrapped-card/       # 9:16 year-in-review story image
│   ├── api/handoff/ api/moved/ # the domain move
│   └── auth/                   # email confirmation, OAuth → session, ended sessions
├── components/
│   ├── shell/                  # the frame: sidebar, tab bar, Back, the fold button
│   ├── lab/                    # the experiment on Today and on its page: night cells, result dots
│   └── ui/                     # shadcn/ui on Base UI
├── content/                    # habit guides, legal pages
├── i18n/                       # typed dictionaries (en, ru), plurals, server/client helpers
└── lib/
    ├── data.ts                 # data access layer (server only)
    ├── nav.ts                  # which menu, which item is current, where Back goes      ┐
    ├── lab.ts lab-day.ts       # experiments: assignment, pairing, analysis; its clock   │
    ├── streaks.ts              # streaks, freezes, repairs, vacation bridges              │ pure,
    ├── insights.ts review.ts   # patterns, weekly review                                  │
    ├── stats.ts feeling-compare.ts  # permutation tests, BY, bootstrap, n-of-1            │ unit-
    ├── fresh-start.ts open-challenge.ts comeback.ts strength.ts                           │ tested
    ├── pacts.ts share.ts wrapped.ts ranks.ts                                              │
    ├── offline-queue.ts csv.ts dates.ts …                                                 ┘
    └── supabase/               # server, browser, proxy and public clients + generated types
supabase/
├── migrations/                 # schema, RLS policies, functions, triggers, cron (60 migrations)
├── functions/send-reminders/   # Web Push: daily reminders, experiment nights, pact nudges, test pushes
├── templates/                  # the auth emails (pasted into the Supabase dashboard by hand)
└── queries/                    # read-only SQL for first-week metrics
public/sw.js                    # service worker: push, notification actions, offline cache
scripts/                        # design linter, contrast check, local database reset, brand assets
tools/                          # screenshot and performance scripts (README images, rebrand shots)
```

## Data model

```
auth.users ─1:1─ profiles (username, display_name, bio, avatar_url, is_public,
                           banner, banner_url, accent, avatar_frame, status, pronouns,
                           links[], showcase[], featured_habit_id)
                   ├─1:n─ habits (name, color, target_per_week, cue, mini_label, position, archived_at,
                   │        │      graduated_at)
                   │        ├─1:n─ habit_logs (log_date, is_mini)          unique(habit_id, log_date)
                   │        │        └─1:1─ habit_notes (note)
                   │        ├─1:n─ habit_steps (title, position)          steps inside a habit
                   │        │        └─1:n─ habit_step_logs (log_date)     kept in sync with habit_logs
                   │        ├─1:n─ habit_repairs (day)                      one per habit per month
                   │        └─1:n─ habit_strength (week_start, score 1–5)
                   ├─1:n─ checkin_events (kind, source)                   append-only log of every change
                   ├─1:n─ pauses (start_date, end_date)                    vacation mode, ≤ 30 days
                   ├─1:n─ daily_moods (day, mood, energy)                  also every experiment's outcome
                   ├─1:n─ experiments (protocol, joined_on, seed, season)  one running at a time
                   │        └─1:n─ experiment_nights (did it happen?)      shown, never used to filter
                   ├─n:m─ follows (follower_id, following_id)
                   ├─n:m─ pacts (inviter/invitee + their habits, status)   one per pair
                   │        └─1:n─ pact_proofs (day, note, photo_path)       partner sees after own check-in
                   ├─n:m─ challenges ─ challenge_members (habit, status)    2–6 people, stake, dates
                   │        (is_public + slug: open challenges, no owner, a public board)
                   ├─1:n─ cheers (high fives, nudges)  ·  streak_gifts (invite gifts)
                   ├─1:n─ profile_rewards (banner:… / accent:…, given_on)   surprise rewards
                   ├─1:n─ weekly_letters (week_start, locale, body)         the optional letter
                   ├─1:1─ reminder_settings (time, timezone, locale, enabled)
                   ├─1:n─ habit_reminders (own time per habit, owner-only)
                   ├─1:n─ push_subscriptions (endpoint, keys)
                   ├─1:n─ invites (code, optional habit, uses)              personal invite links
                   └─1:1─ user_attribution (source, ref, landing)  ·  events (growth funnel)
protocols (slug, outcome, lag, blocks, dates)        what an experiment is; written by migrations only
onboarding_archive                                   first-week facts of guests who left, no identity
domain_handoffs                                      one-time codes for the domain move, 2 minutes
```

## How some of it works

- **Streaks are pure functions.** Freezes, repairs and vacation days are "bridges" that keep a run alive
  without counting as check-ins. The same code runs on Today, the habit page, the public profile and share
  cards; tests keep the TypeScript and SQL versions of the rules equal.
- **Experiments.** `src/lib/lab.ts` is the pre-registration: the blocks, the balanced layout from the seed,
  the pairing of each night with the next morning's rating, and the analysis (a randomization test and a
  90% interval by inverting it). The seed is a column default in Postgres that no role can write.
  `src/lib/lab-day.ts` is the experiment's clock: before 05:00 by the person's clock (or their later day
  start) it is still last night. Today, the experiment's page and the evening push all read from these two
  files; the push's copy is kept equal by a test.
- **Caching.** Public profiles and the leaderboard are fetched with a cookie-less client inside
  `"use cache"` and invalidated with `updateTag` when the owner changes data. Pages are a static shell with
  Partial Prefetching; anything personal streams in behind `<Suspense>`. Visitors get public pages straight
  from the CDN: the proxy runs for them only on a URL without a language, a username with capitals or an
  auth error.
- **The frame.** The sidebar and tab bar live in the `(shell)` layout, so they stay put between pages. Who
  is reading (visitor, guest, account) streams into a placeholder of the same size, so an account never sees
  the visitor's menu; the folded sidebar is set on `<html>` by an inline script before the first paint.
- **Reminders.** `pg_cron` calls the `send-reminders` Edge Function every minute with a token from Vault. It
  finds people whose local reminder time just passed, claims the day atomically (no double sends), builds
  the message (an experiment's night → streak at risk → if-then plan → list) and sends Web Push with a
  one-tap action. Habits with their own time are handled the same way, one push per habit, claimed per habit
  per day. VAPID keys are generated inside the database and never leave Vault.
- **One-tap check-in.** The notification action is handled by the service worker, which calls
  `POST /api/checkin` with the person's cookies. The route accepts same-origin requests only, marks today in
  their time zone, refreshes the public profile cache and nudges a pact partner via `after()`.
- **Offline.** Static assets are cache-first, pages network-first with the last good copy as a fallback.
  Check-ins made offline go to a device queue (the last toggle per habit and day wins) and are replayed in
  order when the browser is back online.
- **Check-in log.** A trigger appends every change to a check-in to `checkin_events` (done, mini, undo; from
  the app, a notification, steps or demo seeding). `checkin_projection_mismatches()` proves the log rebuilds
  `habit_logs` exactly. The JSON export is this log.
- **Share cards** are rendered with `next/og` (Satori) in Golos Text, with separate Latin and Cyrillic
  subsets.
- **Scheduled jobs.** `send-reminders` (every minute), `cleanup-proofs` (nightly: proof photos older than 30
  days), `cleanup-stale-guests` (nightly), `cleanup-stale-push-subscriptions` (nightly),
  `demo-keep-alive` (the public demo account's daily check-in) and `domain-handoffs-cleanup` (every 5
  minutes).

## Security in depth

Security is enforced in Postgres, not in the interface:

- **RLS on every table.** Owners have full access; anyone may *read* rows of profiles that opted into
  `is_public`. A trigger checks that a log belongs to a habit of the same person.
- **Column-level grants** where an update must be narrow (only the invitee can accept a pact; logs can only
  switch mini ↔ full; pauses can only end earlier, enforced by a trigger, so vacation can't cover the past;
  an experiment's seed and id always come from the defaults).
- **`security definer` only when needed, and minimal:** `my_pacts()` and `my_challenges()` reveal other
  members' dates only for the one habit they committed, only to fellow members; `public_challenge_board()`
  gives strangers a place, a day count and a public name, never a habit or a date; `grant_surprise()` is the
  only way a reward is written; `follow_counts()` returns two numbers; `protocol_members()` returns how many
  people joined an experiment; `delete_my_account()` deletes only `auth.uid()`. Aggregates like
  `leaderboard()` and `achievement_stats()` are `security invoker`, so RLS applies.
- **Inputs that reach PostgREST filters are validated** (UUIDs) or reduced to a safe character set (people
  search).
- **Secrets** (VAPID keys, the cron token) live in Supabase Vault; nothing sensitive is in env vars or the
  repository. The server-only `SUPABASE_SECRET_KEY` is used only by the domain move.
- **Demo guests** (anonymous sign-in) are held back by *restrictive* RLS policies: no follows, invites,
  pacts, challenges, experiments, uploads, push or letters, no public profile, and the same checks inside
  the `security definer` functions they could reach.
- Usernames are generated from the OAuth name, never from the email. New passwords are checked against known
  leaks. Data export and account deletion are one click in Settings.

## Tests and CI

- **Unit tests** (Vitest, 300+) for the pure logic: streaks, freezes, repairs, vacation bridges, comebacks,
  insights (including the no-pattern simulations), the feeling comparison, fresh starts, the open challenge,
  the experiment analysis (calibrated on simulated seasons, with a golden test that freezes the January
  results), its clock and push copy, the navigation rules, weekly review, duo streaks, ranks, share
  summaries, year in review, attribution, the offline queue, CSV, plus TS ↔ SQL parity of the streak rules
  and of every list the database checks (badges, profile presets, rewards, growth events, protocols).
- **End-to-end tests** (Playwright, nearly 200, on a desktop and a phone profile) against a real build:
  two-user pacts and high fives, the open challenge, data isolation, offline check-ins, the notification
  check-in endpoint, vacation mode, invite links, the no-sign-up demo, an experiment's season night by night,
  the menu on every screen for every role and width, accessibility (axe, WCAG 2.2 AA, both themes) and a
  320 px phone layout check on every page. The suite changes data, so it runs only against a local Supabase
  and stops at once if pointed at anything else (`e2e/local-db.ts`). It runs with "Confirm email" on
  (the default) or off.
- **Design checks**: `npm run lint:design` enforces the design rules and checks every text/surface colour
  pair against WCAG AA in both themes (`scripts/check-contrast.mjs`).
- **GitHub Actions** runs lint, the design linter, typecheck, unit tests and a production build on every push
  to `main` and on pull requests.

```bash
npm test                 # unit tests
# end-to-end, against a local Supabase only (needs Docker): schema from supabase/migrations,
# rebuilt before every run; the tester and demo accounts are made afresh (e2e/global-setup.ts)
npx supabase@3.6.0 start
npm run db:reset:local   # right after the first start, see below
npm run e2e              # builds against the local database and runs Playwright on :3200
                         # ("Confirm email" on, emails read from the local Mailpit;
                         #  npm run e2e -- --confirm-email=off runs it the other way)
npm run typecheck && npm run lint && npm run lint:design && npm run build
```

**A local database must not call production.** The migrations schedule two `pg_cron` jobs
(`send-reminders`, `cleanup-proofs`) that call this project's production Edge Function by its URL. On a
local database they would do that every minute (production rejects them, but they shouldn't go out at all).
`npm run db:reset:local` rebuilds the local database from `supabase/migrations`, takes those two jobs off the
local schedule and checks that no local job calls an outside address. It stops if the database isn't local.
`npm run e2e` does the same reset before every run. The first `supabase start` applies the migrations with
the schedule, so run `npm run db:reset:local` right after it.

## Deployment

Vercel deploys `main` automatically. Functions run in `fra1` (see `vercel.json`), next to the Supabase
database in Frankfurt (`eu-central-1`), so every query stays in the region. Web Analytics and Speed Insights
are switched on in the Vercel dashboard.

## External services

What the app talks to outside its own code. The privacy policy (`src/content/legal.ts`) lists the same
services for people.

| Service | What for | What it gets |
|---|---|---|
| Supabase | the database, sign-in, file storage, Edge Functions (Frankfurt, `eu-central-1`) | everything the app stores |
| Vercel | hosting (functions in `fra1`), Web Analytics and Speed Insights | requests; anonymous page views without cookies |
| Resend | the auth emails (confirm the address, a new password, a change of address), as the SMTP server in Supabase → Authentication → SMTP; it sends from `send.getdaylab.com` | the address and the message |
| Have I Been Pwned | the leaked-password check (`src/lib/pwned.ts`, Pwned Passwords range API with padding) at sign-up, when a guest saves their progress as an account and when a new password is set | the first 5 characters of the password's SHA-1, nothing about the person |
| Anthropic | the optional letter of the week (`ANTHROPIC_API_KEY`) | non-private habit names and that week's numbers, no notes, photos or email |
| The browser's push service | delivering Web Push (Google, Apple, Mozilla…) | the encrypted notification |
| Google | sign-in with Google, if enabled in Supabase | the OAuth exchange |

## Self-hosting

What you need: a [Supabase](https://supabase.com) project, a [Vercel](https://vercel.com) account (or any
host for Next.js), Node.js 22.12 or newer and the Supabase CLI (`npx supabase@3.6.0`).

1. **Point the scheduled jobs at your project.** Two migrations call the Edge Function by its URL:
   `supabase/migrations/20261124000600_schedule_reminders.sql` and
   `supabase/migrations/20261125000300_cleanup_proofs_cron.sql`. Replace
   `oypfnyzhyyyrinxwtagz.supabase.co` in both with your project's address before you apply them.
2. **Create the database.** Link the CLI to your project and apply `supabase/migrations` in order
   (`npx supabase@3.6.0 link` then `npx supabase@3.6.0 db push`, or paste them into the SQL editor). This
   creates the schema, RLS policies, functions, the cron jobs and a random cron token in Vault.
3. **Deploy the app.** The Deploy with Vercel button in the README clones the repository and asks for the two
   required variables. Set them in your host:

   | Variable | Needed | What it does |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | yes | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | The publishable key |
   | `NEXT_PUBLIC_SITE_URL` | in production | Absolute links in previews, the sitemap and robots (defaults to `http://localhost:3000`) |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | for push | The public key that step 4 prints |
   | `ANTHROPIC_API_KEY` | no | Turns on the optional letter of the week (server only) |
   | `LEGACY_HOSTS`, `SUPABASE_SECRET_KEY` | no | Only for moving the site to a new domain (`src/lib/domain-move.ts`) |

4. **Reminders** (optional). Deploy the Edge Function, then call it once with the cron token so it generates
   the VAPID keys inside Vault:

   ```bash
   npx supabase@3.6.0 functions deploy send-reminders --no-verify-jwt
   # the token: select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron_token'
   curl -X POST "https://<project-ref>.supabase.co/functions/v1/send-reminders" \
     -H "x-cron-token: <token>" -H "content-type: application/json" -d '{"action":"setup"}'
   ```

   The answer is `{"publicKey": "…"}`: put it in `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and redeploy. The push's
   contact (`VAPID_SUBJECT` in the function) is this repository's URL; change it to your own.
5. **"Start without signing up"** (optional). Enable Supabase → Authentication → Sign In / Providers →
   *Allow anonymous sign-ins*. Without it the button shows a friendly "unavailable" message.
6. **Google sign-in** (optional). Create an OAuth client (*Web application*) in Google Cloud with the redirect
   URI `https://<project-ref>.supabase.co/auth/v1/callback`, then enable Google in Supabase → Authentication
   → Sign In / Providers. The button appears on the login page by itself, with no variable or redeploy.
7. **Auth settings.** In Supabase → Authentication → URL Configuration, set the Site URL to your address and
   add `https://<your-domain>/auth/callback**` to Redirect URLs. Paste `supabase/templates/*.html` into
   Authentication → Emails so the emails look like the app's. Supabase's built-in email is only for
   testing (a few messages an hour): set an SMTP provider in Authentication → SMTP (this project uses
   Resend) with your sender name.
8. **The session cookie in the proxy.** `src/proxy.ts` runs the proxy on public pages only for signed-in
   visitors, by the name of Supabase's session cookie, which contains the project ref
   (`sb-oypfnyzhyyyrinxwtagz-auth-token`). Next.js needs it as a literal, so change it to
   `sb-<your-project-ref>-auth-token` (and the `.0` line). Without it, signed-in people still use the app,
   but a public page doesn't refresh their session and `/` doesn't send them to Today. The matcher entry
   with `type: "host"` is this project's old address for its domain move; you can delete it.

Things that are this project's own and do nothing on yours: the demo account the `demo-keep-alive` job
checks in for (it looks for the username `demo`), and the open challenge's slug `january-2027`.
