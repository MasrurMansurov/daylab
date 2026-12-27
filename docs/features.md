# Daylab features

Everything Daylab does, with its exact rules. The [README](../README.md) is the short version; how it is
built is in [architecture.md](architecture.md).

- [The research behind it](#the-research-behind-it)
- [Experiments (Lab)](#experiments-lab)
- [Daily loop](#daily-loop)
- [Streaks that forgive](#streaks-that-forgive)
- [Habit strength and how you feel](#habit-strength-and-how-you-feel)
- [Progress and insights](#progress-and-insights)
- [Try, invite, share](#try-invite-share)
- [Social](#social)
- [Reminders, installing and offline](#reminders-installing-and-offline)
- [Accounts, data and languages](#accounts-data-and-languages)
- [Free tools on the site](#free-tools-on-the-site)
- [Navigation](#navigation)

## The research behind it

Most trackers punish you for one bad day and then wonder why people quit. Daylab's features come from a
research review of retention mechanics (Duolingo, Strava, Wordle…) and habit-formation science:

| Idea | In Daylab | Why |
|---|---|---|
| Coming back should be cheap | Streak **freezes** (2 a month), **repair** a missed day, **vacation mode**, a gentle note instead of "you broke it", a "welcome back" on return | Seeing a broken streak lowers continuation; repairability softens it. Rewarding the return after a miss was the best of 54 programs in a 61k-person megastudy |
| Do it when you remember | **One-tap check-in from the notification**, app-icon badge, **mini versions** ("at least 1 page") | Friction at the moment of intent is where habits die |
| Tie habits to a moment | **If-then plans** ("After my morning coffee → read") | Implementation intentions: d = 0.65 across 94 tests |
| Comparison beats support | **Challenges** with standings and a soft stake, **pacts** (a shared streak that grows only when both check in), a **leaderboard** with ranks | In RCTs, competition and peer comparison outperform "supportive" designs |
| Show people their own patterns, honestly | **Insights** and **"How you felt"**: habits that go together, a weak weekday, mood on days with vs. without a habit, each tested against chance before it's shown | Self-monitoring works when it's specific; a pattern that's really noise teaches the wrong thing |
| Landmarks start things | **Fresh start** on a new week, month, year or the end of a break; an open **January challenge** | People begin after temporal landmarks, and put things off *until* one, so it speaks only on the day itself |
| Find out what works for you | **Experiments**: a coin picks the nights, your morning rating is the result, sealed until the end | Insights can only find patterns in what already happened; randomizing is the one way to see cause and effect for a single person |

## Experiments (Lab)

Insights find patterns in what already happened; they can't say what causes what. An experiment can, for
one person, by doing what a clinical trial does: a coin decides.

- **The January season.** [Does sleeping with your phone outside the bedroom change your morning
  energy?](https://getdaylab.com/en/lab/phone-night) 31 nights, 1–31 January 2027, joining open until
  10 January. Everyone who takes part runs the same dates.
- **Five that start any evening.** No screens in the last hour before bed, no caffeine after 2 pm, in bed
  by 23:00 (all read on morning energy); a 20-minute evening walk and three lines about the day (read on
  morning mood). Each is 28 nights from the night you join. [The catalog](https://getdaylab.com/en/lab).
- **One at a time.** Every experiment reads the same morning rating, so you can be in one at a time.
- **Randomized nights.** Nights go in blocks of two (an effect that spills into the next night stays in its
  block); half the blocks are "as usual", half "with the change". The layout comes from a seed the
  database makes when you join, a column nobody can write, so nobody picks a favourable one.
- **On Today.** Each evening Today says which night it is ("Night 9 of 28") and what to do tonight; the
  evening push says it too if reminders are on. In the morning the same card asks for the rating. Between
  midnight and 05:00 by your clock (or your later day start) it is still last night, and the morning
  rating waits until 05:00.
- **No new chore.** The result is the ordinary mood or energy rating you give the next morning, one tap.
  After a night "with the change" an optional "did it happen?" can be answered; it is shown next to the
  result and never filters it.
- **Sealed until the end.** While it runs you see how many mornings are rated, never the averages, so the
  numbers can't steer you. The January result opens on 1 February once that morning is rated, otherwise on
  2 February; a 28-night one the same way after its last night.
- **Pre-registered.** The analysis was committed before the first January night
  ([`src/lib/lab.ts`](../src/lib/lab.ts), commit `e1675c2`): mean after "with the change" nights minus
  mean after usual nights, by assignment; a randomization test that re-draws the coin flips under the same
  scheme; a 90% interval by inverting that test. A golden test (`src/lib/lab-golden.test.ts`) fails if a
  single night or digit of its results ever changes.
- **Verdicts by the smaller arm.** Fewer than 5 rated nights on a side: not enough; 5–9: too early; 10 or
  more: a verdict. Clear (the interval excludes zero), about the same (inside ±0.4) or no clear difference.
- **Honest about its reach.** Measured on simulated seasons: see the table in the
  [README](../README.md#what-keeps-the-answer-honest). A month sees large effects; the page says so, and
  that the answer is about you, not about people in general.
- **Afterwards.** Keep the habit, drop it, or run the experiment again.
- **Matched to your habits.** An insight about a habit can point to the experiment that tests the same
  thing (an evening walk, three lines a day), never a far-fetched one.

## Daily loop

- **Today**: one-tap check-ins with an optimistic interface, the last seven days on each habit to fix a past
  day, drag-and-drop ordering (mouse, touch and keyboard).
- **Flexible goals**: every day or N times a week (weekly habits keep their streaks in weeks).
- **Mini versions**: "At least: 1 page" keeps the streak on a hard day; shown lighter and upgradable to a
  full check-in.
- **Steps inside a habit**: "Morning: water → stretch → shower". All steps done is a full check-in, at least
  one is a mini one; a full check-in made any other way ticks every step.
- **If-then plans**: a "When?" for each habit with one-tap suggestions; shown on the card and used in
  reminders.
- **Starting out**: an empty Today offers six tiny habits to start with (a glass of water, a minute of
  stretching, one page, five squats, three deep breaths, one line about the day) or your own.
- **Notes** on check-ins, an archive with restore and undo.

## Streaks that forgive

- **Freezes**: a single missed day doesn't break a daily streak, up to 2 times a month per habit (two misses
  in a row still do). Derived from the check-ins, nothing stored.
- **Streak repair**: once a month per habit, a day missed yesterday or the day before; offered only when it
  revives a 3+ day streak.
- **Vacation mode**: up to 30 days. Streaks are bridged (daily and weekly), reminders and pact nudges stay
  quiet. No retroactive pauses.
- **Comebacks**: a check-in on a daily habit after a missed day is a comeback, counted and welcomed rather
  than met with a broken streak.

## Habit strength and how you feel

- **Habit strength**: once a week, right after a check-in, one question: "How automatic does it feel now?"
  (1–5, a simplified SRBAI). Strength = 60% how automatic + 40% consistency over 4 weeks, with a weekly
  chart on the habit page.
- **Graduation at 66 days**: when a habit is 66+ days old, the last two checks are 4+ and 80%+ of the goal
  was met for 4 weeks, it can graduate to **On autopilot**: still trackable, but no longer "due" and never
  reminded (Lally et al., 2010: a median of 66 days to automaticity).
- **Mood and energy** in one tap each on Today.
- **"How you felt"** on each habit page: your mood and energy on days with the habit vs. without it, the
  same day or the next day, drawn as two dots on the 1–5 scale. An honest n-of-1 comparison: compared within
  each weekday (so "I run on Saturdays and Saturdays are nicer" doesn't count), a verdict only from 14+ days
  on each side with a 90% block-bootstrap interval and Cliff's δ, "about the same" when it is, and a plain
  note that this isn't cause and effect.
- **Letter of the week** (optional): a short, specific note about your week written by Claude
  (`claude-opus-5-5`, low effort, with a fallback if the request is declined, cached system prompt) from
  aggregated numbers only: habit names, counts, streaks, patterns, mood averages. No notes, photos or email.
  One per week, stored; the card appears only when `ANTHROPIC_API_KEY` is set.

## Progress and insights

- **Weekly review**: this week vs. the same days of last week, an 8-week trend, the habit on a roll and the
  one falling behind.
- **Insights** from the last 12 weeks: habits that go together ("on days you run, you read 85% vs 40%"), a
  habit's weak weekday, the habit that goes with how you feel, your "never miss twice" recovery rate, and a
  nudge to add a plan to a struggling habit. Each says plainly that it is a coincidence, not a cause.
- **Honest by test, not by hope.** Every link between habits, weekdays and mood is checked with a
  permutation test (shuffling within weekdays, so the calendar can't fake a link) and the
  Benjamini–Yekutieli correction across everything tried. Permanent tests run each insight on simulated
  people with *no* real pattern: it may fire for at most 5% of them (habit pairs and weak weekdays measured
  0–3%), and it must still find a real one.
- **Fresh start**: on a landmark (1 January, the 1st of a month, the day after a break, a Monday) Today lists
  the habits that went quiet, each with "Today" (and its mini version) or "Let go" (archive, with undo).
  Present tense, only on the day itself, Mondays at most every two weeks, nothing if nothing went quiet.
- **Activity**: a 26-week heatmap, a 30-day chart, a 12-month heatmap per habit, and achievements
  ("N of M unlocked").

## Try, invite, share

- **Try without signing up**: "Start without signing up" asks for one first habit and opens Today; the demo
  page opens a guest with two months of sample habits. Both are temporary guests (Supabase anonymous
  sign-in). "Save progress" turns a guest into an account and keeps what they did; a guest stays private and
  can't reach other people. Unsaved guests are deleted after 7 days without activity (a check-in, an undo, a
  new habit), and at the latest after 60 days.
- **Invite links**: "Invite a friend" makes a personal link (optionally with one habit). The page shows who
  invites and to which habit, with a link preview for Telegram, WhatsApp and X; after sign-up you follow each
  other and a pact proposal is waiting.
- **Year in review**: story-style screens (check-ins, best streak, favourite habit, best month and weekday,
  comebacks, your year in pixels) ending with a personality label: *Marathoner*, *Comeback kid*, *Early
  bird*… Shared as a 9:16 image with numbers only, never habit names. Newcomers get "your first N days".
- **First-party analytics**: where people come from (UTM or referrer, first touch), a few in-app events
  (an invite sent, an experiment joined) kept with the account and deleted with it, and first-week facts of
  guests who left, kept without anything that identifies them. Growth funnels in SQL. No third-party
  trackers.

## Social

Friends, pacts and challenges live in Profile.

- **Find people** by name or @username and follow public profiles; a 7-day feed of their check-ins with a
  **high five** on each, and a gentle **nudge** (once a day) for a friend who hasn't checked in yet.
- **Shared streaks**: with every mutual friend, a light streak that grows on days you both check in any
  non-private habit. No setup and no photos.
- **Pacts**: invite someone you follow. Each commits one habit, the duo streak grows only on days you *both*
  check in, and your partner gets a push ("your turn" / "you both did it").
- **Proof and a shared moment**: attach a photo or a note to a pact check-in. Your partner's proof for the day
  **unlocks only after you've checked in yourself**, enforced by row level security on the table and on the
  private Storage bucket. Photos are compressed in the browser and kept for 30 days.
- **Challenges**: a 7, 14 or 30-day duel or group of 2–6 people you follow. Everyone commits a habit, one point
  per day, live standings, an optional soft stake ("loser buys coffee"), results and a rematch.
- **Open challenge "January: never miss twice"** at [`/c/january-2027`](https://getdaylab.com/en/c/january-2027):
  one public link, anyone with an account joins with one of their daily habits. The rule is the product's
  own: a missed day happens, two in a row is what counts (vacation and repaired days aren't misses). The
  board shows a place, a day count and a name only for public profiles, never which habit someone picked.
  Owned by nobody, so no deleted account can take it with it.
- **Leaderboard** of the last 30 days at `/leaderboard` (score = check-ins + 2 × active days, public profiles
  only), with ranks from Newcomer to Legend.
- **Share cards**: a 1080×1080 PNG for the week, the month or "My year in habits", shared through the Web
  Share API, downloaded, or copied as a Wordle-style emoji grid.
- **Profile look**: a banner (8 deep colours with a strip of activity cells, or your own image), an accent
  colour, an avatar ring, status and pronouns, a showcase of up to 3 earned badges, a pinned habit with its
  streak, and up to 3 links, edited with a live preview. Checked in Postgres: preset keys only, https links
  only, badges you've actually earned, a pinned habit that's yours.
- **Surprise rewards**: now and then, right after a check-in, a new banner or accent turns up. Never announced
  in advance: no locked tiles, no countdown. The database decides (7+ days of check-ins, at most one every
  3 weeks, one fixed draw per person and day so re-tapping can't re-roll it) and a trigger lets you pick only
  what you have.
- **Invite gifts**: when someone joins through your link, you both get a spare streak repair.
- **Public profile** at `/u/<username>` (opt-in) with a generated link preview.

## Reminders, installing and offline

- **Daily reminder** at your time (Web Push), only if something is still due; it leads with the streak at risk
  and uses your if-then plan.
- **Per-habit reminders**: give a habit its own time ("Workout" at 07:00, "Read" at 22:00). It gets a separate
  push then, only if it's still undone, and is left out of the daily one. The time is stored owner-only
  (`habit_reminders`), not on the publicly readable habit.
- **Experiment nights**: during an experiment the evening push says which night it is.
- **One-tap check-in from the notification** (Chrome, Edge, Android, Firefox; elsewhere a tap opens the right
  habit) and an app-icon badge with the habits left.
- **A chime in an open tab**: a web page can't attach a sound to a system notification, so an open Daylab tab
  plays its own short chime when a reminder arrives (per device, on by default).
- **Installable** from the browser on a phone or a computer. **Offline**: pages open without a connection,
  check-ins are queued on the device and synced later.

## Accounts, data and languages

- Email and password, or **Google** sign-in (any provider enabled in Supabase shows up automatically). New
  passwords are checked against known leaks (HaveIBeenPwned's range API: only the first 5 characters of the
  hash leave the server). Readable usernames generated from the Google name, Cyrillic transliterated.
- **Export** everything to CSV, or every change to a check-in as JSON in an open format
  ([`daylab.checkins/v0`](export-format.md)); **delete the account** in Settings (it cascades through every
  table, avatar files included).
- **English and Russian**: `/en/…` and `/ru/…`, proper Russian plurals, localized dates, validation messages
  and push texts. The language is in Settings (and in the sidebar on wider screens).
- Light and dark themes, privacy policy and terms, Vercel Web Analytics and Speed Insights.

## Free tools on the site

- **Habit templates** at [`/templates`](https://getdaylab.com/en/templates): nine habits, each with a short
  guide.
- **A printable habit tracker** at [`/habit-tracker-printable`](https://getdaylab.com/en/habit-tracker-printable):
  your habits on an A4 sheet.
- **Year in pixels** at [`/year-in-pixels`](https://getdaylab.com/en/year-in-pixels).
- **The demo** at [`/demo`](https://getdaylab.com/en/demo): two months of sample data, no sign-up.

## Navigation

One frame for the whole site, with no top bar: a sidebar from 768 px (it folds to icons from 1024 px,
remembered on the device), a tab bar on phones. Signed in: Today · Experiments · Progress · Profile on every
page; a visitor: Home · Experiments · Demo · Templates. The rules are in the
[design system](design-system.md#layout).
