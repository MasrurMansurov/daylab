import { BRAND_NAME } from "../../lib/brand"
import type { Article } from "./index"

/**
 * Guide 2 of the plan: open-source habit trackers side by side (the founder, 29 Dec 2026).
 * Alphabetical, Daylab like any other row, no places or scores, written by Daylab's maker.
 *
 * Checked again on the release day, 29 Dec 2026, 14:19 UTC (docs/release/seo-1.md, item 5): the
 * same licenses and releases; newer last commits for Beaver and OpenHabitTracker (code and
 * screenshots, no README change) and Daylab (the release itself); the sites and wikis below say the
 * same, prices included. Two edits that day: Loop's FAQ on Android's backup (unreliable, deleted
 * with the app, a full backup by hand) and Beaver's iOS sync with your own server (iOS Privacy 1.3).
 * First checked on 28 Dec 2026, 21:11 UTC, with the GitHub API (gh): the default branch's
 * last commit (repos/…/commits/<branch>), the latest release (repos/…/releases/latest), the
 * license file (repos/…/license) and the README. Where a README is silent, the official site or
 * wiki (29 Dec 2026): beaverhabits.com (plans; Get Started → /register), its Privacy Policy
 * ("When you create an account"), its iOS Privacy (no account; iCloud sync is a subscription; 1.3
 * self-hosted sync once you sign in to your server) and
 * the Beaver wiki (export); Habitica's site texts in its repository (sign-up); habo.space/sync (the
 * subscription), habo.space/terms 2–2.1 (sync "by creating an account") and Habo's
 * supabase/README.md step 7 (sign up on your own server too); loophabits.org, its privacy page, the
 * FAQ (discussion #689), docs/ and the wiki (no sync between devices anywhere; the FAQ points to
 * Android's backup). Where the cloud keeps Beaver's data: not in the README, the site, its privacy
 * policy, terms, iOS privacy or the wiki. Never "not checked".
 *   beaverhabits   main    2026-12-29  v0.11.2 2026-12-28        BSD-3-Clause
 *   daylab         main    2026-12-29  no GitHub releases         MIT (created 2026-11-23, 1 contributor)
 *   habitica       develop 2026-12-21  v5.55.4 2026-12-21        code GPL-3.0, art CC BY-SA 3.0 / CC BY-NC-SA 3.0
 *   Habo           master  2026-05-06  v4.0.0-foss 2026-10-02    GPL-3.0
 *   uhabits (Loop) dev     2026-10-22  v2.3.2 2026-10-17         GPL-3.0
 *   OpenHabitTracker main  2026-12-29  1.2.8 2026-12-28          GPL-3.0
 *   mhabit (Table Habit) main 2026-12-23 v1.27.30+219 2026-12-23 Apache-2.0
 */
