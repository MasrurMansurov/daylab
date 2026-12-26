# The redesign: what moved, what changed in tests, how to release

Branch `redesign`. Release after 2 February 2027 (the January pilot), on the founder's "yes".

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
| Achievements | Progress | Profile (with the count); Progress links to them |
| Archive | a link on Today; account menu | Profile; account menu |
| "Make your profile public" | a line on Today | Profile → Public page; Settings |
| Theme | a button in the header | Settings → Theme (device / light / dark) |
| Language | the header | the phone's top bar; the desktop sidebar |
| The companion and its switch | several screens; Settings | removed (founder's decision) |
| Leaderboard | header, footer, a Friends tab | its address only (founder's decision) |
| Year in pixels, templates, printable tracker | footer; Profile → Tools | the same |
| Offline queue, guest mode, "Save progress", email confirmation, domain move, session check | — | unchanged (the full e2e suite covers them) |
| Vacation | Settings + a notice on Today | unchanged |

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

Code fixed because a test caught it: the "New habit" button for newcomers (restored), a 6 px
overflow on `/ru/privacy` at 320 px (Golos is wider: smaller legal title on phones), the theme
choice clipped at 320 px, the repair link's touch target (axe), and a time-zone bug — a habit
created just after local midnight showed yesterday as a miss instead of "before it started".

## Release steps (after 2 February, in this order)

1. Merge `redesign` into `main` (the founder pushes).
2. Paste the three templates from `supabase/templates/` into Supabase → Authentication → Emails
   (links unchanged; the new logo loads from `/brand/lockup-email.png`, deployed with the site).
3. Bump the service worker's cache name (`public/sw.js`, one line) so installed apps pick up the new
   icons and fonts; it's frozen until 2 February.
4. Paste the new push texts (`docs/release/push-texts.md`) into `send-reminders` and deploy it.
5. Check the live site: Today, Experiments, the home page, an email link, link previews.
