import { BRAND_NAME } from "../lib/brand"
import { englishUntilTranslated, type Locale } from "@/i18n"

export type LegalDoc = {
  title: string
  updated: string
  intro: string
  /** The search snippet, when the intro is too long for one (about 160 characters at most). */
  description?: string
  sections: { heading: string; paragraphs?: string[]; items?: string[] }[]
}

export const LEGAL_UPDATED = "2026-12-27"
export const CONTACT_URL = "https://github.com/MasrurMansurov/daylab/issues"

const privacy: Record<Locale, LegalDoc> = englishUntilTranslated({
  en: {
    title: "Privacy Policy",
    updated: "Last updated",
    intro:
      `${BRAND_NAME} is a free habit tracker built and run by Masrur Mansurov as a personal project. This policy explains what data the app stores, why, who processes it and how you stay in control of it. We don't sell your data and we don't show ads.`,
    description: `What data ${BRAND_NAME} stores and why, every cookie it sets, who processes your data and how to export or delete it. We don't sell data or show ads.`,
    sections: [
      {
        heading: "What we collect",
        items: [
          "Account: your email address and a securely hashed password, or your basic GitHub/Google profile (name, email, avatar) if you sign in with them.",
          "Profile: username, display name, bio, profile photo and whether your profile is public.",
          "Your activity: habits, check-ins, notes on check-ins and the people you follow. Every change to a check-in (made, made as the mini version, taken back, and whether it came from the app, a notification or steps) is kept as a log; only you see it, and it is in your JSON export.",
          "How you feel: the mood and energy ratings (1–5) you give a day. Only you see them; they are used to compare days with and without a habit.",
          "Experiments (Lab), if you join one: which experiment, each run's season dates, the random layout of your nights, your optional \"did it happen?\" answers and your decision afterwards (keep, drop or run it again). Only you see them; your result is worked out from them and your ratings.",
          "Profile rewards: the occasional banner or accent color you receive after a check-in, and the day you got it.",
          "Pacts and challenges: who you invite, which habit you commit and your check-in days for it. Proof photos and notes you add to a pact check-in.",
          "Reminders: the time, time zone and language you choose, and the push subscription your browser creates when you turn reminders on.",
          "Where you came from the first time: the site that sent you or the tag in the link you followed (utm_source or ref), and the first page you opened. It is saved with your account (or your guest data) when you start using the app.",
          "Some of your actions in the app, each with its time and a few details (for example, which experiment): sending, opening or accepting an invite; opening Share and sharing; viewing and sharing your year in review; starting the demo and saving it as an account; your first habit on the start screen; joining an experiment, opening its result and your decision; joining the open challenge; the fresh-start suggestions you saw and what you did with them. They are kept with your account and deleted with it.",
          "Usage statistics: anonymous page views and performance metrics (Vercel Web Analytics and Speed Insights). They use no cookies and don't identify you.",
        ],
      },
      {
        heading: "Why we use it",
        items: [
          "To run the service: sign you in, save your habits and show your stats and streaks.",
          "To send the reminders you asked for, and only on days with unfinished habits.",
          "To show your public profile to others — only if you made it public.",
          "To find bugs and keep the app fast.",
          "To understand where people come from and which features they use. Not for advertising: we don't sell this data or pass it to anyone except the services listed below that Daylab runs on.",
        ],
        paragraphs: ["The legal basis is the performance of our agreement with you (the Terms) and, for analytics, our legitimate interest in a working service."],
      },
      {
        heading: "What other people can see",
        paragraphs: [
          "By default your profile is private. If you make it public, anyone with the link can see your name, photo, bio, active habits, streaks, activity heatmap and earned achievements. Notes, archived habits and your email are never public.",
          "In a pact or a challenge, the other members see your name, photo and your check-in days for the one habit you committed — even if your profile is private. A proof photo or note is visible only to your pact partner, and only after they've checked in that day themselves.",
        ],
      },
      {
        heading: "Who processes your data",
        items: [
          "Supabase — database, sign-in and file storage, hosted in Frankfurt, Germany (EU).",
          "Vercel — hosting; server code runs in Frankfurt, pages are delivered through a global network.",
          "GitHub or Google — only if you choose to sign in with them.",
          "Your browser's push service (e.g. Google, Apple, Mozilla) — to deliver reminders.",
          "Anthropic (Claude) — only if you ask for the AI letter of the week: the names of habits that aren't private, that week's numbers and your average mood and energy (no notes, photos or email).",
          "Resend — sends our emails: confirming your address, a new password, a change of address. It receives your email address and the message.",
          "Have I Been Pwned — checks whether your new password has appeared in a data leak, when you sign up, save a guest's progress as an account or set a new password. We never send the password: the service gets only the first 5 characters of its SHA-1 hash and doesn't learn who you are.",
        ],
        paragraphs: ["These providers, except Have I Been Pwned, process data on our behalf under their own data-protection terms. Have I Been Pwned receives no personal data from us: only the start of a hash that matches many passwords."],
      },
      {
        heading: "Cookies and local storage",
        items: [
          "Session cookie (sb-…-auth-token): keeps you signed in, as an account or a guest. It is removed when you sign out, and lasts at most 400 days.",
          "Language cookie (NEXT_LOCALE): the language you chose, for 1 year.",
          "Time zone cookie (tz): your time zone, so that the app counts your \"today\" by your clock. 1 year.",
          "Source cookie (st_attr): where you came from the first time (the site or the tag in the link, and the first page). 90 days; when you start using the app, it is saved with your account.",
          "Invite cookie (st_invite): the invite link you opened, so that after signing up you and the person who invited you are connected. 30 days.",
        ],
        paragraphs: [
          "These are all the cookies the site sets. None of them is for advertising, and no other company sets cookies on the site; Vercel's statistics use none.",
          "The app also keeps a few things in your browser's local storage, and they stay on your device: your light/dark theme, whether the sidebar is folded, check-ins made offline until they are sent, the reminder sound setting, the hints you've already seen, the year in pixels you fill in on the site, and short notes for the current visit. Pages you opened are kept in the browser's cache so that they open offline.",
        ],
      },
      {
        heading: "How long we keep it",
        paragraphs: [
          "We keep your data while your account exists. When you delete your account, your profile, habits, check-ins, notes, mood and energy ratings, experiments, profile rewards, follows, reminders and photo are deleted immediately; copies may remain in hosting providers' backups for a short time before they are overwritten.",
          "Where you came from and your actions in the app are kept with your account and deleted with it. Cookies last as long as listed above.",
          "Proof photos in pacts are kept for 30 days, and removed sooner when the pact ends.",
          "Guest mode (no sign-up): your habits and check-ins are deleted after 7 days without activity (a check-in, an undo or a new habit), and at the latest 60 days after you started. Saving your progress as an account keeps them. When a guest is deleted, we keep only anonymous first-week statistics: how you started (a starter habit, the demo or sign-up), the first day, the time to the first check-in, which of the first days had check-ins and whether the guest became an account — no account, email or habit names.",
        ],
      },
      {
        heading: "Your rights and controls",
        items: [
          "Access and download: Settings → Your data → Export CSV.",
          "Correct: edit your profile and habits at any time.",
          "Delete: Settings → Your data → Delete account.",
          "Make your profile private or turn reminders off in Settings.",
          "Depending on where you live (e.g. GDPR in the EU) you may also object to processing or complain to your data-protection authority.",
        ],
      },
      {
        heading: "Children",
        paragraphs: [`${BRAND_NAME} is not intended for children under 16. If you believe a child has created an account, contact us and we'll delete it.`],
      },
      {
        heading: "Changes and contact",
        paragraphs: [
          "If this policy changes, we'll update the date above; significant changes will be announced in the app. Questions or requests: open an issue in the project's GitHub repository (link below).",
        ],
      },
    ],
  },
  ru: {
    title: "Политика конфиденциальности",
    updated: "Обновлено",
    intro:
      `${BRAND_NAME} — бесплатный трекер привычек, личный проект Масрура Мансурова. Здесь описано, какие данные хранит приложение, зачем, кто их обрабатывает и как вы ими управляете. Мы не продаём данные и не показываем рекламу.`,
    description: `Какие данные хранит ${BRAND_NAME} и зачем, все cookie, кто обрабатывает данные и как их выгрузить или удалить. Мы не продаём данные и не показываем рекламу.`,
    sections: [
      {
        heading: "Какие данные мы собираем",
        items: [
          "Аккаунт: email и надёжно захешированный пароль либо базовый профиль GitHub/Google (имя, email, аватар), если вы входите через них.",
          "Профиль: имя пользователя, отображаемое имя, описание, фото и настройка публичности.",
          "Ваша активность: привычки, отметки, заметки к отметкам и люди, на которых вы подписаны. Каждое изменение отметки (поставлена, поставлена мини-версией, снята, и откуда — из приложения, уведомления или шагов) хранится как журнал; его видите только вы, и он входит в экспорт JSON.",
          "Самочувствие: оценки настроения и энергии (1–5), которые вы ставите дню. Их видите только вы; они нужны, чтобы сравнить дни с привычкой и без неё.",
          "Опыты (Lab), если вы участвуете: какой опыт, даты сезона каждого прогона, случайная раскладка ваших ночей, необязательные ответы «получилось» и ваше решение после (оставить, бросить или повторить). Их видите только вы; по ним и вашим оценкам считается ваш результат.",
          "Награды профиля: баннер или цвет акцента, который изредка приходит после отметки, и день, когда он пришёл.",
          "Пакты и челленджи: кого вы приглашаете, какую привычку выбрали и дни отметок по ней. Фото и заметки-доказательства, которые вы прикладываете к отметке в пакте.",
          "Напоминания: выбранные время, часовой пояс и язык, а также push-подписка, которую создаёт браузер при включении напоминаний.",
          "Откуда вы пришли в первый раз: сайт, с которого вы перешли, или метка в ссылке (utm_source или ref) и первая открытая страница. Это сохраняется вместе с аккаунтом (или гостевыми данными), когда вы начинаете пользоваться приложением.",
          "Отдельные действия в приложении, каждое со временем и несколькими подробностями (например, какой опыт): отправка, открытие и принятие приглашения; открытие «Поделиться» и сама отправка; просмотр итогов года и их отправка; запуск демо и его сохранение в аккаунт; первая привычка на стартовом экране; вход в опыт, открытие его результата и ваше решение; вход в открытый челлендж; показанные предложения нового старта и что вы с ними сделали. Они хранятся вместе с аккаунтом и удаляются вместе с ним.",
          "Статистика использования: анонимные просмотры страниц и показатели скорости (Vercel Web Analytics и Speed Insights). Они не используют cookie и не определяют вас лично.",
        ],
      },
      {
        heading: "Зачем мы их используем",
        items: [
          "Чтобы сервис работал: вход, сохранение привычек, статистика и серии.",
          "Чтобы присылать напоминания, которые вы включили, — и только в дни, когда остались невыполненные привычки.",
          "Чтобы показывать ваш публичный профиль другим — только если вы сделали его публичным.",
          "Чтобы находить ошибки и поддерживать скорость приложения.",
          "Чтобы понимать, откуда приходят люди и чем они пользуются. Не для рекламы: мы не продаём эти данные и не передаём их никому, кроме сервисов из списка ниже, на которых работает Daylab.",
        ],
        paragraphs: ["Основание — исполнение соглашения с вами (Условий использования), а для аналитики — наш законный интерес в исправной работе сервиса."],
      },
      {
        heading: "Что видят другие",
        paragraphs: [
          "По умолчанию профиль закрыт. Если сделать его публичным, любой со ссылкой увидит имя, фото, описание, активные привычки, серии, карту активности и полученные достижения. Заметки, архивные привычки и email никогда не публикуются.",
          "В пакте или челлендже другие участники видят ваше имя, фото и дни отметок по одной выбранной привычке — даже если профиль закрыт. Фото или заметку-доказательство видит только партнёр по пакту, и только после того, как сам отметится в этот день.",
        ],
      },
      {
        heading: "Кто обрабатывает данные",
        items: [
          "Supabase — база данных, вход и хранение файлов; серверы во Франкфурте (Германия, ЕС).",
          "Vercel — хостинг; серверный код работает во Франкфурте, страницы доставляются через глобальную сеть.",
          "GitHub или Google — только если вы входите через них.",
          "Push-сервис вашего браузера (например, Google, Apple, Mozilla) — для доставки напоминаний.",
          "Anthropic (Claude) — только если вы попросите ИИ-письмо недели: названия неприватных привычек, цифры этой недели и средние оценки настроения и энергии (без заметок, фото и email).",
          "Resend — отправляет письма: подтверждение почты, новый пароль, смена адреса. Получает ваш email и текст письма.",
          "Have I Been Pwned — проверяет, не встречался ли ваш новый пароль в утечках: при регистрации, при сохранении гостя в аккаунт и при установке нового пароля. Пароль мы не отправляем: сервис получает только первые 5 символов его хеша SHA-1 и не узнаёт, кто вы.",
        ],
        paragraphs: ["Эти компании, кроме Have I Been Pwned, обрабатывают данные по нашему поручению в соответствии со своими условиями защиты данных. Have I Been Pwned не получает от нас личных данных: только начало хеша, которое совпадает у множества паролей."],
      },
      {
        heading: "Cookie и локальное хранилище",
        items: [
          "Cookie сессии (sb-…-auth-token): чтобы вы оставались в аккаунте или в гостевом режиме. Удаляется при выходе и живёт не дольше 400 дней.",
          "Cookie языка (NEXT_LOCALE): выбранный язык, 1 год.",
          "Cookie часового пояса (tz): ваш часовой пояс, чтобы приложение считало «сегодня» по вашим часам. 1 год.",
          "Cookie источника (st_attr): откуда вы пришли в первый раз (сайт или метка в ссылке и первая страница). 90 дней; когда вы начинаете пользоваться приложением, сохраняется вместе с аккаунтом.",
          "Cookie приглашения (st_invite): ссылка-приглашение, которую вы открыли, чтобы после регистрации связать вас с тем, кто пригласил. 30 дней.",
        ],
        paragraphs: [
          "Других cookie сайт не ставит. Ни одна из них не нужна для рекламы, и другие компании не ставят cookie на сайте; статистика Vercel их не использует.",
          "Ещё приложение хранит немного данных в локальном хранилище браузера, и они остаются на вашем устройстве: светлую или тёмную тему, свёрнута ли боковая панель, отметки, сделанные без сети, пока они не отправлены, настройку звука напоминаний, подсказки, которые вы уже видели, год в пикселях, который вы заполняете на сайте, и короткие пометки для текущего визита. Открытые страницы хранятся в кэше браузера, чтобы открываться без сети.",
        ],
      },
      {
        heading: "Сколько мы храним данные",
        paragraphs: [
          "Пока существует ваш аккаунт. При удалении аккаунта профиль, привычки, отметки, заметки, оценки самочувствия, опыты, награды профиля, подписки, напоминания и фото удаляются сразу; копии могут недолго оставаться в резервных копиях хостинг-провайдеров, пока не будут перезаписаны.",
          "То, откуда вы пришли, и ваши действия в приложении хранятся вместе с аккаунтом и удаляются вместе с ним. Сроки cookie указаны выше.",
          "Фото-доказательства в пактах хранятся 30 дней и удаляются раньше, если пакт завершён.",
          "Гостевой режим (без регистрации): привычки и отметки удаляются после 7 дней без активности (отметка, её отмена или новая привычка) и не позже чем через 60 дней после начала. Если сохранить прогресс в аккаунт, они остаются. После удаления гостя остаётся только анонимная статистика первой недели: как начали (крошечная привычка, демо или регистрация), первый день, время до первой отметки, в какие из первых дней были отметки и стал ли гость аккаунтом — без аккаунта, почты и названий привычек.",
        ],
      },
      {
        heading: "Ваши права и управление данными",
        items: [
          "Получить и скачать данные: Настройки → Ваши данные → Экспорт в CSV.",
          "Исправить: профиль и привычки можно изменить в любой момент.",
          "Удалить: Настройки → Ваши данные → Удалить аккаунт.",
          "Сделать профиль закрытым или выключить напоминания — в Настройках.",
          "В зависимости от вашей страны (например, GDPR в ЕС) вы также можете возразить против обработки или обратиться в орган по защите данных.",
        ],
      },
      {
        heading: "Дети",
        paragraphs: [`${BRAND_NAME} не предназначен для детей младше 16 лет. Если ребёнок создал аккаунт, напишите нам — мы его удалим.`],
      },
      {
        heading: "Изменения и связь",
        paragraphs: [
          "При изменении политики мы обновим дату выше; о существенных изменениях сообщим в приложении. Вопросы и запросы — через issue в GitHub-репозитории проекта (ссылка ниже).",
        ],
      },
    ],
  },
})

