# SEO (branch `seo-1`): what changes, how to release, what to check

One exception to the January freeze, between 11 and 15 January 2027, and only after the founder's
separate "yes". The founder merges and pushes; nobody else touches `main`.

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
5. **Facts that age.** On the release day, re-check the tracker comparison: each app's last commit
   on the default branch, latest release and license (`gh api repos/<owner>/<repo>/commits/<branch>`,
   `…/releases/latest`, `…/license`), then update the table, the entries and `updated` in
   `src/content/articles/open-source-trackers.ts`. Set the other guides' `updated` to the release
   day only if their sources were checked again that day.
6. **The founder merges with `--no-ff`** (`git merge --no-ff seo-1`) and pushes.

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
    of `/guides` and the three guides. Running `scripts/indexnow.mjs` sends the sitemap's URLs to
    IndexNow, an outside service: the founder decides.

## Rollback

`git revert -m 1 <merge commit>` and push. Nothing in the database changed, so nothing else to undo.
