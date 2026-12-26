<p align="center">
  <img src="public/brand/mark.svg" width="72" alt="Daylab logo" />
</p>

<h1 align="center">Daylab</h1>

<p align="center">Habits, honestly.</p>

<p align="center">
  <b>A habit tracker built around how habits actually stick</b> — forgiving streaks, if-then plans,<br/>
  shared streaks with friends and insights mined from your own history.
</p>

<p align="center">
  <a href="https://github.com/MasrurMansurov/daylab/actions/workflows/ci.yml"><img src="https://github.com/MasrurMansurov/daylab/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://streakly-pied-six.vercel.app"><b>Live app</b></a> ·
  <a href="https://streakly-pied-six.vercel.app/en/u/demo">Demo profile</a> ·
  <a href="https://streakly-pied-six.vercel.app/en/leaderboard">Leaderboard</a>
</p>

<p align="center">
  <a href="https://streakly-pied-six.vercel.app/en"><b>▶ Try it without signing up</b></a> — two months of sample habits, no email needed.
</p>

<p align="center">
  <b>January 2027:</b> <a href="https://streakly-pied-six.vercel.app/en/lab/phone-night">a month-long experiment on yourself</a> — does a phone that sleeps outside the bedroom change your morning energy?
</p>

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FMasrurMansurov%2Fdaylab&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY&envDescription=Your%20Supabase%20project%20URL%20and%20publishable%20key&envLink=https%3A%2F%2Fgithub.com%2FMasrurMansurov%2Fdaylab%23getting-started&project-name=daylab&repository-name=daylab"><img src="https://vercel.com/button" alt="Deploy with Vercel" /></a>
</p>

<p align="center">
  <img src="docs/screenshots/checkin.gif" alt="Checking off a habit: today's cell fills and the streak grows from 8 to 9 days" width="72%" />
</p>

<p align="center">
  <img src="docs/screenshots/dashboard-light.png" alt="Today screen (light)" width="49%" />
  <img src="docs/screenshots/dashboard-dark.png" alt="Today screen (dark)" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshots/progress.png" alt="Progress: weekly review, insights, activity, achievements" width="59%" />
  <img src="docs/screenshots/mobile.png" alt="Phone layout with the tab bar" width="20%" />
</p>
<p align="center">
  <img src="docs/screenshots/share-card.png" alt="Shareable monthly card" width="32%" />
  <img src="docs/screenshots/leaderboard.png" alt="Leaderboard with ranks" width="32%" />
  <img src="docs/screenshots/public-profile.png" alt="Public profile" width="32%" />
</p>
<p align="center">
  <img src="docs/screenshots/wrapped.png" alt="Year in review: your type" width="24%" />
  <img src="docs/screenshots/invite.png" alt="An invite link for someone without an account" width="36%" />
</p>

---

## Contents

