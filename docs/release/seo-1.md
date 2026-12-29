# SEO (branch `seo-1`): what changes, how to release, what to check

Released on 29 December 2026 under the founder's rule of that day, which replaces the earlier
dates (11–15 January) and the separate "yes": every finished part goes out as soon as its checks
are green — merge into `main`, push, deploy, a check on the live site, a short report. Claude
merges and pushes. Stop and ask only for a write to the production database, email templates, the
Spanish flag or secrets; for anything that touches the January experiment (the draw, the rating
question, reminders, the analysis, lab.ts, lab-day.ts, lab-copy.ts, actions/lab.ts); or when checks
are red or the live site breaks (then roll back to the previous deployment first).

## What changes on the site

- Public profiles (`/u/…`) and `/leaderboard`: `noindex, follow`, no canonical or hreflang, link
  previews kept. The leaderboard leaves the sitemap. `/u/` is not in robots.txt.
- The landing's description names the experiments (the title is unchanged).
- Habit templates: the if-then line cites Gollwitzer & Sheeran (2006); sleep schedule, daily walk
  and journaling link to the rolling experiments on the same question and to guide 1.
- `/privacy` gets its own search snippet (the policy text is unchanged).
- robots.txt covers every private app path; five unused SVGs from create-next-app are gone.
- New pages, EN and RU: `/guides`, `/guides/does-this-habit-work`,
  `/guides/how-late-can-you-drink-coffee`, `/guides/open-source-habit-trackers`. Each guide is an
  Article (with the preview image and its citations) + BreadcrumbList, and is in the sitemap.
- The public footer links to `/guides`.
- `tools/lab-sim`: the 28-night simulation behind guide 1's table (reproduces 179/3000,
  1653/2000, 330/1000).
- The IndexNow workflow can be run by hand (`workflow_dispatch`, with a dry run); nothing runs on
  its own.

Not touched: `src/lib/lab.ts`, `lab-day.ts`, `lab-copy.ts`, `src/app/actions/lab.ts`, joining an
experiment, `src/proxy.ts`, the service worker, send-reminders, migrations, the experiments'
dictionary sections, and the experiment pages' titles and descriptions.

## Before the merge (local only, never against production)

1. **The diff stays out of the frozen code.** This must print nothing:

   ```sh
   git diff --name-only main...seo-1 | grep -E 'src/lib/lab\.ts|src/lib/lab-day\.ts|src/lib/lab-copy\.ts|src/app/actions/lab\.ts|src/proxy\.ts|public/sw\.js|supabase/functions/send-reminders|supabase/migrations'
   ```

   And the dictionaries differ from `main` only in `meta.description` and `guides.cuesLead`, in
   both languages: `git diff main...seo-1 -U0 -- src/i18n/dictionaries/`.
2. **The experiment's golden test passes:** `npx vitest run src/lib/lab-golden.test.ts`.
3. **Everything else passes:** `npx vitest run`, `npx eslint`, `npm run lint:design`,
   `npx tsc --noEmit -p .`, then `npm run e2e` and `npm run e2e -- --confirm-email=off` (the local
   database; OrbStack running).
