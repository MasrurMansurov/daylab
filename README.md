<p align="center">
  <img src="public/brand/mark.svg" width="72" alt="Daylab logo" />
</p>

<h1 align="center">Daylab</h1>

<p align="center">
  <b>Does this habit actually work for you?</b><br/>
  A free, open-source habit tracker that runs fair experiments with you to find out.
</p>

<p align="center">
  <a href="https://getdaylab.com/en"><b>Open Daylab</b></a> ·
  <a href="https://getdaylab.com/en/start">Start without signing up</a> ·
  <a href="https://getdaylab.com/en/lab">Experiments</a> ·
  <a href="https://getdaylab.com/en/demo">Demo</a>
</p>

<p align="center">
  <a href="https://github.com/MasrurMansurov/daylab/actions/workflows/ci.yml"><img src="https://github.com/MasrurMansurov/daylab/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" alt="TypeScript, strict mode" />
  <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e?logo=supabase&logoColor=white" alt="Supabase, Postgres with row level security" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/today-dark.png" />
    <img src="docs/screenshots/today-light.png" alt="The Today screen: tonight's condition of a running experiment, the morning rating and four habits with their week" width="88%" />
  </picture>
</p>

## Why Daylab

Most habit trackers count days. They can tell you that you kept a habit for 40 days, but not whether it did anything for you.

Daylab answers that second question. You pick a habit to test, a coin decides which nights you do it, and you rate each morning with one tap. When the experiment ends, you see the difference as a number with a range. Often the honest answer is "no clear difference", and Daylab says so.

Between experiments it is a calm tracker: one tap to check in, and a missed day doesn't erase your progress.

## How an experiment works

1. **Pick a question.** For example: does a 20-minute evening walk improve your mood the next morning?
2. **A coin picks the nights.** Half are "as usual", half are "with the change". Today tells you which night it is.
3. **Rate the morning.** One tap from 1 to 5. That rating is the result of the night before.
4. **Open the result.** It stays sealed until the last night, so the numbers can't steer you along the way.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/experiment-result-dark.png" />
    <img src="docs/screenshots/experiment-result.png" alt="A finished experiment on sample data: no clear difference, the range of the difference and every rated morning as a dot" width="72%" />
  </picture>
</p>
<p align="center"><sub>A finished experiment, shown on sample data.</sub></p>

### The first shared season: January 2027