- [Why Daylab is different](#why-daylab-is-different)
- [Lab: experiments on yourself](#lab-experiments-on-yourself)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Security & privacy](#security--privacy)
- [Testing & CI](#testing--ci)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [License & credits](#license--credits)

## Why Daylab is different

Most trackers punish you for one bad day and then wonder why people quit. Daylab's features come from a
research review of retention mechanics (Duolingo, Strava, Wordle…) and habit-formation science:

| Idea | In Daylab | Why |
|---|---|---|
| Coming back should be cheap | Streak **freezes** (2/month), **repair** a missed day, **vacation mode**, a gentle note instead of "you broke it", a "welcome back" on return | Seeing a broken streak lowers continuation; repairability softens it. Rewarding the return after a miss was the best of 54 programs in a 61k-person megastudy |
| Do it when you remember | **One-tap check-in from the notification**, app-icon badge, **mini versions** ("at least 1 page") | Friction at the moment of intent is where habits die |
| Tie habits to a moment | **If-then plans** ("After my morning coffee → read") | Implementation intentions: d = 0.65 across 94 tests |
| Comparison beats support | **Challenges** with standings and a soft stake, **pacts** (a shared streak that grows only when both check in), a **leaderboard** with ranks | In RCTs, competition and peer comparison outperform "supportive" designs |
| Show people their own patterns — honestly | **Insights** and **"How you felt"**: habits that go together, a weak weekday, mood on days with vs. without a habit — each tested against chance before it's shown | Self-monitoring works when it's specific; a pattern that's really noise teaches the wrong thing |
| Landmarks start things | **Fresh start** on a new week, month, year or the end of a break; an open **January challenge** | People begin after temporal landmarks — and put things off *until* one, so it speaks only on the day itself |

## Lab: experiments on yourself

Insights find patterns in what already happened; they can't say what causes what. Lab can, for one
person, by doing what a clinical trial does: a coin decides.

The first experiment runs in January 2027: **[does sleeping with your phone outside the bedroom change your morning energy?](https://streakly-pied-six.vercel.app/en/lab/phone-night)**

<p align="center">
  <img src="docs/screenshots/lab.png" alt="The January experiment page: the question, how it works, two kinds of nights" width="72%" />
</p>

- **Randomized nights.** 31 nights in pairs, half "as usual", half "phone outside the bedroom". The layout comes from a seed the database makes when you join, so nobody picks a favourable one. Today tells you each evening, and so does the evening push if reminders are on.
- **No new chore.** The result is the energy rating you give the next morning (one tap on Today).
- **Sealed until the end.** While it runs you see how many mornings are rated, never the averages, so the numbers can't steer you. The envelope opens on 1 February once that morning is rated, otherwise on 2 February.
- **Pre-registered.** The analysis was committed before the first night ([`src/lib/lab.ts`](src/lib/lab.ts), commit `e1675c2`): mean energy after "phone outside" nights minus after usual nights, by assignment; a randomization test that re-draws the coin flips under the same scheme; a 90% interval by test inversion. The optional "did it happen?" taps are shown beside the result and never filter it.
- **Honest about its reach.** On 300 simulated seasons it reports a false difference 6% of the time, finds a real +1 point 89% of the time and +0.5 only 41%. A month sees large effects; the page says so, and that the answer is about you, not about people in general.

Five more questions run any time ([the catalog](https://streakly-pied-six.vercel.app/en/lab)): no screens in the last hour before bed, no caffeine after 2 pm, in bed by 23:00 (energy); a 20-minute evening walk, three lines about the day (mood). Each is 28 nights from the night you join, one experiment at a time, and ends with keep / drop / run it again. Measured on simulated 28-night seasons: no effect → a false "clear" 3% of the time; +1 point found 82%.

Next: results you can share, and protocols anyone can write and fork. See [the plan](docs/growth-plan.md).

## Features

### Daily loop
- **Today screen** — one-tap check-ins with optimistic UI, a 7-day strip to fix past days, drag-and-drop ordering (mouse, touch, keyboard).
- **Flexible goals** — every day or N× per week (weekly habits keep streaks in weeks).
- **Mini versions** — "At least: 1 page" keeps the streak on a hard day; shown lighter and upgradable to a full check-in.
- **If-then plans** — a "When?" for each habit with one-tap suggestions; shown on the card and used in reminders.
- **Starter templates** — 8 ready-made habits (with plans and mini versions) on an empty dashboard.
- **Notes** on check-ins, an archive with restore and undo.

### Streaks that forgive
- **Freezes** — a single missed day doesn't break a daily streak, up to 2× a month per habit (two misses in a row still do). Derived from the check-ins, nothing stored.
- **Streak repair** — once a month per habit, a day missed yesterday or the day before; offered only when it revives a 3+ day streak.
- **Vacation mode** — up to 30 days: streaks are bridged (daily and weekly), reminders and pact nudges stay quiet. No retroactive pauses.

### Habit strength & how you feel
- **Habit strength** — once a week, right after a check-in, one question: "How automatic does it feel now?" (1–5, a simplified SRBAI). Strength = 60% how automatic + 40% consistency over 4 weeks, with a weekly chart on the habit page.
- **Graduation at 66 days** — when a habit is 66+ days old, the last two checks are 4+ and 80%+ of the goal was met for 4 weeks, it can graduate to **On autopilot**: still trackable, but no longer "due" and never reminded (Lally et al., 2010: a median of 66 days to automaticity).
- **AI letter of the week** (optional) — a short, specific note about your week written by Claude (`claude-opus-5-5`, low effort, server-side refusal fallback, cached system prompt) from aggregated numbers only (habit names, counts, streaks, patterns, mood averages — no notes, photos or email). One per week, stored; the card appears only when `ANTHROPIC_API_KEY` is set.
- **Mood & energy** in one tap each on the Today screen.
- **"How you felt"** on each habit page — your mood and energy on days with the habit vs. without it, same day or the next day, drawn as two dots on the 1–5 scale. It's an honest n-of-1 comparison: compared within each weekday (so "I run on Saturdays and Saturdays are nicer" doesn't count), a verdict only from 14+ days on each side with a 90% block-bootstrap interval and Cliff's δ, "about the same" when it is, and a plain note that this isn't cause and effect.

### Progress & insights
- **Weekly review** — this week vs. the same days of last week, an 8-week trend, the habit on a roll and the one falling behind.
- **Insights** from the last 12 weeks — habits that go together ("on days you run, you read 85% vs 40%"), a habit's weak weekday, the habit that goes with how you feel, your "never miss twice" recovery rate, and a nudge to add a plan to a struggling habit.
- **Honest by test, not by hope.** Every link between habits, weekdays and mood is checked with a permutation test (shuffling within weekdays, so the calendar can't fake a link) and the Benjamini–Yekutieli correction across everything tried. Permanent tests run each insight on simulated people with *no* real pattern: it may fire for at most 5% of them (habit pairs and weak weekdays measured 0–3%), and it must still find a real one.
- **Fresh start** — on a landmark (1 January, the 1st of a month, the day after a break, a Monday) Today lists the habits that went quiet, each with "Today" (and its mini version) or "Let go" (archive, with undo). Present tense, only on the day itself, Mondays at most every two weeks, nothing if nothing went quiet.
- **Activity heatmap** (26 weeks), a 30-day chart, a 12-month heatmap per habit, **achievements** drawn as CSS medals.

### Try, invite, share
- **Try without signing up** — one tap on the landing page starts a temporary guest (Supabase anonymous sign-in) with two months of sample habits. "Save progress" turns it into an account and keeps what you did; a guest stays private and can't reach other people. Unsaved guests are deleted after 7 days without activity (a check-in, an undo, a new habit), and at the latest after 60 days.
- **Invite links** — "Invite a friend" makes a personal link (optionally with one habit). The page shows who invites and to which habit, with a link preview for Telegram / WhatsApp / X; after sign-up you follow each other and a pact proposal is waiting.
- **Year in review** — story-style screens (check-ins, best streak, favorite habit, best month and weekday, comebacks, your year in pixels) ending with a personality label — *Marathoner*, *Comeback kid*, *Early bird*… Shared as a 9:16 image with numbers only, never habit names. Newcomers get "your first N days".
- **First-party analytics** — where people come from (UTM / referrer, first touch) and a growth funnel in SQL: sign-ups → activated → week-2 retention → invited / shared. No third-party trackers.

### Social
- **Find people** by name or @username and follow public profiles; a 7-day feed of their check-ins with a **high five** on each, and a gentle **nudge** (once a day) for a friend who hasn't checked in yet.
- **Shared streaks** — with every mutual friend, a light streak that grows on days you both check in any non-private habit, no setup and no photos.
- **Pacts** — invite someone you follow: each commits one habit, the duo streak grows only on days you *both* check in, and your partner gets a push ("your turn" / "you both did it").
- **Proof & a shared moment** — attach a photo or a note to a pact check-in. Your partner's proof for the day **unlocks only after you've checked in yourself** (BeReal-style), enforced by RLS on the table and on the private Storage bucket. Photos are compressed in the browser and kept for 30 days.
- **Challenges** — a 7/14/30-day duel or group of 2–6 people you follow: everyone commits a habit, one point per day, live standings, an optional soft stake ("loser buys coffee"), results and a rematch.
- **Open challenge "January: never miss twice"** at `/c/january-2027` — one public link, anyone with an account joins with one of their daily habits. The rule is the product's own: a missed day happens, two in a row is what counts (vacation and repaired days aren't misses). The board shows a place, a day count and a name only for public profiles — never which habit someone picked. Owned by nobody, so no deleted account can take it with it.
- **Leaderboard** of the last 30 days (score = check-ins + 2 × active days) with ranks from Newcomer to Legend.
- **Share cards** — a 1080×1080 PNG for the week, month or "My year in habits", shared via the Web Share API, downloaded, or copied as a Wordle-style emoji grid.
- **Profile look** — a banner (8 deep colors with a strip of activity cells, or your own image), an accent colour, an avatar ring, status and pronouns, a showcase of up to 3 earned badges, a pinned habit with its streak, and up to 3 links — edited with a live preview. Checked in Postgres: preset keys only, https links only, badges you've actually earned, a pinned habit that's yours.
- **Surprise rewards** — now and then, right after a check-in, a new banner or accent turns up. Never announced in advance: no locked tiles, no countdown. The database decides (7+ days of check-ins, at most one every 3 weeks, one fixed draw per person and day so re-tapping can't re-roll it) and a trigger lets you pick only what you have.
- **Invite gifts** — when someone joins through your link, you both get a spare streak repair.
- **Public profile** at `/u/<username>` (opt-in) with a generated link preview.

### Reminders, PWA & offline
- **Daily reminder** at your time (Web Push) — only if something is still due; leads with the streak at risk and uses your if-then plan.
- **Per-habit reminders** — give a habit its own time ("Workout" at 07:00, "Read" at 22:00): it gets a separate push then, only if it's still undone, and is left out of the daily one. The time is stored owner-only (`habit_reminders`), not on the publicly readable habit.
- **One-tap check-in from the notification** (Chrome/Edge/Android/Firefox; elsewhere a tap opens the right habit) and an app-icon badge with habits left.
- **Installable PWA** with a phone tab bar; **offline**: pages open without a connection, check-ins are queued on the device and synced later.

### Accounts, data & languages
- Email + password or **Google** sign-in (any provider enabled in Supabase shows up automatically); readable usernames generated from the Google name, Cyrillic transliterated.
- **Export** everything to CSV, or every change to a check-in as JSON in an open format ([`daylab.checkins/v0`](docs/export-format.md)); **delete the account** (cascades through every table, avatar files included).
- **English & Russian** — `/en/…` and `/ru/…`, proper Russian plurals, localized dates, validation messages and push texts.
- Privacy policy and terms pages, light/dark themes, Vercel Analytics & Speed Insights.

## Tech stack

| | |
|---|---|
| Framework | **Next.js 16** — App Router, Server Actions, Cache Components (`"use cache"`, `cacheTag`/`updateTag`), Partial Prefetching, `proxy.ts`, `next/og` |
| Language | TypeScript (strict) |
| UI | Tailwind CSS v4, shadcn/ui on Base UI, lucide-react, dnd-kit, sonner, next-themes; charts in plain CSS; fonts Unbounded + Onest |
| Forms | react-hook-form + zod — the same schemas validate on the client and in Server Actions |
| Backend | **Supabase** — Postgres with Row Level Security, Auth (email + Google), Storage, Edge Functions (Deno), `pg_cron`, `pg_net`, Vault |
| Push | Web Push (VAPID) from an Edge Function; a service worker for notifications, actions and offline |
| Tests | Vitest (unit) + Playwright (e2e on desktop and a phone profile) |
| CI/CD | GitHub Actions (lint, typecheck, unit tests, build) · Vercel (auto-deploy from `main`, functions in `fra1` next to the database) |

## Architecture

```
src/
├── proxy.ts                    # locale redirect, auth guard + session refresh — only where needed
├── app/
│   ├── [locale]/               # every page lives under /en or /ru
│   │   ├── page.tsx            # landing (static)
│   │   ├── (app)/              # signed-in area: dashboard (Today), progress, friends,
│   │   │                       #   habits/[id], archive, settings
│   │   ├── leaderboard/        # public, cached
│   │   ├── u/[username]/       # public profile + generated OG image
│   │   ├── i/[code]/           # invite link page + its link preview
│   │   ├── c/[slug]/           # open challenge (public board, join with a daily habit)
│   │   ├── login/ privacy/ terms/
│   ├── actions/                # Server Actions — each re-checks the session, validates with zod
│   ├── api/checkin/            # one-tap check-in for notification buttons (same-origin only)
│   ├── api/share-card/         # PNG / emoji text share card (next/og)
│   ├── api/wrapped-card/       # 9:16 year-in-review story image
│   └── auth/callback/          # email confirmation & OAuth → session
├── components/                 # app nav + tab bar, heatmap, medals, dialogs, shadcn/ui
├── i18n/                       # typed dictionaries (en, ru), plurals, server/client helpers
└── lib/
    ├── data.ts                 # data access layer (server-only)
    ├── streaks.ts              # streaks, freezes, repairs, vacation bridges   ┐
    ├── insights.ts review.ts   # patterns, weekly review                       │ pure,
    ├── stats.ts feeling-compare.ts  # permutation tests, BY, bootstrap, n-of-1 │
    ├── fresh-start.ts open-challenge.ts                                        │
    ├── pacts.ts share.ts       # duo streaks, share-card summaries              │ unit-tested
    ├── ranks.ts offline-queue.ts csv.ts dates.ts …                             ┘
    └── supabase/               # server, browser, proxy and public clients + generated types
supabase/
├── migrations/                 # schema, RLS policies, functions, triggers, cron (49 migrations)
└── functions/send-reminders/   # Web Push: daily reminders, pact nudges, test pushes
public/sw.js                    # service worker: push, notification actions, offline cache
```

### Data model

```
auth.users ─1:1─ profiles (username, display_name, bio, avatar_url, is_public,
                           banner, banner_url, accent, avatar_frame, status, pronouns,
                           links[], showcase[], featured_habit_id)
                   ├─1:n─ habits (name, color, target_per_week, cue, mini_label, position, archived_at)
                   │        ├─1:n─ habit_logs   (log_date, is_mini)        unique(habit_id, log_date)
                   │        │        └─1:1─ habit_notes (note)
                   │        └─1:n─ habit_repairs (day)                     one per habit per month
                   ├─1:n─ pauses (start_date, end_date)                    vacation mode, ≤ 30 days
                   ├─n:m─ follows (follower_id, following_id)
                   ├─n:m─ pacts (inviter/invitee + their habits, status)  one per pair
                   │        └─1:n─ pact_proofs (day, note, photo_path)      partner sees after own check-in
                   ├─n:m─ challenges ─ challenge_members (habit, status)   2–6 people, stake, dates
                   │        (is_public + slug: open challenges, no owner, a public board)
                   ├─1:n─ cheers (high fives, nudges)  ·  streak_gifts (invite gifts)
                   ├─1:n─ profile_rewards (banner:… / accent:…, given_on)  surprise rewards
                   ├─1:n─ habit_strength (week_start, score 1–5)  ·  habits.graduated_at
                   ├─1:n─ daily_moods (day, mood, energy)
                   ├─1:1─ reminder_settings (time, timezone, locale, enabled)
                   ├─1:n─ habit_reminders (own time per habit, owner-only)
                   ├─1:n─ push_subscriptions (endpoint, keys)
                   ├─1:n─ invites (code, optional habit, uses)          personal invite links
                   └─1:1─ user_attribution (source, ref, landing)  ·  events (growth funnel)
```

### How some of it works
- **Streaks are pure functions.** Freezes, repairs and vacation days are "bridges" that keep a run alive without counting as check-ins. The same code runs on the dashboard, habit page, public profile and share cards.
- **Caching.** Public profiles and the leaderboard are fetched with a cookie-less client inside `"use cache"` and invalidated with `updateTag` when the owner changes data. Signed-in pages render at request time behind `<Suspense>`; guests get public pages straight from the CDN — the proxy doesn't even run for them.
- **Reminders.** `pg_cron` calls the `send-reminders` Edge Function every minute with a token from Vault. It finds users whose local reminder time just passed, claims the day atomically (no double sends), builds the message (streak at risk → if-then plan → list) and sends Web Push with a one-tap action. Habits with their own time are handled the same way, one push per habit, claimed per habit per day. VAPID keys are generated inside the database and never leave Vault.
- **One-tap check-in.** The notification action is handled by the service worker, which calls `POST /api/checkin` with the user's cookies; the route accepts same-origin requests only, marks today in the user's timezone, refreshes the public profile cache and nudges a pact partner via `after()`.
- **Offline.** Static assets are cache-first, pages network-first with the last good copy as a fallback. Check-ins made offline go to a device queue (last toggle per habit/day wins) and are replayed in order when the browser is back online.
- **Share cards** are rendered with `next/og` (Satori) using the brand fonts with separate Latin and Cyrillic subsets.

## Security & privacy

Security is enforced in Postgres, not in the UI:
- **RLS on every table.** Owners have full access; anyone may *read* rows of profiles that opted into `is_public`. A trigger checks that a log belongs to a habit of the same user.
- **Column-level grants** where an update must be narrow (e.g. only the invitee can accept a pact; logs can only switch mini ↔ full; pauses can only end earlier — enforced by a trigger, so vacation can't cover the past).
- **`security definer` only when needed, and minimal:** `my_pacts()` and `my_challenges()` reveal other members' dates only for the one habit they committed, only to fellow members; `public_challenge_board()` gives strangers a place, a day count and a public name — never a habit or a date; `grant_surprise()` is the only way a reward is written; `follow_counts()` returns two numbers; `delete_my_account()` deletes only `auth.uid()`. Aggregates like `leaderboard()` and `achievement_stats()` are `security invoker`, so RLS applies.
- **Inputs that reach PostgREST filters are validated** (UUIDs) or reduced to a safe character set (people search).
- **Secrets** (VAPID keys, the cron token) live in Supabase Vault; nothing sensitive is in env vars or the repo.
- **Demo guests** (anonymous sign-in) are held back by *restrictive* RLS policies — no follows, invites, pacts, challenges, uploads, push or AI letters, no public profile — and the same checks inside the `security definer` functions they could reach.
- Usernames are generated from the OAuth name, never from the email. Data export and account deletion are one click in Settings.

## Testing & CI

- **190 unit tests** (Vitest) for the pure logic: streaks, freezes, repairs, vacation bridges, comebacks, insights (including the no-pattern simulations), the feeling comparison, fresh starts, the open challenge, the Lab analysis (calibrated on simulated seasons) and its push copy, weekly review, duo streaks, ranks, share summaries, year in review, attribution, the offline queue, CSV — plus TS ↔ SQL parity of the streak rules and of every list the database checks (badges, profile presets, rewards, growth events).
- **118 end-to-end runs** (Playwright) against a real build — two-user pacts and high fives, the open challenge, data isolation, offline check-ins, the notification check-in endpoint, vacation mode, invite links, the no-sign-up demo, accessibility (axe, WCAG 2.2 AA, both themes) and a 320px phone layout check on every page. The suite changes data, so it runs only against a local Supabase and stops at once if pointed at anything else (`e2e/local-db.ts`).
- **GitHub Actions** runs lint, typecheck, unit tests and a production build on every push.

```bash
npm test                 # unit tests
# end-to-end, against a local Supabase only (needs Docker): schema from supabase/migrations,
# rebuilt before every run; the tester and demo accounts are made afresh (e2e/global-setup.ts)
npx supabase@3.6.0 start
npm run db:reset:local   # right after the first start, see below
npm run e2e              # builds against the local database and runs Playwright on :3200
                         # ("Confirm email" on, emails read from the local Mailpit;
                         #  npm run e2e -- --confirm-email=off runs it the old way)
npm run typecheck && npm run lint && npm run build
```

**A local database must not call production.** The migrations schedule two `pg_cron` jobs (`send-reminders`, `cleanup-proofs`) that call this project's production Edge Function by its URL. On a local database they would do that every minute (production rejects them, but they shouldn't go out at all). `npm run db:reset:local` rebuilds the local database from `supabase/migrations`, takes those two jobs off the local schedule and checks that no local job calls an outside address. It stops if the database isn't local. `npm run e2e` does the same reset before every run. The first `supabase start` applies the migrations with the schedule, so run `npm run db:reset:local` right after it.

## Getting started

**Requirements:** Node.js 22+ (CI uses 24), a [Supabase](https://supabase.com) project.

```bash
git clone https://github.com/MasrurMansurov/daylab.git
cd daylab
npm install
cp .env.example .env.local   # NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

1. **Database** — apply `supabase/migrations` in order (`supabase db push`, or paste them into the SQL editor). This creates the schema, RLS policies, functions and the cron job.
2. **Reminders** (optional) — the migrations already create the cron job and a random cron token in Vault. Deploy the Edge Function, then call it once with `{"action":"setup"}` (and the `x-cron-token` header) so it generates the VAPID keys inside Vault:
   ```bash
   supabase functions deploy send-reminders --no-verify-jwt
   ```
   If you fork, change the project URL in `20261124000600_schedule_reminders.sql` and `20261125000300_cleanup_proofs_cron.sql` (both call the function by its URL), and `SITE_URL` in the function.
3. **"Try without signing up"** (optional) — enable Supabase → Authentication → Sign In / Providers → *Allow anonymous sign-ins*. Without it the button shows a friendly "unavailable" message.
4. **Google sign-in** (optional) — create an OAuth client (*Web application*) in Google Cloud with the redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`, then enable Google in Supabase → Authentication → Sign In / Providers. The button appears on the login page automatically — no env var or redeploy. Add your site's `/auth/callback` to Supabase → URL Configuration → Redirect URLs.

| Env var | |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable (anon) key |
| `NEXT_PUBLIC_SITE_URL` | optional — absolute URLs for OG images, sitemap, robots |
| `ANTHROPIC_API_KEY` | optional — enables the AI letter of the week (server-side only) |

## Deployment

The **Deploy with Vercel** button at the top clones the repo and asks for the two Supabase env vars; apply the migrations to your Supabase project as described above.

Vercel deploys `main` automatically. Functions run in `fra1` (see `vercel.json`) next to the Supabase database in Frankfurt — every query stays in-region. Set the env vars above in the Vercel project; enable Web Analytics and Speed Insights in the dashboard if you want them.

## Roadmap

Done in the latest rounds: **Lab** with its first pre-registered experiment and an evening push for it, an append-only log of every check-in change with an open JSON export, honest insights (tested against chance) and "How you felt" on every habit, high fives and nudges, shared streaks with friends, invite gifts, an open January challenge, fresh-start prompts on landmarks, surprise profile rewards — on top of a no-sign-up demo, invite links, the year in review, per-habit reminders, private habits, comeback bonuses, one-tap check-ins from notifications, mini versions, streak repair & vacation mode, if-then plans, challenges and pacts.

Next:
- [ ] Squads of 5–6 with a weekly comparison
- [ ] A voluntary "points at stake" mode: lose them if you miss two days in a row
- [ ] Lab: shareable results; open protocols anyone can write and fork
- [ ] A **Telegram bot** for check-ins

## License & credits

[MIT](LICENSE) © 2026 Masrur Mansurov. The Daylab name and logo identify this project.

Fonts: [Unbounded](https://github.com/googlefonts/unbounded) and [Onest](https://github.com/simpals/onest), SIL Open Font License 1.1 (see `src/assets/fonts`). Icons: [Lucide](https://lucide.dev) (ISC).