4. **If `main` moved** (a bug fix since 29 Dec), merge `main` into `seo-1` first and run 1–3 again.
5. **Facts that age: all seven apps again, on the release day.** For every app in
   `src/content/articles/open-source-trackers.ts` (Beaver Habit Tracker, Daylab, Habitica, Habo,
   Loop Habit Tracker, OpenHabitTracker, Table Habit) check again:
   - the license file (`gh api repos/<owner>/<repo>/license`);
   - the last commit on the default branch (`gh api repos/<owner>/<repo>/commits/<branch>`);
   - the latest release (`gh api repos/<owner>/<repo>/releases/latest`);
   - every fact in its entry, in the README and on the official site or wiki the page cites
     (beaverhabits.com and its wiki, Habitica's site texts, habo.space/sync, loophabits.org),
     including prices.
   Update the table, the entries, the header comment and `updated` (the date the page shows).

   Two edits to make on that day as well, in EN and RU (the founder, 29 Dec 2026; checked in the
   sources that day):
   - **Loop, "Sync".** The FAQ ([#689](https://github.com/iSoron/uhabits/discussions/689)) says
     Android's backup "can be unreliable at times" and that "uninstalling the app will delete all
     your data, in addition to all the backups stored in the cloud"; "you can export a full backup
     of your data manually". Replace the last sentence of the field with:
     - EN: "The FAQ points to Android's own backup, which restores the data on a new phone, but
       warns that it can be unreliable and is deleted together with the app; a full backup can
       also be exported by hand[13][15]"
     - RU: «FAQ советует встроенную резервную копию Android: она восстанавливает данные на новом
       телефоне, но, как предупреждает FAQ, бывает ненадёжной и удаляется вместе с приложением;
       полную копию можно сохранить и вручную[13][15]»
   - **Beaver, "Account" (the iOS app).** Its iOS Privacy
     ([1.3 "Optional Self-Hosted Sync"](https://beaverhabits.com/privacy/ios)): besides the paid
     iCloud sync, the app can sync with a self-hosted server you connect and sign in to. Replace
     the part about the iOS app with:
     - EN: "the iOS app works without an account; it syncs through iCloud with a paid
       subscription, or with your own server once you sign in to it[4]"
     - RU: «приложение для iOS работает без аккаунта; синхронизируется через iCloud по платной
       подписке или со своим сервером, если войти в него[4]»

     and source note 4 with "The iOS app's privacy page: no account; iCloud sync by subscription
     or sync with your own server" / «Страница конфиденциальности приложения для iOS: без
     аккаунта; iCloud по подписке или синхронизация со своим сервером».
   Set the other guides' `updated` to the release day only if their sources were checked again
   that day.
6. **Merge with `--no-ff`** (`git merge --no-ff seo-1`) and push (Claude, under the rule above).

## After the deploy (read only)

7. CI is green on the merge commit; Vercel production is READY on it.
8. New pages answer 200 in both languages, with a self canonical, en/ru/x-default and no
   `noindex`: `/en/guides`, `/ru/guides` and the three guides. Each guide's JSON-LD has `Article`
   (with `image` = `og:image`) and `BreadcrumbList`.
9. `/sitemap.xml` lists `/guides` and the three guides, and no `/leaderboard` and no `/u/`.
   `/robots.txt` disallows `/progress`, `/habits`, `/friends`, `/archive`, and not `/u/`.
10. `/en/u/demo` and `/ru/leaderboard` answer 200 with `noindex, follow`, an `og:image`, and no
    canonical.
11. The landing's description is the new one; `/privacy` has its short description.
12. `/ru/templates/sleep-schedule` shows the experiment block (bed-by-23, screens-off), the link to
    guide 1 and the source link of the if-then line; the footer of a public page links to `/guides`.
13. Every source link on the guides opens (200), including `src/lib/lab.ts` and `tools/lab-sim`
    on GitHub (they exist on `main` only after the merge). LinkedIn's 999 doesn't count.
14. The experiment pages didn't change: `/en/lab/phone-night` and the five rolling ones keep their
    title, description and text.
15. The old address hands over the new pages: `https://streakly-pied-six.vercel.app/en/guides`
    answers 308 to the same path on getdaylab.com.
16. No 5xx: Supabase logs (edge, function, auth, Postgres) and Vercel runtime logs for an hour
    after the deploy.
17. The founder, in Search Console and Yandex Webmaster: resubmit the sitemap and request indexing
    of `/guides` and the three guides.
18. **IndexNow, once, by hand** (the founder's decision, 29 Dec 2026), only after 8–13 pass, when
    the new pages open on production: Actions → IndexNow → Run workflow, first with "Dry run"
    (it prints how many URLs it would send), then without. It sends every URL of the live sitemap
    to api.indexnow.org; the key file `/26cfe6cb41188849aa98efc345f4027b.txt` must answer 200 with
    the key (the script checks it), and the repository variable `SITE_URL` is
    `https://getdaylab.com`. Nothing is sent before that. The automatic trigger
    (`deployment_status`) never fires, because Vercel has GitHub Deployments turned off for this
    project; changing that is a separate decision.

## Rollback

`git revert -m 1 <merge commit>` and push. Nothing in the database changed, so nothing else to undo.
