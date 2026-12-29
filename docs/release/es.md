# Spanish: how to release and how to roll back

Branch `i18n-es`. The founder's rule of 29 December 2026 replaces the earlier dates and the separate
"yes" for each step: a finished part goes out at once (green checks → merge into `main` → push →
deploy → a check on the live site → a short report), and Claude pushes. Claude stops and asks only
for a write to the production database (the migration), the email templates, the Spanish flag or
secrets; for anything touching the January experiment (the draw, the rating question, reminders,
the analysis, lab.ts, lab-day.ts, lab-copy.ts, actions/lab.ts); or when checks are red or the live
site breaks (then the previous deployment first).

So, for Spanish:
- **The code goes to `main` with the flag off** as soon as each stage is ready (stages 2a and 2b on
  29 December): English and Russian stay as they are, `/es/…` answers 404.
- **When the translation (2c) is ready, Spanish is switched on at once** — steps 1, 2 and 4 below
  (migration, templates, flag) each with the founder's consent.
- **`send-reminders` is not deployed before 1 February**: it carries the experiment's reminders.
  Until it is, the production function sends English to `reminder_settings.locale = 'es'`
  (`asLocale`: anything but `ru` is `en`; checked in the deployed version 21 on 29 December).
  Step 3 below then comes after 1 February, with the founder's consent.

Nothing here has been applied to production yet: not the migration, not the function, not the
templates, not the flag.

## Before the first step

- `main` is merged into `i18n-es` (seo-1 went out on 29 December).
- The full checks on the branch, with the flag on and off: `npm run lint`, `npx tsc --noEmit`,
  `npm run lint:design`, `npx vitest run`, `npm run e2e`, `NEXT_PUBLIC_LOCALE_ES=1 npm run e2e`.
- Read only, on production (Claude): the two checks are still named `reminder_settings_locale_check`
  and `weekly_letters_locale_check` and allow only `en`, `ru` (checked 29 Dec 2026); `seed_demo` is
  still the 20261128000400 version; the Auth version (`/auth/v1/health`; GoTrue v2.200.0 on 29 Dec).
  If Auth is newer, Claude runs the email matrix again on that version locally
  (`~/projects/daylab-rehearsal/i18n-es/mail-matrix.mjs`, `supabase/.temp/gotrue-version`) before step 2.

## Who does what

| Step | Who | What |
|---|---|---|
| 1. Migration | Claude, with the founder's consent | `supabase/migrations/20261229000000_spanish.sql` through the Supabase MCP (`apply_migration`), one migration, nothing else |
| 2. Emails | **the founder, by hand** | Supabase → Authentication → Emails: three templates and three subjects (below), then one real email |
| 3. Push function | Claude, with the founder's consent, **not before 1 February** | deploy `send-reminders` (index.ts, lab.ts, text-es.ts) through the MCP (`deploy_edge_function`); until then Spanish rows get English |
| 4. Flag | **the founder** (or Claude with the CLI, with consent) | Vercel → daylab → Settings → Environment Variables: `NEXT_PUBLIC_LOCALE_ES` = `1`, Production only |
| 5. Code | Claude | already in `main` with the flag off; the flag (step 4) needs a new build: redeploy production after setting it |
| 6. Checks | Claude, read only | the list below |
| 7. Search | **the founder** | Search Console and Yandex Webmaster: resubmit the sitemap |

Why this order: steps 1–3 change nothing for English and Russian, so each can go out alone and be
checked alone. The migration only widens what the database accepts; the templates send today's
email to every account without `daylab_locale = "es"` (all accounts, until step 5); the function
sends Spanish only to `reminder_settings.locale = 'es'`, which nobody has before step 5. Step 4 must
come before step 5: `NEXT_PUBLIC_*` is built into the code, and the build of the merge has to see it.

### Step 1: the migration

Applies in a moment (two small tables, two functions). Right after, read only:
`select conname, pg_get_constraintdef(oid) from pg_constraint where conname in ('reminder_settings_locale_check', 'weekly_letters_locale_check')`
shows `'en', 'ru', 'es'`; the number of rows in `reminder_settings` and `weekly_letters` is what it
was before. No test users and no test rows in production.

### Step 2: the emails (by hand)

In Supabase → Authentication → Emails, for each of the three:

| Template | Body: paste the whole file | Subject: paste exactly |
|---|---|---|
| Confirm signup | `supabase/templates/confirmation.html` | `{{ $l := printf "%v" .Data.daylab_locale }}{{ if eq $l "es" }}Confirma tu correo{{ else }}Подтвердите почту · Confirm your email{{ end }}` |
| Change email address | `supabase/templates/email_change.html` | `{{ $l := printf "%v" .Data.daylab_locale }}{{ if eq $l "es" }}Confirma tu nuevo correo{{ else }}Подтвердите новый адрес · Confirm your new address{{ end }}` |
| Reset password | `supabase/templates/recovery.html` | `{{ $l := printf "%v" .Data.daylab_locale }}{{ if eq $l "es" }}Nueva contraseña{{ else }}Новый пароль · Set a new password{{ end }}` |