const terms: Record<Locale, LegalDoc> = englishUntilTranslated({
  en: {
    title: "Terms of Use",
    updated: "Last updated",
    intro:
      `These terms apply when you use ${BRAND_NAME}. By creating an account you agree to them. In short: it's a free personal project, use it fairly, your data is yours.`,
    sections: [
      {
        heading: "The service",
        paragraphs: [
          `${BRAND_NAME} is provided free of charge by Masrur Mansurov. Features may change, and the service may be paused or discontinued; if it is shut down we'll give reasonable notice so you can export your data.`,
        ],
      },
      {
        heading: "Your account",
        items: [
          "You must be at least 16 years old.",
          "Keep your password safe — you're responsible for activity in your account.",
          "One person per account; don't impersonate others or pick misleading usernames.",
        ],
      },
      {
        heading: "Your content",
        paragraphs: [
          "Habits, notes, your profile and photo stay yours. You give us only the permission needed to store and display them as the app works — including on your public profile if you enable it. You can export or delete everything at any time.",
        ],
      },
      {
        heading: "Acceptable use",
        items: [
          "No illegal, hateful or harassing content in usernames, bios, photos or habit names.",
          "Don't try to access other people's data, break security or overload the service.",
          "Don't use automated tools to create accounts or scrape profiles.",
        ],
        paragraphs: ["We may remove content or suspend accounts that break these rules."],
      },
      {
        heading: "Source code and brand",
        paragraphs: [
          `The app's source code is open under the MIT License. The ${BRAND_NAME} name and logo identify this service; please don't present a copy as the official ${BRAND_NAME}.`,
        ],
      },
      {
        heading: "No warranty, limited liability",
        paragraphs: [
          `The service is provided "as is" without warranties of any kind. To the extent permitted by law, we're not liable for lost data, missed reminders or indirect damages. ${BRAND_NAME} is a motivation tool, not medical or psychological advice.`,
        ],
      },
      {
        heading: "Ending your use",
        paragraphs: ["You can stop at any time by deleting your account in Settings."],
      },
      {
        heading: "Changes and contact",
        paragraphs: [
          "We may update these terms; the date above shows the latest version, and significant changes will be announced in the app. Questions: open an issue in the project's GitHub repository (link below).",
        ],
      },
    ],
  },
  ru: {
    title: "Условия использования",
    updated: "Обновлено",
    intro:
      `Эти условия действуют, когда вы пользуетесь ${BRAND_NAME}. Создавая аккаунт, вы их принимаете. Коротко: это бесплатный личный проект, пользуйтесь честно, ваши данные принадлежат вам.`,
    sections: [
      {
        heading: "Сервис",
        paragraphs: [
          `${BRAND_NAME} предоставляется бесплатно Масруром Мансуровым. Функции могут меняться, работа сервиса может быть приостановлена или прекращена; о закрытии мы заранее предупредим, чтобы вы успели выгрузить данные.`,
        ],
      },
      {
        heading: "Ваш аккаунт",
        items: [
          "Вам должно быть не меньше 16 лет.",
          "Берегите пароль — вы отвечаете за действия в своём аккаунте.",
          "Один аккаунт — один человек; не выдавайте себя за других и не выбирайте вводящие в заблуждение имена.",
        ],
      },
      {
        heading: "Ваш контент",
        paragraphs: [
          "Привычки, заметки, профиль и фото остаются вашими. Вы даёте нам только разрешение, необходимое для их хранения и показа в приложении — в том числе в публичном профиле, если вы его включили. Вы можете выгрузить или удалить всё в любой момент.",
        ],
      },
      {
        heading: "Допустимое использование",
        items: [
          "Никакого незаконного, оскорбительного или травлящего контента в именах, описаниях, фото и названиях привычек.",
          "Не пытайтесь получить доступ к чужим данным, обойти защиту или перегрузить сервис.",
          "Не используйте автоматические средства для создания аккаунтов или сбора профилей.",
        ],
        paragraphs: ["Мы можем удалить контент или заблокировать аккаунт за нарушение этих правил."],
      },
      {
        heading: "Исходный код и бренд",
        paragraphs: [
          `Исходный код приложения открыт по лицензии MIT. Название и логотип ${BRAND_NAME} обозначают этот сервис; пожалуйста, не выдавайте копию за официальный ${BRAND_NAME}.`,
        ],
      },
      {
        heading: "Без гарантий, ограничение ответственности",
        paragraphs: [
          `Сервис предоставляется «как есть», без каких-либо гарантий. В пределах, допустимых законом, мы не отвечаем за потерю данных, пропущенные напоминания и косвенный ущерб. ${BRAND_NAME} — инструмент мотивации, а не медицинская или психологическая консультация.`,
        ],
      },
      {
        heading: "Прекращение использования",
        paragraphs: ["Вы можете перестать пользоваться сервисом в любой момент, удалив аккаунт в Настройках."],
      },
      {
        heading: "Изменения и связь",
        paragraphs: [
          "Мы можем обновлять условия; дата выше показывает актуальную версию, о существенных изменениях сообщим в приложении. Вопросы — через issue в GitHub-репозитории проекта (ссылка ниже).",
        ],
      },
    ],
  },
})

export const LEGAL = { privacy, terms }
export type LegalKind = keyof typeof LEGAL