**[Does sleeping with your phone outside the bedroom give you more energy in the morning?](https://getdaylab.com/en/lab/phone-night)** The season runs for 31 nights, from 1 to 31 January. You can join until 10 January, and results open on 1–2 February.

Five more experiments can start on any evening and last 28 nights: no screens in the last hour before bed, no caffeine after 2 pm, in bed by 23:00, a 20-minute evening walk, and three lines about the day. [See them all](https://getdaylab.com/en/lab).

### What keeps the answer honest

- **Randomized by the database.** The order of nights comes from a seed created when you join. Nobody can pick a convenient one.
- **Pre-registered in code.** The January analysis was written and committed before the first night: [`src/lib/lab.ts`](src/lib/lab.ts). A test fails if its results ever change.
- **Analysed by assignment.** Nights count by what the coin said, not by what you managed to do. This keeps the comparison fair.
- **A range, not just a number.** The result comes from a randomization test and shows a 90% interval.
- **Rated in the morning.** During an experiment the morning rating opens only at 05:00 your time, so a tap before sleep can't count as the morning after.

We ran the same analysis on simulated people to see how often it is wrong:

| Simulated season | No real effect, but reported as clear | Real effect of 1 point found |
|---|---|---|
| January, 31 nights | 8% | 88% |
| 28-night experiments | 6% | 83% |

**What it can't do.** You know which night is which, so expectations play a part. A month is enough to see a difference of about one point out of five, while smaller ones may stay unclear: in the January simulation, a half-point effect was found 41% of the time. The answer is about you, not about people in general. Daylab is not a medical device and does not give medical advice.

## The tracker

| | |
|---|---|
| **Daily check-ins** | One tap on Today, the last seven days in view, weekly goals, notes, steps and a mini version for hard days |
| **Streaks that forgive** | Two freezes a month for every daily habit, one repair a month, and vacation mode for up to 30 days |
| **Honest patterns** | Habits that go together and weak weekdays, each tested against chance before it is shown, and labelled as a coincidence rather than a cause |
| **Reminders** | Web push at your time, with one-tap check-in from the notification where the browser supports it |
| **Works offline** | Installs from the browser on a phone or a computer. Check-ins made offline are sent later |
| **Together, if you want** | Shared streaks and challenges with friends. Profiles are private until you make them public |
| **Your data** | Export to CSV or an [open JSON format](docs/export-format.md), and delete your account in Settings |
| **Languages and themes** | English and Russian, light and dark |

Every feature with its exact rules: [docs/features.md](docs/features.md).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-today-dark.png" />
    <img src="docs/screenshots/phone-today.png" alt="Today on a phone" width="24%" />
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-experiments-dark.png" />
    <img src="docs/screenshots/phone-experiments.png" alt="Experiments on a phone" width="24%" />
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/phone-progress-dark.png" />
    <img src="docs/screenshots/phone-progress.png" alt="Progress on a phone" width="24%" />
  </picture>
</p>

## Tech stack

| Layer | What |
|---|---|
| App | Next.js 16 (App Router, Server Actions, Cache Components), React 19, TypeScript in strict mode |
| Interface | Tailwind CSS 4, shadcn/ui on Base UI, Golos Text. The rules are in the [design system](docs/design-system.md) |
| Backend | Supabase: Postgres with row level security, Auth, Storage, Edge Functions, `pg_cron`, Vault |
| Notifications | Web Push (VAPID) from an Edge Function, plus a service worker for actions and offline |
| Quality | Vitest, Playwright, axe (WCAG 2.2 AA), a design linter and a contrast checker |
| Hosting | Vercel and Supabase, both in Frankfurt |

```mermaid
flowchart TB
  B["Browser or installed app"] --> N["Next.js on Vercel"]
  N --> D[("Postgres with RLS")]
  C["pg_cron, every minute"] --> F["Edge Function: send-reminders"]
  F --> D
  F -- "Web Push" --> S["Service worker"]
  S --> B
```

The code structure, data model and main design decisions: [docs/architecture.md](docs/architecture.md).

## Security and privacy

- **Access rules live in the database.** Row level security is on for every table, so the interface can't leak what Postgres won't return.
- **Your nights and ratings stay yours.** Other people never see them. An experiment's page shows only how many people have joined.
- **No ads and no advertising cookies.** Page views are counted anonymously. Where you first came from (the site or the tag in the link, and the first page) and a few in-app actions, such as an invite sent or an experiment joined, are kept with your account and deleted with it. Every cookie is listed in the [privacy policy](https://getdaylab.com/en/privacy).
- **Secrets stay out of the repository.** Push keys and the scheduler's token are kept in Supabase Vault.

Found a security problem? Please report it privately through [GitHub Security Advisories](https://github.com/MasrurMansurov/daylab/security/advisories/new) instead of a public issue. The full [privacy policy](https://getdaylab.com/en/privacy) is on the site.

## Run it locally

You need Node.js 22.12 or newer and Docker.

```bash
git clone https://github.com/MasrurMansurov/daylab.git
cd daylab
npm install

npx supabase@3.6.0 start      # a local database, sign-in and mailbox
npm run db:reset:local        # rebuild it and switch off jobs that call production

cp .env.example .env.local    # paste the local URL and publishable key printed by "start"
npm run dev                   # http://localhost:3000
```

> [!IMPORTANT]
> Run `npm run db:reset:local` right after the first `supabase start`. The migrations schedule two jobs that call this project's production function, and this command removes them from your local database.

| Variable | Needed | What it does |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | The publishable key |
| `NEXT_PUBLIC_SITE_URL` | in production | Absolute links in previews and the sitemap |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | for push | The public key for Web Push |
| `ANTHROPIC_API_KEY` | no | Turns on the optional weekly letter written by Claude |

### Tests

```bash
npm test                              # unit tests
npm run lint && npm run lint:design   # code, design rules and contrast
npm run typecheck
npm run e2e                           # end-to-end, local database only
```

There are more than 300 unit tests and nearly 200 end-to-end tests. The end-to-end suite refuses to run against anything except a local database. Every push to `main` and every pull request goes through linting (code and design rules), type checks, unit tests and a production build.

## Host your own

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FMasrurMansurov%2Fdaylab&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY&envDescription=Your%20Supabase%20project%20URL%20and%20publishable%20key&envLink=https%3A%2F%2Fgithub.com%2FMasrurMansurov%2Fdaylab%23host-your-own&project-name=daylab&repository-name=daylab)

1. **Change the project address first.** Put your own Supabase URL in `supabase/migrations/20261124000600_schedule_reminders.sql` and `supabase/migrations/20261125000300_cleanup_proofs_cron.sql`, and your project ref in the session cookie name in `src/proxy.ts`.
2. **Create the database.** In your new Supabase project, apply `supabase/migrations` in order.
3. **Turn on what you need.** Reminders, guest mode and Google sign-in are optional. The steps are in [docs/architecture.md](docs/architecture.md#self-hosting).

## Roadmap

- [x] Experiments with randomized nights and sealed results
- [ ] The January 2027 season and its results
- [ ] February's experiment, chosen after January
- [ ] Results you can share
- [ ] An Android app, then iOS

## Contributing

Daylab is built by one person, and feedback helps most right now. [Open an issue](https://github.com/MasrurMansurov/daylab/issues/new) if something breaks, or if there is a habit you would like to test. For a bigger change, please start with an issue so we can agree on the idea first.

The experiment code is frozen until 2 February 2027 so that the January results stay clean.

## License

[MIT](LICENSE) © 2026 [Masrur Mansurov](https://www.linkedin.com/in/masrur-mansurov/). The Daylab name and logo identify this project.

Built with [Claude Code](https://claude.com/claude-code). Type: [Golos Text](https://github.com/googlefonts/golos-text), SIL Open Font License 1.1. Icons: [Lucide](https://lucide.dev), ISC.