**Before pasting anything**, save what the dashboard has now: for each of the three, copy the body
into a file (`~/projects/daylab-rehearsal/i18n-es/prod-<name>.html`) and write down the subject.
Then compare each body with the repository's version: `diff prod-confirmation.html <(git show
867d077:supabase/templates/confirmation.html)` (and `recovery`, `email_change`). The new files keep
today's email byte for byte only if the dashboard has exactly the repository's text; the same for the
subjects and the `else` parts above. If anything differs: stop and tell Claude — the `else` branch
is then rebuilt from the dashboard's text, not the repository's.

**One real email, right after pasting** (to an account without `daylab_locale` — yours; no new
accounts): open getdaylab.com/ru/login in a private window → "Forgot password?" → your email →
"Send link". Within a few minutes:

- the email arrives, subject "Новый пароль · Set a new password", Russian then English, as before;
- Supabase → Logs → Auth for that minute: no `template_subject_parse_error`,
  `template_body_parse_error` or `error executing template`.

The link doesn't have to be used: it only works after "Continue", and the password stays until a new
one is set. If the email doesn't come or the log shows a template error: paste the old templates and
subjects back at once (Rollback below) and tell Claude.

Why the comparison is `printf "%v"`: none of today's accounts has `daylab_locale`, and `eq` on a
missing value fails in some Go versions — the email would not go at all. As a string, a missing key,
`null`, a number or an empty value is just "not es". Checked on the local stack with GoTrue v2.199.0
and v2.200.0 (production's), from Mailpit: for `es`, `ru`, `en`, no key, `es-419`, `""`, `null`, a
number, a provider's own `locale: "es"`, a NULL `user_metadata`, and a guest saving their progress
— every email that isn't `es` is byte for byte the email sent today (subject, HTML and text; 38 of 38),
and the `es` ones are Spanish (5 of 5).

Our own key, not `locale`: on every Google or GitHub sign-in Supabase copies the provider's claims
into user_metadata (GoTrue `UpdateUserMetaData`), and its claims have a `locale` field. Google
doesn't fill it today; LinkedIn and generic OIDC do, and one Supabase update could make Google do
it too, overwriting ours with `es-419`. `daylab_locale` can't collide.

### Step 3: the push function

Deploy the three files of `supabase/functions/send-reminders/` as they are on the merged branch.
English and Russian texts in it are today's; the new ones (docs/release/push-texts.md) are a
separate release (not before 1 February) — if that one goes first, merge it into `i18n-es` before this
step (`deno check` catches a key the Spanish file lacks: `TEXT.es satisfies typeof TEXT.en`).
Right after: Edge Function logs for `send-reminders` show no errors for 15 minutes (it runs every
minute).

### Step 6: checks after the deploy (read only)

- CI is green on the merge commit; Vercel production is READY on it.
- `/es`, `/es/lab`, `/es/lab/<the current experiment>`, `/es/start`, `/es/login` answer 200 with
  `<html lang="es">`; `/es/guides` answers 404; `/en/lab` has `hreflang="es"` and x-default `/en/lab`.
- `/sitemap.xml` has `/es/…` and no `/es/guides`; `/robots.txt` disallows `/es/dashboard`.
- `/` with `Accept-Language: es-MX` → `/es`; with `ru-RU` → `/ru`; with `en-US` → `/en`.
- `/en/…` and `/ru/…`: the same titles, descriptions and text as before the merge (Claude compares a
  handful of pages with the previous deployment).
- No 5xx for an hour: Vercel runtime logs; Supabase logs (edge, function, auth, Postgres).
- Optional, the founder's call: in Settings → Language choose Español (that writes
  `daylab_locale = "es"` to your account), ask for a password reset: the email is Spanish. Then
  choose your language again: the emails are Russian + English again.

### How installed apps get the new service worker

`public/sw.js` changes in one place: a page never opened before, opened offline under `/es/…`,
gets "Sin conexión" instead of the English + Russian page. Every other page gets the same offline
page as now. The cache keeps its name (`daylab-v2`), so nobody loses pages saved for offline use.
The browser checks `sw.js` on every visit and whenever the app comes back to the foreground
(`reg.update()` in sw-register.tsx); the main script isn't taken from the HTTP cache. The file is
different, so the new worker installs, takes over at once (`skipWaiting`, `clients.claim`) and
deletes no caches. Installs on the old address (streakly-pied-six.vercel.app) update the same way:
the old address serves `/sw.js` as it is (domain move). Push subscriptions don't change.

## Rollback

Each layer on its own; the order is the reverse of the release.

- **Code and flag (steps 4–5).** The quickest: Vercel → Deployments → the previous production
  deployment → Instant Rollback (seconds, no build; on Hobby only the one before). Or remove
  `NEXT_PUBLIC_LOCALE_ES` and redeploy: the site is English + Russian exactly as before, and
  `/es/…` answers 404. Or revert the merge:
  `git revert -m 1 $(git log --merges --first-parent -1 --format=%H main)` (check it's "Release
  Spanish") and push. With Spanish off: a Spanish-speaking browser lands on `/en`; a person whose
  reminders were in Spanish gets them in Spanish until they open the app (it writes the app's
  language into `reminder_settings.locale`); accounts with `daylab_locale = "es"` keep Spanish
  emails until the templates go back.
- **sw.js** goes back with the code: the old file is different again, so it installs the same way;
  same cache, nothing lost.
- **Emails (step 2).** Paste back what was saved before step 2 (the three `prod-<name>.html` files and
  the three subjects). They should equal `git show 867d077:supabase/templates/<name>.html` and the
  subjects "Подтвердите почту · Confirm your email", "Подтвердите новый адрес · Confirm your new
  address", "Новый пароль · Set a new password" (the check before step 2 says whether they do).
- **Push function (step 3).** Only if it errors: deploy the previous version
  (`git show 867d077:supabase/functions/send-reminders/index.ts`, and `lab.ts`; without
  `text-es.ts`). A Spanish row then gets English.
- **Database (step 1).** Stays: the wider check, Spanish in `seed_demo` and the accent transliteration
  harm nothing with Spanish off (founder's decision in plan.md). If it ever has to go: a new
  migration that first sets `'es'` rows to `'en'` in both tables, then narrows the checks; old
  migrations are never edited.