export const openTrackers: Article = {
  slug: "open-source-habit-trackers",
  updated: "2026-12-29",
  author: { name: "Masrur Mansurov", url: "https://github.com/MasrurMansurov" },
  sources: [
    { cite: { en: "Beaver Habit Tracker (daya0576/beaverhabits) on GitHub", ru: "Beaver Habit Tracker (daya0576/beaverhabits) на GitHub" }, url: "https://github.com/daya0576/beaverhabits" },
    { cite: { en: "Beaver Habit Tracker: beaverhabits.com", ru: "Beaver Habit Tracker: beaverhabits.com" }, url: "https://beaverhabits.com" },
    { cite: { en: "Beaver Habit Tracker: Privacy Policy", ru: "Beaver Habit Tracker: политика конфиденциальности" }, url: "https://beaverhabits.com/privacy" },
    { cite: { en: "Beaver Habit Tracker: iOS Privacy", ru: "Beaver Habit Tracker: конфиденциальность приложения для iOS" }, url: "https://beaverhabits.com/privacy/ios" },
    { cite: { en: "Beaver Habit Tracker wiki: Import From Existing Setup", ru: "Вики Beaver Habit Tracker: Import From Existing Setup" }, url: "https://github.com/daya0576/beaverhabits/wiki/Import-From-Existing-Setup" },
    { cite: { en: `${BRAND_NAME} (MasrurMansurov/daylab) on GitHub`, ru: `${BRAND_NAME} (MasrurMansurov/daylab) на GitHub` }, url: "https://github.com/MasrurMansurov/daylab" },
    { cite: { en: "Habitica (HabitRPG/habitica) on GitHub", ru: "Habitica (HabitRPG/habitica) на GitHub" }, url: "https://github.com/HabitRPG/habitica" },
    { cite: { en: "Habitica: the website's texts, in its repository (front.json)", ru: "Habitica: тексты сайта в его репозитории (front.json)" }, url: "https://github.com/HabitRPG/habitica/blob/develop/website/common/locales/en/front.json" },
    { cite: { en: "Habo (xpavle00/Habo) on GitHub", ru: "Habo (xpavle00/Habo) на GitHub" }, url: "https://github.com/xpavle00/Habo" },
    { cite: { en: "Habo: the self-hosting guide (supabase/README.md)", ru: "Habo: инструкция для своего сервера (supabase/README.md)" }, url: "https://github.com/xpavle00/Habo/blob/master/supabase/README.md" },
    { cite: { en: "Habo Sync: habo.space/sync", ru: "Habo Sync: habo.space/sync" }, url: "https://habo.space/sync" },
    { cite: { en: "Habo: Privacy Policy (habo.space/terms)", ru: "Habo: политика конфиденциальности (habo.space/terms)" }, url: "https://habo.space/terms/" },
    { cite: { en: "Loop Habit Tracker (iSoron/uhabits) on GitHub", ru: "Loop Habit Tracker (iSoron/uhabits) на GitHub" }, url: "https://github.com/iSoron/uhabits" },
    { cite: { en: "Loop Habit Tracker: loophabits.org", ru: "Loop Habit Tracker: loophabits.org" }, url: "https://loophabits.org" },
    { cite: { en: "Loop Habit Tracker: Frequently Asked Questions", ru: "Loop Habit Tracker: частые вопросы" }, url: "https://github.com/iSoron/uhabits/discussions/689" },
    { cite: { en: "OpenHabitTracker (Jinjinov/OpenHabitTracker) on GitHub", ru: "OpenHabitTracker (Jinjinov/OpenHabitTracker) на GitHub" }, url: "https://github.com/Jinjinov/OpenHabitTracker" },
    { cite: { en: "Table Habit (FriesI23/mhabit) on GitHub", ru: "Table Habit (FriesI23/mhabit) на GitHub" }, url: "https://github.com/FriesI23/mhabit" },
  ],

  tryPrimaryHref: "/demo",
  trySecondaryHref: "/lab",

  en: {
    title: "Open-source habit trackers: an honest comparison",
    metaTitle: "Open-Source Habit Trackers: An Honest Comparison",
    metaDescription:
      "Seven open-source habit trackers: platforms, sync, self-hosting, license, last commit and release, checked in the repositories and on official sites.",
    lead: `This comparison is written by Masrur Mansurov, who makes ${BRAND_NAME}, one of the seven apps below. To keep it fair, every fact comes from the app's own repository (its README, license file and release page) and, where marked, from its official site or wiki, checked on 29 December 2026. Where none of them says, the page says so. The apps are in alphabetical order, with no places and no scores.`,
    sections: [
      {
        heading: "At a glance",
        blocks: [
          {
            kind: "p",
            text: "The last commit and the last release are different things. A commit is the latest change to the code on the default branch; a release is a version published for people to install. One can be much newer than the other.",
          },
          {
            kind: "table",
            head: ["", "License", "Last commit", "Last release"],
            rows: [
              ["Beaver Habit Tracker", "BSD-3-Clause", "29 Dec 2026 (main)", "v0.11.2, 28 Dec 2026"],
              [BRAND_NAME, "MIT", "29 Dec 2026 (main)", "no releases on GitHub"],
              ["Habitica", "code GPL-3.0; art CC BY-SA 3.0 and CC BY-NC-SA 3.0", "21 Dec 2026 (develop)", "v5.55.4, 21 Dec 2026"],
              ["Habo", "GPL-3.0", "6 May 2026 (master)", "v4.0.0-foss, 2 Oct 2026"],
              ["Loop Habit Tracker", "GPL-3.0", "22 Oct 2026 (dev)", "v2.3.2, 17 Oct 2026"],
              ["OpenHabitTracker", "GPL-3.0", "29 Dec 2026 (main)", "1.2.8, 28 Dec 2026"],
              ["Table Habit", "Apache-2.0", "23 Dec 2026 (main)", "v1.27.30+219, 23 Dec 2026"],
            ],
          },
        ],
      },
      {
        heading: "Each app",
        blocks: [
          {
            kind: "entry",
            title: "Beaver Habit Tracker",
            facts: [
              ["Runs on", "the web, on your own server (Docker); an iOS and iPadOS app on the App Store; a cloud service at beaverhabits.com with a free plan, while unlimited habits come with the paid lifetime license, $9.90[1][2]"],
              ["Data", "in your own install, on your server, in a SQLite database or a JSON file[1]; where the cloud service keeps it isn't stated in the README, on the site, in its privacy policy or in the wiki"],
              ["Account", "your own install has sign-in, and a setting (TRUSTED_LOCAL_EMAIL) skips it[1]; the cloud service needs one: you sign up for it[2][3]; the iOS app works without an account; it syncs through iCloud with a paid subscription, or with your own server once you sign in to it[4]"],
              ["Export", "export and import in an open JSON format, the app's own[2][5]; there is also a REST API[1][2]"],
            ],
            fits: "Suits you if you already run a home server and want a web habit tracker you can connect to other tools through its API.",
            notFits: "Not the best choice if you want an Android app, or would rather not run a server or use the cloud service.",
          },
          {
            kind: "entry",
            title: BRAND_NAME,
            facts: [
              ["Runs on", "any modern browser; it installs as a web app on a phone or a computer. No app in the stores and no home-screen widgets[6]"],
              ["Data", "on Daylab's server, so it needs a connection to sync; check-ins made offline are sent later. You can run your own copy with Supabase and Vercel[6]"],
              ["Account", "not needed to try it (unsaved guest data is deleted after 7 days without activity); needed for experiments[6]"],
              ["Export", "check-ins to CSV, and everything to an open JSON format (daylab.checkins/v0)[6]"],
              ["What's different", "randomized experiments on yourself, 28 nights each, and streaks that survive a missed day[6]"],
              ["Project", "started in November 2026 and run by one person[6]"],
            ],
            fits: "Suits you if you want to check whether a habit changes how you feel in the morning, not only count days, and a browser app is fine for you.",
            notFits: "Not the best choice if you want a native app with widgets, a tracker that needs no server, or a project with a long history and a team behind it.",
          },
          {
            kind: "entry",
            title: "Habitica",
            facts: [
              ["Runs on", "the website habitica.com; Android and iOS apps live in separate repositories[7]"],
              ["What's different", "your habits as a role-playing game: you level up, lose HP and earn gold for gear[7]"],
              ["Account", "needed; signing up is free[8]"],
              ["Running your own", "the README describes a local setup for development and testing only[7]"],
              ["Contributions", "public pull requests paused since 4 August 2026[7]"],
            ],
            fits: "Suits you if game rewards keep you going and you want a ready-made service with apps in the stores.",
            notFits: "Not the best choice if you want to run it yourself or prefer a quiet tracker without the game.",
          },
          {
            kind: "entry",
            title: "Habo",
            facts: [
              ["Runs on", "Android and iOS[9]"],
              ["Account", "the app needs none; sync needs one, on your own server too[9][10][12]"],
              ["Sync", "between devices with end-to-end encryption, since Habo 4.0. The ready-made Habo Sync is a subscription in the app, $1.99 a month or $9.99 a year; on your own Supabase server it's free[9][11]. Both need an account: Habo Sync asks for your email[12], and on your own server you sign up with an email and a password[10]"],
              ["Offline", "works without a connection[9]"],
              ["Export", "export and backup[9]"],
            ],
            fits: "Suits you if you want a simple phone app without an account. For sync between devices you create one: with the paid Habo Sync, or free on your own Supabase server.",
            notFits: "Not the best choice if you want to track on a computer or in a browser.",
          },
          {
            kind: "entry",
            title: "Loop Habit Tracker",
            facts: [
              ["Runs on", "Android: Google Play, F-Droid or an APK from the releases page[13][14]"],
              ["Account", "not required; works offline[13]"],
              ["Sync", "between devices: not described in the README, on the site, in its privacy policy, in the FAQ or in the docs. The FAQ points to Android's own backup, which restores the data on a new phone, but warns that it can be unreliable and is deleted together with the app; a full backup can also be exported by hand[13][15]"],
              ["Widgets", "yes, on the home screen[13]"],
              ["Export", "CSV and SQLite[13]"],
            ],
            fits: "Suits you if you use Android and want a fast offline tracker with widgets and detailed charts.",
            notFits: "Not the best choice if you use an iPhone or a computer, or need your habits on several devices.",
          },
          {
            kind: "entry",
            title: "OpenHabitTracker",
            facts: [
              ["Runs on", "Windows, Linux, Android, iOS, macOS, the web, and your own server (Docker)[16]"],
              ["Account", "none in the app: data stays on your device and syncs only to a server you run. That server has an administrator username and password, set in its settings[16]"],
              ["What's different", "notes, tasks and habits in one app; a habit is measured by how overdue it is rather than by a streak[16]"],
              ["Export", "JSON, YAML, TSV and Markdown, plus import from Loop, Habitica and others[16]"],
            ],
            fits: "Suits you if you want notes, tasks and habits together on every platform, synced through your own server.",
            notFits: "Not the best choice if you want a single-purpose habit tracker built around streaks.",
          },
          {
            kind: "entry",
            title: "Table Habit",
            facts: [
              ["Runs on", "Android, iOS, macOS, Windows and Linux: Google Play, the App Store, F-Droid, Flathub and the Microsoft Store[17]"],
              ["Account", "not required; works offline[17]"],
              ["Sync", "through WebDAV: Nextcloud, Koofr or your own server[17]"],
              ["Export", "JSON import and export, and moving over from Loop[17]"],
              ["Widgets", "iOS home-screen widgets; progress and check-ins in them are in beta[17]"],
            ],
            fits: "Suits you if you want one tracker on phones and computers, synced through a WebDAV storage you choose.",
            notFits: "Not the best choice if you want to open your habits in a browser: the README doesn't list a web version.",
          },
        ],
      },
      {
        heading: `When ${BRAND_NAME} isn't the best choice`,
        blocks: [
          {
            kind: "list",
            items: [
              { title: "An Android app with widgets that works offline", text: "Loop Habit Tracker.[13]" },
              { title: "An iPhone app without an account", text: "Habo or Table Habit.[9][17]" },
              { title: "Sync through your own server", text: "Beaver Habit Tracker, Habo (your own Supabase), OpenHabitTracker or Table Habit (WebDAV).[1][9][16][17]" },
              { title: "A game that rewards you", text: "Habitica.[7]" },
              { title: "Notes and tasks next to your habits", text: "OpenHabitTracker.[16]" },
            ],
          },
          {
            kind: "p",
            text: `${BRAND_NAME} runs randomized experiments on yourself; we didn't find this in the READMEs of the other six. How such an experiment works is in [How to tell if a habit actually works for you](/guides/does-this-habit-work).`,
          },
        ],
      },
    ],
    tryTitle: `Try ${BRAND_NAME}`,
    tryText: `${BRAND_NAME} runs in the browser. You can look around the demo without signing up; experiments need a free account.`,
    tryPrimary: "See the demo",
    trySecondary: "See the experiments",
    sourcesTitle: "Sources",
    checked: (date) => `Masrur Mansurov, who makes ${BRAND_NAME} · sources checked ${date}`,
    sourceNotes: [
      "README, license file and releases page.",
      "The official site: plans, the iOS app, export.",
      "The cloud service's privacy policy: accounts.",
      "The iOS app's privacy page: no account; iCloud sync by subscription or sync with your own server.",
      "The project's wiki: the export format.",
      "README, docs, license file; no releases on GitHub.",
      "README, license file and releases page.",
      "The sign-up texts of habitica.com, kept in the repository.",
      "README, license file and releases page.",
      "Step 7 of the self-hosting guide: sign up with email and password.",
      "The official page of the sync subscription.",
      "The privacy policy, sections 2 and 2.1: an account for Backup & Sync.",
      "README, license file and releases page.",
      "The official site and its privacy policy.",
      "The official FAQ, linked from the site.",
      "README, license file and releases page.",
      "README, license file and releases page.",
    ],
  },

  ru: {
    title: "Трекеры привычек с открытым кодом: честное сравнение",
    metaTitle: "Трекеры привычек с открытым кодом: честное сравнение",
    metaDescription:
      "Семь трекеров привычек с открытым кодом: платформы, синхронизация, свой сервер, лицензия, коммиты и релизы — проверено в репозиториях и на официальных сайтах.",
    lead: `Это сравнение пишет Масрур Мансуров, автор ${BRAND_NAME} — одного из семи приложений ниже. Чтобы было честно, каждый факт взят из репозитория самого приложения (README, файла лицензии и страницы релизов), а где это отмечено, — с его официального сайта или из вики; проверено 29 декабря 2026 года. Если нигде об этом не сказано, так и написано. Приложения идут по алфавиту, без мест и оценок.`,
    sections: [
      {
        heading: "Коротко",
        blocks: [
          {
            kind: "p",
            text: "Последний коммит и последний релиз — разные вещи. Коммит — последнее изменение кода в основной ветке, релиз — версия, выпущенная для установки. Одно может быть намного новее другого.",
          },
          {
            kind: "table",
            head: ["", "Лицензия", "Последний коммит", "Последний релиз"],
            rows: [
              ["Beaver Habit Tracker", "BSD-3-Clause", "29 декабря 2026 (main)", "v0.11.2, 28 декабря 2026"],
              [BRAND_NAME, "MIT", "29 декабря 2026 (main)", "релизов на GitHub нет"],
              ["Habitica", "код GPL-3.0; графика CC BY-SA 3.0 и CC BY-NC-SA 3.0", "21 декабря 2026 (develop)", "v5.55.4, 21 декабря 2026"],
              ["Habo", "GPL-3.0", "6 мая 2026 (master)", "v4.0.0-foss, 2 октября 2026"],
              ["Loop Habit Tracker", "GPL-3.0", "22 октября 2026 (dev)", "v2.3.2, 17 октября 2026"],
              ["OpenHabitTracker", "GPL-3.0", "29 декабря 2026 (main)", "1.2.8, 28 декабря 2026"],
              ["Table Habit", "Apache-2.0", "23 декабря 2026 (main)", "v1.27.30+219, 23 декабря 2026"],
            ],
          },
        ],
      },
      {
        heading: "Каждое приложение",
        blocks: [
          {
            kind: "entry",
            title: "Beaver Habit Tracker",
            facts: [
              ["Где работает", "в браузере, на вашем сервере (Docker); приложение для iOS и iPadOS в App Store; облачный сервис beaverhabits.com с бесплатным тарифом, а неограниченное число привычек входит в платную бессрочную лицензию за $9,90[1][2]"],
              ["Данные", "при своей установке — на вашем сервере, в базе SQLite или в файле JSON[1]; где их хранит облачный сервис, не указано ни в README, ни на сайте, ни в политике конфиденциальности, ни в вики"],
              ["Аккаунт", "в своей установке есть вход, и его можно отключить настройкой TRUSTED_LOCAL_EMAIL[1]; для облачного сервиса аккаунт нужен, в нём регистрируются[2][3]; приложение для iOS работает без аккаунта; синхронизируется через iCloud по платной подписке или со своим сервером, если войти в него[4]"],
              ["Экспорт", "экспорт и импорт в открытом формате JSON — собственном формате приложения[2][5]; есть и REST API[1][2]"],
            ],
            fits: "Подходит, если у вас уже есть домашний сервер и нужен трекер в браузере, который можно связать с другими инструментами через API.",
            notFits: "Не лучший выбор, если нужно приложение для Android или не хочется держать сервер или пользоваться облачным сервисом.",
          },
          {
            kind: "entry",
            title: BRAND_NAME,
            facts: [
              ["Где работает", "в любом современном браузере; ставится как веб-приложение на телефон или компьютер. Приложения в магазинах и виджетов на экране нет[6]"],
              ["Данные", "на сервере Daylab, поэтому для синхронизации нужен интернет; отметки без сети отправляются позже. Свою копию можно поднять на Supabase и Vercel[6]"],
              ["Аккаунт", "чтобы попробовать, не нужен (несохранённые данные гостя удаляются через 7 дней без активности); для опытов нужен[6]"],
              ["Экспорт", "отметки в CSV, а всё целиком — в открытом формате JSON (daylab.checkins/v0)[6]"],
              ["Чем отличается", "случайные опыты на себе, по 28 ночей, и серии, которые переживают пропуск[6]"],
              ["Проект", "начат в ноябре 2026 года, ведёт его один человек[6]"],
            ],
            fits: "Подходит, если хочется проверить, меняет ли привычка самочувствие по утрам, а не только считать дни, и приложение в браузере вас устраивает.",
            notFits: "Не лучший выбор, если нужно нативное приложение с виджетами, трекер, которому не нужен сервер, или проект с долгой историей и командой.",
          },
          {
            kind: "entry",
            title: "Habitica",
            facts: [
              ["Где работает", "сайт habitica.com; приложения для Android и iOS — в отдельных репозиториях[7]"],
              ["Чем отличается", "привычки как ролевая игра: вы получаете уровни, теряете здоровье и зарабатываете золото на снаряжение[7]"],
              ["Аккаунт", "нужен; регистрация бесплатная[8]"],
              ["Свой сервер", "README описывает только локальную установку для разработки и тестов[7]"],
              ["Участие", "приём публичных pull request’ов приостановлен с 4 августа 2026[7]"],
            ],
            fits: "Подходит, если вас держат игровые награды и нужен готовый сервис с приложениями в магазинах.",
            notFits: "Не лучший выбор, если хотите запускать его сами или нужен спокойный трекер без игры.",
          },
          {
            kind: "entry",
            title: "Habo",
            facts: [
              ["Где работает", "Android и iOS[9]"],
              ["Аккаунт", "приложению не нужен; для синхронизации нужен, и на своём сервере тоже[9][10][12]"],
              ["Синхронизация", "между устройствами со сквозным шифрованием, с версии Habo 4.0. Готовая синхронизация Habo Sync — подписка в приложении, $1,99 в месяц или $9,99 в год; на своём сервере Supabase — бесплатно[9][11]. В обоих случаях нужен аккаунт: Habo Sync запрашивает email[12], а на своём сервере регистрируются по email и паролю[10]"],
              ["Без сети", "работает без интернета[9]"],
              ["Экспорт", "экспорт и резервные копии[9]"],
            ],
            fits: "Подходит, если нужно простое приложение для телефона без аккаунта. Для синхронизации между устройствами аккаунт придётся завести: с платной Habo Sync или бесплатно на своём сервере Supabase.",
            notFits: "Не лучший выбор, если вы хотите отмечать привычки на компьютере или в браузере.",
          },
          {
            kind: "entry",
            title: "Loop Habit Tracker",
            facts: [
              ["Где работает", "Android: Google Play, F-Droid или APK со страницы релизов[13][14]"],
              ["Аккаунт", "не нужен; работает без интернета[13]"],
              ["Синхронизация", "между устройствами не описана ни в README, ни на сайте, ни в его политике конфиденциальности, ни в FAQ, ни в документации. FAQ советует встроенную резервную копию Android: она восстанавливает данные на новом телефоне, но, как предупреждает FAQ, бывает ненадёжной и удаляется вместе с приложением; полную копию можно сохранить и вручную[13][15]"],
              ["Виджеты", "есть, на главном экране[13]"],
              ["Экспорт", "CSV и SQLite[13]"],
            ],
            fits: "Подходит, если у вас Android и нужен быстрый трекер без интернета, с виджетами и подробными графиками.",
            notFits: "Не лучший выбор, если у вас iPhone или компьютер или привычки нужны на нескольких устройствах.",
          },
          {
            kind: "entry",
            title: "OpenHabitTracker",
            facts: [
              ["Где работает", "Windows, Linux, Android, iOS, macOS, браузер и ваш сервер (Docker)[16]"],
              ["Аккаунт", "в приложении нет: данные остаются на устройстве и синхронизируются только с сервером, который вы запускаете сами. На этом сервере есть логин и пароль администратора, они задаются в его настройках[16]"],
              ["Чем отличается", "заметки, задачи и привычки в одном приложении; привычку мерят тем, насколько она просрочена, а не серией[16]"],
              ["Экспорт", "JSON, YAML, TSV и Markdown, а также импорт из Loop, Habitica и других[16]"],
            ],
            fits: "Подходит, если нужны заметки, задачи и привычки вместе на любой платформе, с синхронизацией через свой сервер.",
            notFits: "Не лучший выбор, если нужен трекер только привычек, построенный вокруг серий.",
          },
          {
            kind: "entry",
            title: "Table Habit",
            facts: [
              ["Где работает", "Android, iOS, macOS, Windows и Linux: Google Play, App Store, F-Droid, Flathub и Microsoft Store[17]"],
              ["Аккаунт", "не нужен; работает без интернета[17]"],
              ["Синхронизация", "через WebDAV: Nextcloud, Koofr или ваш сервер[17]"],
              ["Экспорт", "импорт и экспорт JSON, перенос из Loop[17]"],
              ["Виджеты", "виджеты на главном экране iOS; прогресс и отметки в них — в бете[17]"],
            ],
            fits: "Подходит, если нужен один трекер на телефонах и компьютерах с синхронизацией через выбранное вами хранилище WebDAV.",
            notFits: "Не лучший выбор, если хочется открывать привычки в браузере: веб-версии в README нет.",
          },
        ],
      },
      {
        heading: `Когда ${BRAND_NAME} — не лучший выбор`,
        blocks: [
          {
            kind: "list",
            items: [
              { title: "Приложение для Android с виджетами и без интернета", text: "Loop Habit Tracker.[13]" },
              { title: "Приложение для iPhone без аккаунта", text: "Habo или Table Habit.[9][17]" },
              { title: "Синхронизация через свой сервер", text: "Beaver Habit Tracker, Habo (свой Supabase), OpenHabitTracker или Table Habit (WebDAV).[1][9][16][17]" },
              { title: "Игра с наградами", text: "Habitica.[7]" },
              { title: "Заметки и задачи рядом с привычками", text: "OpenHabitTracker.[16]" },
            ],
          },
          {
            kind: "p",
            text: `${BRAND_NAME} проводит случайные опыты на себе; в README остальных шести мы такого не нашли. Как устроен такой опыт, рассказано в статье [«Как понять, помогает ли вам привычка»](/guides/does-this-habit-work).`,
          },
        ],
      },
    ],
    tryTitle: `Попробуйте ${BRAND_NAME}`,
    tryText: `${BRAND_NAME} работает в браузере. Демо можно посмотреть без регистрации, для опытов нужен бесплатный аккаунт.`,
    tryPrimary: "Посмотреть демо",
    trySecondary: "Посмотреть опыты",
    sourcesTitle: "Источники",
    checked: (date) => `Масрур Мансуров, автор ${BRAND_NAME} · источники проверены ${date}`,
    sourceNotes: [
      "README, файл лицензии и страница релизов.",
      "Официальный сайт: тарифы, приложение для iOS, экспорт.",
      "Политика конфиденциальности облачного сервиса: аккаунты.",
      "Страница конфиденциальности приложения для iOS: без аккаунта; iCloud по подписке или синхронизация со своим сервером.",
      "Вики проекта: формат экспорта.",
      "README, документация, файл лицензии; релизов на GitHub нет.",
      "README, файл лицензии и страница релизов.",
      "Тексты регистрации сайта habitica.com, хранятся в репозитории.",
      "README, файл лицензии и страница релизов.",
      "Шаг 7 инструкции для своего сервера: регистрация по email и паролю.",
      "Официальная страница подписки на синхронизацию.",
      "Политика конфиденциальности, разделы 2 и 2.1: аккаунт для Backup & Sync.",
      "README, файл лицензии и страница релизов.",
      "Официальный сайт и его политика конфиденциальности.",
      "Официальные частые вопросы, ссылка на них есть на сайте.",
      "README, файл лицензии и страница релизов.",
      "README, файл лицензии и страница релизов.",
    ],
  },
}
