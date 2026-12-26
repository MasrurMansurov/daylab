# The redesign: what moved, what changed in tests, how to release

Branch `redesign`. Released as soon as it's ready — target 29 December 2026, before the January
experiment starts on 1 January — on the founder's "yes". The founder pushes.

## Every feature: where it was, where it is now

| Feature | Before | Now |
|---|---|---|
| Check in today | Today, the habit card | Today, the habit row (a 44 px square, 48 px target); the habit's page, "Today" block |
| Fix a past day (the week) | the card's week strip | the row's week strip (inline on desktop) |
| Undo a check-in | tap again / the toast | the same |
| Mini version | a chip on the card | the row's "…" menu; the habit's page |
| Steps | a checklist on the card | the habit's page ("Today" block); Today's check-in still ticks them all |
| Note on a check-in | a button / the "…" menu | the "…" menu; notes listed on the habit's page |
| Edit, archive, delete | the "…" menu | the "…" menu (delete: crimson, icon and word, never filled) |
| Reorder habits | drag handle | drag handle on desktop; "Move up / Move down" in the "…" menu (phones have no handle) |
| Repair a streak | a notice on the card | one line on Today linking to the habit's page, where the button is |
| "How automatic is it?" | on the card after a check-in | the habit's page |
| Move to autopilot / undo | a notice on the card / the menu | the habit's page; undo also in the "…" menu |
| Autopilot list | Today | Today |
| Freezes this month | the card's meta line | the week strip (a sign), "missed yesterday, streak kept" in the line, the count on the habit's page |
| Record (best streak) | the card's meta line | the habit's page summary; Progress |
| If-then plan, reminder time | the card's meta line | the habit's page |
| Summary: best streak, 30 days, check-ins | Today | Progress |
| Share a progress card | Today | Progress (the same early-tap guarantee) |
| Invite a friend | a card on Today after a check-in | Profile → Friends ("Invite a friend") |
| Pacts (invite, accept, proofs, end) | a card on Today | Profile → Friends; a pending invitation shows one line on Today |
| Challenges | a card on Today | Profile → Friends; a pending invitation shows one line on Today |
| January open challenge | a line on Today | Profile → "Together" |
| Experiment + morning rating | Today, at the bottom, apart | Today, at the top, one card; folds to two lines once rated |
| Morning rating (not in an experiment) | Today | Today, after the habits (unchanged) |
| "Did it happen last night?" | Today | Today, in the experiment card |
| My experiment, past results, what's next | the experiment's page only | the new Experiments section (/experiments); /lab/… pages unchanged |
| Experiment catalogue | /lab | /lab (public) and Experiments |
| Year in review | a banner on Today | a quiet row on Today in season; Profile |
| Achievements | Progress | Profile (with the count); Progress links to them ("Achievements: 4 of 8 earned") |
| Archive | a link on Today; account menu | Profile; account menu |
| "Make your profile public" | a line on Today | Profile → Public page; Settings |
| Theme | a button in the header | Settings → Theme (device / light / dark) |
| Language | the header | the phone's top bar; the desktop sidebar |
| The companion and its switch | several screens; Settings | removed (founder's decision) |
| Leaderboard | header, footer, a Friends tab | its address only (founder's decision) |
| Year in pixels, templates, printable tracker | footer; Profile → Tools | the same |
| Offline queue, guest mode, "Save progress", email confirmation, domain move, session check | — | unchanged (the full e2e suite covers them) |
| Vacation | Settings + a notice on Today | unchanged |
| Insights ("Discoveries") | Progress; the pair tip "Stack them" | Progress; "a coincidence, not a cause", and the experiment that could test it when one fits the habit's name |
| Home: the exact-rules list, the freeze/mini scenes, the honest box | home page | removed from the home page (half as long on a phone); the freeze is explained once, in the tracker section; the rules themselves are unchanged in the app |
| Home example result | phone outside the bedroom, +0.8 energy | the evening walk, +0.5 mood, "often the answer is: no clear difference" — no January topic before it starts |
| Experiment page: joining | after "how it works" | right under the title (the first screen of a phone); "nobody has joined yet" is no longer said |
| Friends: the leaderboard | mentioned in the search hint and the empty state | not mentioned; "competition keeps habits going" removed |

## Tests changed on purpose (and why the test, not the code)

Each of these follows a decision of the redesign; what the test protects stays the same.

| Test | Change | Why |
|---|---|---|
| all habit-card tests (19 files) | `[data-slot=card]` → `[data-habit-row]` | the habit card became a list row; same element, new selector |
| `session-ended` | the selector above | fixed first: it guards against leaking data; the assertions on the response body are untouched |
| `achievements` | Progress → Profile | the achievements moved to Profile ("not on the main screens") |
| `dashboard` stats | Today → Progress | the summary numbers moved to Progress |
| `dashboard` archive | the link on Today → Profile | the archive link left Today |
| `dashboard` avatar | `header` → `aside` | the account sits in the sidebar now |
| `dashboard` note, `mini` | a button on the card → the "…" menu | the row keeps to check-in, name, streak, week |
| `plan`, `first-run` (cue), `habit-reminder` | the card → the habit's page | plan and reminder time moved to the habit's page |
| `steps` | the card → the habit's page | the steps moved there; Today's one tap still ticks them all (still tested) |
| `share`, `lazy-dialogs` (share) | Today → Progress | Share moved to Progress (the early tap still tested) |
| `home`, `public`, `i18n` (heading) | the old tagline → "Does this habit actually work for you?" | the new home page |
| `i18n` (30-day rate) | Today → Progress | the summary numbers moved |
| `lab-catalog` | the link's text → the experiment card's text | the night count sits next to "Change rating", outside the link |
| `open-challenge` | the line on Today → Profile | the challenge line moved to Profile |
| `challenges`, `pacts` | the cards on Today → Friends, reached from Today's invitation line | pacts and challenges moved to Profile → Friends |
| `nav` (e2e), `nav.test` (unit) | three sections + Friends tab → four sections, Friends under Profile | the new navigation |
| `domain-move`, `storage-rename` | the companion's setting → the reminder chime's | the companion is gone; any device setting proves the move |
| `companion` | removed | the companion is removed (founder's decision) |
| `home` (rules) | the "What Daylab does, and what it doesn't" block → the freeze explained once, the example's topic | the founder asked for a home page half as long with the freeze explained once: the rules block left the home page; the test now checks one freeze explanation and that the example isn't the January experiment |
| `creation-day` (new, from `main`) | `[data-slot=card]` → `[data-habit-row]`; waits until the check-in is saved before opening the habit page | the habit row's selector, as in the 19 files above; the wait closes a race in the test itself (it opened the habit page before the write landed) |
| `app-screens-nav` (new) | — | the menu is in view and not covered on every app screen, desktop 1440px and phone (step 3's desktop screenshots had hidden it) |
| `lab-first-screen` (new) | — | on a phone, joining the January experiment is on the first screen; "nobody has joined yet" isn't said |
| `lab-match` (new, unit) | — | an insight offers only an experiment that fits the habit's name, never the January one |

Code fixed because a test caught it: the "New habit" button for newcomers (restored), a 6 px
overflow on `/ru/privacy` at 320 px (Golos is wider: smaller legal title on phones), the theme
choice clipped at 320 px, the repair link's touch target (axe), and a time-zone bug — a habit
created just after local midnight showed yesterday as a miss instead of "before it started".

## Release steps (in this order)

1. The creation-day fix goes to `main` on its own first: `git push origin main` (commits 88c0414,
   283c542). Wait until Vercel has deployed it: that deployment is what the redesign rolls back to.
2. Merge `redesign` into `main` with a merge commit — `main` is an ancestor of `redesign`, so a plain
   `git merge` would fast-forward and leave nothing to revert:
   `git checkout main && git merge --no-ff redesign -m "Release the redesign" && git push origin main`.
   The service worker's cache name is already `daylab-v2` in the branch (the only change to
   `public/sw.js`): installed apps drop the old cache and fetch the new icons and fonts.
3. Paste the three templates from `supabase/templates/` into Supabase → Authentication → Emails
   (links unchanged; the new logo loads from `/brand/lockup-email.png`, deployed with the site).
   The old three stay at a fixed commit for a rollback: `git show 283c542:supabase/templates/confirmation.html`
   (and `recovery.html`, `email_change.html`).
4. Not now: the new push texts (`docs/release/push-texts.md`) stay undeployed. Until they go out, pact
   and cheer pushes keep opening Today (`/dashboard`): cheers are shown there and a pact's habit is
   checked in there; only the pact's shared streak now lives on Friends. Changing just those URLs
   would mean deploying `send-reminders` — the founder's call.
5. Check the live site: sign-in, a guest, a check-in, the experiment page, old addresses, error logs.
   No test users in the production database.

## Rollback

- Vercel → the project → Deployments → the previous production deployment (the creation-day fix)
  → "…" → Instant Rollback. It takes seconds and doesn't rebuild. On the Hobby plan only the
  immediately previous production deployment can be rolled back to, so nothing else should go to
  production between step 1 and step 2. After a rollback Vercel stops putting new pushes on the
  production domain until a deployment is promoted again ("Promote", or `vercel promote`).
- Fallback if that's no longer possible: revert the release merge and push (a normal build, ~3 minutes):
  `git checkout main && git revert -m 1 $(git log --merges --first-parent -1 --format=%H main) && git push origin main`
  (check first that `git log --merges --first-parent -1 main` shows "Release the redesign").
- Users' caches: the old `sw.js` comes back with the old cache name (`daylab-v1`). Browsers check
  `sw.js` on every visit (and the app asks again whenever it comes to the foreground), install it,
  and on activation delete `daylab-v2`. Pages are network-first, so the old screens appear on the
  next load; a tab left open on the new version reloads once if a chunk is gone (existing guard).
  Sign-in (cookies) and notification subscriptions are untouched either way. The home-screen icon on
  Android follows Chrome's own manifest re-check (it can take a day); iOS keeps whatever icon was
  added to the home screen.
- Nothing to undo in the database (the redesign has no migrations) or in push texts (not deployed).
  Emails: paste the old three templates back (`git show 283c542:supabase/templates/…`).
