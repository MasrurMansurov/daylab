# Испанский (es) для Daylab: план

Языки Daylab: английский (основной, по умолчанию), русский, испанский. Глоссарий: [glossary.md](glossary.md).

Правило основателя от 29 декабря 2026 (заменяет прежние сроки и отдельные «да»): каждая готовая часть выходит сразу — проверки зелёные → слияние в main → push → деплой → проверка на живом сайте → короткий отчёт; пушит Claude. Остановиться и спросить — только для записи в production-базу (миграция), шаблонов писем, флага es, секретов; для всего, что касается идущего январского опыта (жребий, вопрос об оценке, напоминания, анализ, lab.ts, lab-day.ts, lab-copy.ts, actions/lab.ts); при красных проверках или поломке на живом сайте (тогда сначала откат на прошлый деплой). Для испанского: код уходит в main с выключенным флагом, как только готов; перевод (2в) включается сразу, когда готов, — но миграция, шаблоны и флаг требуют согласия основателя; функцию send-reminders до 1 февраля не деплоим (она несёт напоминания опыта), до этого push для испанцев идут по-английски.

## Решения основателя (29 декабря 2026)

1. Формат: `es` — Intl-тег `es`, og `es_ES`, hreflang `es` (es-419 в hreflang Google не поддерживает). Браузеры es-MX, es-419 и любые es-* ведут на /es.
2. Вычитка: минимум один носитель, его ищет основатель. В испанских privacy и terms — строка, что при расхождении действует английская версия. EN и RU не меняются.
3. Замороженные файлы (src/proxy.ts, public/sw.js, send-reminders) в ветке менять можно. С 29 декабря — по новому правилу: proxy и sw.js уходят в main вместе с кодом (опыт они не трогают), send-reminders не деплоится до 1 февраля.
4. Push: переводим новые тексты из docs/release/push-texts.md, ключи, которых там нет, — из функции.
5. Ссылки на /guides на страницах es скрыты.
6. База: расширенный check (`'en','ru','es'`), без таблицы app_locales.
7. Термины — в glossary.md (protector de racha, rastreador de hábitos в title/description/H1, без «computadora», sorteo, «…», ранги без рода).

## Этапы

- **2а — каркас без перевода** (сделан в ветке i18n-es, см. ниже).
- **2б — миграция, push, письма, sw.js, письмо недели** (сделан; код в main с выключенным флагом; миграция, шаблоны, функция и флаг в production не применены).
- **2в — перевод** (сделан 30 декабря, черновик до вычитки носителем): весь словарь (es.ts), шаблоны привычек, privacy и terms со строкой о приоритете английской версии, слоган, испанские основы для подбора опыта; e2e на /es, 320 px. Код — в main с выключенным флагом; включение — после «да» основателя на миграцию, шаблоны писем и флаг.
- 2г — проверка и вычитка носителем.
Каждый этап выходит, как только готов (правило выше).

## Этап 2а: что сделано

- `src/i18n/locales.ts` — одна таблица языков (имя, Intl, og, дни недели, типографика, `notYet`), `localesOf(path)` — языки, на которых есть страница; `englishUntilTranslated` — английский текст на месте испанского до этапа 2в.
- Флаг сборки `NEXT_PUBLIC_LOCALE_ES=1`, по умолчанию выключен. Без него: только en и ru, те же адреса, sitemap, hreflang, robots, нет испанского в переключателе, испанский браузер получает /en, `/es/…` отвечает 404 (без цикла). Доказательство: src/i18n/locales.test.ts и e2e/i18n-es.spec.ts (часть «Spanish off»).
- С флагом: /es на всех страницах, кроме /guides (404, нет в hreflang и sitemap, ссылки скрыты); `es-*` браузеры → /es; все закрытые разделы → /es/login; robots закрывает /es/… приложения; язык пишется в метаданные пользователя (signUp, гость, смена языка) для писем. Проверка: e2e/i18n-es.spec.ts с `NEXT_PUBLIC_LOCALE_ES=1`.
- Регулярки: matcher в src/proxy.ts и заголовки в next.config.ts знают все языки (буквальные строки), остальные строятся из включённых языков во время работы; src/i18n/locale-routes.test.ts падает, если язык где-то пропущен.
- Словарь `es.ts` = английский; шаблоны привычек, privacy и terms — английские на месте испанских; статьи на испанском не открываются.
- Не включать флаг в production до миграции 2б: сейчас база не примет `'es'` в reminder_settings.locale и weekly_letters.locale.

## Этап 2б: что сделано (29 декабря)

Код — в main с выключенным флагом (29 декабря). Миграция, шаблоны, функция и флаг в production не применены. Выкат и откат — [docs/release/es.md](../release/es.md).

- Миграция `supabase/migrations/20261229000000_spanish.sql`: check `('en','ru','es')` в reminder_settings и weekly_letters (по имени ограничения; имена в production сверены 29 декабря); `seed_demo` с испанской веткой (любой другой язык — английский, как раньше); `translit_ru` понимает латинские буквы с акцентами («José Muñoz» → jose_munoz), русские имена как раньше. Проверено на чистой локальной базе (полный e2e) и на базе с данными en и ru (миграция поверх: строки и демо en/ru не изменились, права — только своя строка).
- Язык аккаунта для писем — `user_metadata.daylab_locale`, не `locale`: при каждом входе через Google или GitHub Supabase копирует поля провайдера в user_metadata, и среди них есть `locale` (GoTrue: Claims.Locale). Google его сегодня не заполняет, LinkedIn и OIDC — заполняют. Пишется: регистрация, гость, явная смена языка, первый вход через Google или GitHub (/auth/callback, если языка ещё нет). Только с флагом.
- Письма: supabase/templates/*.html и темы в supabase/config.jsonc — `{{ $l := printf "%v" .Data.daylab_locale }}{{ if eq $l "es" }}…испанский…{{ else }}нынешнее письмо без изменений{{ end }}`. Проверено в Mailpit на GoTrue v2.199.0 и v2.200.0 (версия production): всё, что не es, совпадает с нынешним байт в байт (38 из 38).
- Push: `supabase/functions/send-reminders/text-es.ts` (все ключи; изменённые — с новых текстов docs/release/push-texts.md, там колонка ES), `LAB_TONIGHT_B.es` в lab.ts, `asLocale` знает es. RU и EN в функции не тронуты. `deno check` проходит; src/lib/push-es.test.ts сверяет ключи и число аргументов с английскими.
- sw.js: страница «нет сети» на испанском для /es/…; для остальных — прежняя, имя кэша прежнее (`daylab-v2`).
- Письмо недели: правило для es — в `letterPrompt`, `LETTER_SYSTEM` без изменений. Само письмо выключено (в Vercel нет ANTHROPIC_API_KEY).
- Все испанские тексты 2б — в glossary.md, «Проверить с носителем».

## 1. Где нужен испанский

| Часть | Где | Объём EN |
|---|---|---|
| Словарь интерфейса | src/i18n/dictionaries/en.ts → новый es.ts (тип Dictionary) | ~1 440 строк, ~8 000 слов |
| Тексты опытов | там же, разделы lab, experiments, home (лежат в словаре; lab-copy.ts читает их и не меняется) | входят в словарь |
| Шаблоны привычек (8) | src/content/habit-guides.ts: GUIDES, GUIDE_PAGE_COPY | ~130 строк, ~1 400 слов |
| Privacy и Terms | src/content/legal.ts | ~80 строк, ~1 700 слов |
| Статьи (3) и /guides | src/content/articles/* | ~270 строк, ~3 200 слов — не в первом выпуске |
| Слоган | src/lib/brand.ts:19 BRAND_TAGLINE | 1 |
| Подбор опыта по названию привычки | src/lib/lab-match.ts:9–16 (ключевые слова RU/EN) | ~30 слов |
| Письма Supabase | supabase/templates/confirmation, recovery, email_change (сейчас RU + EN в одном письме) | ~15 строк |
| Push-напоминания | supabase/functions/send-reminders/index.ts:168 TEXT, lab.ts:66 LAB_TONIGHT_B | ~37 строк, ~240 слов |
| Письмо недели (ИИ) | src/lib/letter.ts:8, :25 — тип и строка промпта | 1 строка |
| Страница «нет сети» | public/sw.js:12 (EN · RU) | 2 предложения |
| Демо-данные гостя | seed_demo (миграция 20261128000400): названия 4 привычек, мини-версии, подсказка | ~7 строк |
| OG-картинки, карточки «поделиться» | src/app/[locale]/**/opengraph-image.tsx, api/share-card, api/wrapped-card — берут текст из словаря | 0 своих строк; шрифты Golos содержат ñ á ¿ ¡ « » (проверено) |
| manifest | src/app/manifest.ts — один, по-английски (как и для RU) | предлагаю оставить |
| Документация | README:91, docs/features.md:212, docs/directories.md:75 | 3 строки |

## 2. Где код знает только два языка

Конфигурация и формат:
- src/i18n/config.ts:1 locales, :8 localeNames, :11 intlLocale; src/i18n/index.ts:8 словари.
- src/app/[locale]/layout.tsx:46 и src/lib/seo.ts:63–64 — og:locale ru_RU / en_US.
- src/app/[locale]/(shell)/(site)/page.tsx:34 — JSON-LD inLanguage ["en","ru"].
- src/lib/typography.ts:11 — неразрывные пробелы только для RU.
- printable-tracker.tsx:48 — дни недели: short для RU, narrow для остальных (es narrow L M X J V S D однозначен).

Адреса (регулярки и matcher Next — должны быть буквальными строками, импорт не работает):
- src/proxy.ts:30 — matcher 1 «адрес без языка»: (?!en…|ru…). Без es адрес /es/... уйдёт в редирект на /en/es/....
- src/proxy.ts:32 — matcher 2, защита входом /(en|ru)/(dashboard|…). Без es страницы /es/dashboard и т. д. пропустят проверку в proxy.
- src/proxy.ts:8, :36–47 — профиль с заглавной, cookie сессии, ?error, ?code.
- next.config.ts:9 — заголовки moving/handoff.
- src/app/auth/callback/route.ts:22; src/lib/auth-links.ts:59 (joinPage), :62 (localeOf).
- src/lib/domain-move.ts:45; src/lib/domain-move-proxy.ts:19 — старый адрес, страница переезда.

SEO и навигация:
- src/lib/seo.ts:51 alternatesFor и src/app/sitemap.ts:16 — берут все locales; для /guides нужен список языков страницы.
- src/components/language-switcher.tsx:37, :57 и settings/language-card.tsx:21 — переносят текущий путь; на /guides для es попадут в 404.
- src/app/robots.ts:14 — Disallow собирается из `/en${p}` и `/ru${p}`.
- Ссылки на /guides со страниц, которые будут на es: подвал (SiteFooter, GUIDES_INDEX.footer) и ссылка «Как устроена честная проверка» на шаблонах (GUIDE_PAGE_COPY.testHow). На es — скрыть (предлагаю) или вести на /en/guides.
- src/content/articles: тип Article = … & Record<Locale, ArticleText>, GUIDES_INDEX: Record<Locale> — с es в locales сборка упадёт. Нужно: тексты статей по языкам необязательные, generateStaticParams и generateMetadata на /guides/* без es (es → 404, не падение).
- scripts/lint-design.mjs:46–47, :85–86 — списки «AI-слов» и проверка «!» только для en.ts и ru.ts; нужен BANNED_ES и проверка «¡».
- Числа и время: всё идёт через Intl.NumberFormat / DateTimeFormat с intlLocale (experiments/page.tsx:319, lab/[slug]/page.tsx:312, hero-lab.tsx:19, insights-card.tsx:81, feeling-compare-card.tsx:32) — своих запятых нет; формат определит выбор es или es-419 (вопрос 1).

Данные и внешние части:
- reminder_settings.locale: check (locale in ('en','ru')) — миграция 20261124000700.
- weekly_letters.locale: check (locale in ('en','ru')) — 20261125000600.
- seed_demo: ru boolean := p_locale = 'ru' — 20261128000400:14 (иначе EN).
- translit_ru / handle_new_user — 20261124001800: «José Muñoz» → jos_mu_oz (латинские диакритики не переводятся).
- send-reminders/index.ts:160 type Locale, :162 ruPlural, :239 asLocale (ru → ru, иначе en); lab.ts:66 Record<"en" | "ru">.
- src/lib/letter.ts:8 "en" | "ru", :25 «ru = Russian, en = English».
- supabase/templates/*.html — RU + EN блоки.
- public/sw.js:12 — страница «нет сети».
- Content-типы Record<Locale, …>: legal.ts:16, :217; habit-guides.ts:52, :69; articles (Article, GUIDES_INDEX) — компилятор сам покажет места, когда в locales появится es.
- Тесты: dictionaries.test.ts:39, :45; config.test.ts; legal-cookies.test.ts (EN и RU); articles.test.ts; lab-match.test.ts; 13 файлов e2e с /ru.

### Одна таблица настроек вместо условий

src/i18n/locales.ts (одна строка на язык):

```ts
export const LOCALES = {
  en: { name: "English", intl: "en-US", og: "en_US", weekday: "narrow", typography: null },
  ru: { name: "Русский", intl: "ru-RU", og: "ru_RU", weekday: "short",  typography: "ru" },
  es: { name: "Español", intl: "es",    og: "es_ES", weekday: "narrow", typography: null, notYet: ["/guides"] }, // или es-419 / es_LA — вопрос 1
} as const satisfies Record<string, LocaleSettings>
export const locales = Object.keys(LOCALES) as Locale[]
export const localesOf = (path: string): Locale[] => …   // для hreflang, sitemap, переключателя, generateStaticParams
```

- config.ts, layout.tsx:46, seo.ts:63–64, page.tsx:34, typography.ts, printable-tracker.tsx:48 читают таблицу.
- Регулярки и matcher Next — буквальные строки (так требует Next); рядом тест, который падает, если какой-то язык из таблицы в них не указан (proxy.ts, next.config.ts, callback, auth-links, domain-move).
- В базе: расширенный check (решение основателя); push и письмо недели получают язык из reminder_settings / weekly_letters.

## 3. Миграция на бумаге

Что меняется (одна миграция, только добавляет; решено: расширенный check, без app_locales):
1. reminder_settings: drop constraint …_locale_check; add check (locale in ('en','ru','es')).
2. weekly_letters: то же.
3. seed_demo: create or replace — ветка для es (названия привычек, мини-версии, подсказка), en остаётся запасным.
4. translit для имён: латинские á é í ó ú ü ñ → a e i o u u n (касается всех новых имён, не только es) — по желанию, отдельным пунктом.

Откат: все изменения базы — добавочные и работают со старым кодом, поэтому при откате расширенный check и es-ветка seed_demo остаются; данные не удаляются.

Порядок выката и отката — в [docs/release/es.md](../release/es.md): код в main с выключенным флагом (сразу) → миграция → шаблоны писем (основатель, руками, и одно настоящее письмо аккаунту без языка) → флаг в Vercel и новая сборка; функция — не раньше 1 февраля. Миграция, шаблоны и флаг — с согласия основателя; для EN и RU первые шаги ничего не меняют.

## 5. Пробный перевод (черновик, до вычитки носителем; термины — по glossary.md)

### Главная (home.*, landing.liveDemo, landing.faq, landing.closing — то, что на странице сейчас)

- Gratis · Código abierto · Sin anuncios
- **¿Este hábito te funciona de verdad?**
- Daylab es una app de hábitos gratuita que no solo cuenta rachas: hace contigo experimentos justos para mostrarte si un hábito te funciona de verdad.
- Empezar sin crear cuenta · Crear una cuenta
- Experimento del paseo nocturno · Ejemplo · Durante el experimento · Noche 21 de 28 · como siempre · paseo
- Un sorteo decide qué noche es cuál. El resultado queda sellado hasta la última noche.
- Después de la última noche · +0,5 puntos de ánimo por la mañana · probablemente entre +0,2 y +0,8 · ejemplo
- Cada punto es una mañana · puntuación de la mañana, del 1 al 5. A menudo la respuesta es otra: «sin diferencia clara». También es un resultado.
- **Cómo funciona un experimento**
  1. Elige una pregunta sobre ti: un experimento de 28 noches, uno a la vez.
  2. Cada día, un sorteo decide si esa noche será como siempre o con el cambio. Por la mañana, una sola puntuación: ese es el resultado de la noche.
  3. Después de la última noche: la diferencia como un número con un rango. Si no la hay, Daylab te lo dice.
- **Qué puedes probar** · Todos los experimentos · Sin pantallas antes de dormir · energía · Sin cafeína después de las 14:00 · energía · En la cama antes de las 23:00 · energía · Un paseo de 20 minutos por la noche · ánimo · Tres líneas sobre el día · ánimo
- **Entre experimentos, un registro que perdona**
  Un toque para marcar, la semana a la vista. Si te saltas un día, un protector de racha la mantiene: dos al mes por cada hábito diario. En un día difícil, cuenta la versión mini.
- Hoy · quedan 2 · Leer 10 páginas · 16 días · Correr por la mañana · 3/3 esta semana · Sin azúcar · 23 días · Toca una casilla para marcarla · Abrir la demo completa: dos meses de datos →
- **Preguntas sobre Daylab**
  - ¿Daylab es gratis de verdad? — Sí. No hay plan de pago, ni anuncios, ni límite de hábitos. El código es abierto, con licencia MIT.
  - ¿Tengo que instalar una app? — No. Daylab funciona en cualquier navegador actual. Si quieres, añádelo a la pantalla de inicio o al escritorio: se abre como una app normal y funciona sin conexión.
  - ¿Puedo probarlo sin cuenta? — Sí. La demo abre Daylab con dos meses de hábitos de ejemplo, sin correo ni contraseña. Si te gusta, guarda tu progreso en una cuenta gratuita.
  - ¿Mis datos son privados? — Tu perfil es privado hasta que lo hagas público, y cualquier hábito puede seguir siendo privado. Puedes exportarlo todo a CSV o borrar tu cuenta con un clic.
- **Quién hace Daylab**
  Soy Masrur y hago Daylab. Quería saber no solo cuántos días seguidos mantengo un hábito, sino si de verdad me ayuda. Por eso Daylab tiene experimentos: un sorteo elige las noches, el resultado queda sellado hasta la última mañana y, si no hay diferencia, lo verás tal cual. Si algo falla o tienes una idea, abre un issue en GitHub. — Masrur Mansurov
  Código en GitHub · Reportar un error o una idea · LinkedIn
  Marca tu primer hábito. · Empezar sin crear cuenta · Sin correo ni contraseña. Los datos sin cuenta se borran tras 7 días sin marcas; puedes guardarlos en una cuenta gratuita cuando quieras. · O crea una cuenta ahora

### Первый экран нового человека (/start)

- **¿Con qué hábito empezamos?**
- Elige uno pequeño, algo que podrías hacer ahora mismo. Luego puedes cambiarlo.
- Gratis, de código abierto, sin registro
- Mi propio hábito · Tu hábito · Por ejemplo, «Pasar el hilo dental por un diente» · Siguiente · Atrás
- «X»: ¿después de qué?
- Unir un hábito a algo que ya haces cada día ayuda a recordarlo. Opcional.
- Después de · algo que haces cada día · despertarme · mi café de la mañana · lavarme los dientes · comer · llegar a casa
  (склейка: «Después de despertarme», «Después de comer», «Después de llegar a casa»)

### Страница опыта /es/lab/evening-walk

- **Un paseo de 20 minutos por la noche: ¿mejor ánimo a la mañana siguiente?**
- 28 noches desde la noche en que te unes
- Un experimento de cuatro semanas sobre ti. Algunas noches: un paseo de 20 minutos por la noche; otras, como siempre. Lo decide un sorteo, no tú. Después de la última noche verás si te hace alguna diferencia.
- **Cómo funciona**
  1. Cada noche es «como siempre» o «Paseo de 20 minutos por la noche». La pantalla Hoy te dice cuál toca. Las noches van en pares, la mitad de cada tipo.
  2. Por la mañana puntúas tu ánimo del 1 al 5 en Hoy, como ya puedes hacerlo. Esa puntuación es el resultado de la noche anterior.
  3. El resultado queda sellado hasta el final, para que los números no te influyan por el camino.
- **Dos tipos de noches** · Como siempre: lo que haces normalmente. · Paseo de 20 minutos por la noche: al aire libre, a cualquier ritmo, entre la cena y la hora de dormir.
- **Qué puede decirte y qué no**
  Sabes qué noche es cuál y te puntúas tú, así que las expectativas también cuentan. Un mes permite ver una diferencia de alrededor de un punto en la escala del 1 al 5; las más pequeñas pueden quedar sin aclarar. La respuesta es sobre ti, no sobre la gente en general.
- Unirme al experimento · Ya participas · Todos los experimentos
- El resultado se abre la mañana después de la última noche, en cuanto la puntúes, o al día siguiente.
- Результат (rollingClear, без согласования по роду): «Tras las noches “Paseo de 20 minutos por la noche”, tu ánimo por la mañana fue mayor: 3,8 frente a 3,2 tras las noches como siempre.» (mayor/menor и tu не меняются по роду: «tu energía … fue mayor» тоже верно)
- Мета: «Un experimento gratuito de cuatro semanas sobre ti: en noches elegidas al azar, un paseo de 20 minutos; tu ánimo a la mañana siguiente muestra si te sirve.»

## 6. Что проверить

- Множественное: Intl.PluralRules("es") — one / many / other; все p() и плюралы в функциях словаря; «0 días»; строки EN вида n === 1 ? … : … переписать.
- Род: нет прилагательных о человеке; подстановки (outcomeName, condition, nightB) — только во фразах без согласования; ранги без рода.
- Даты и время: «29 dic 2026», «29 de diciembre de 2026», дни L M X J V S D, неделя с понедельника, 14:00 (или 2:00 p. m. — вопрос 1).
- Числа: «+0,5», «6 %» (es) или «+0.5» (es-419) — вопрос 1; всё через Intl.
- Длина: испанский на 20–30 % длиннее EN. 320 px: нижняя панель (Experimentos), кнопки (Empezar sin crear cuenta), заголовки опытов, карточки; правило дизайна — переносить, не обрезать.
- hreflang: es на всех страницах, кроме /guides и /guides/*; взаимность; x-default прежний (/ для главной, /en/… для остальных).
- sitemap: /es/… для всех страниц, кроме /guides; /leaderboard и /u/ по-прежнему нет.
- Выбор языка по браузеру: es, es-ES, es-MX, es-419 → /es; pt-BR, ca → /en; cookie NEXT_LOCALE важнее; переключатель на /guides без es.
- proxy: /es/dashboard без входа → /es/login; /es без префикса не уходит в /en/es; тест на каждый язык в matcher и регулярках.
- robots.txt: Disallow для /es/… страниц приложения.
- Письма: confirmation, recovery, email_change с daylab_locale = es / ru / пусто (в Mailpit локально); темы писем — та же ветка; daylab_locale ставится на signUp, на гостя (signInAnonymously), при смене языка (updateUser) и при первом входе через OAuth.
- Push: es-тексты, asLocale(es), плюралы; запасной английский для неизвестного языка.
- OG-картинки и карточки «поделиться»: ñ á ¿ ¡ (шрифты проверены), длинные заголовки в 1200×630.
- Демо гостя на es (seed_demo), подбор опыта по испанским названиям (lab-match: paseo, caminar, café, cafeína, pantalla, dormir, acostarse, diario).
- lint:design на es.ts (BANNED_ES, без «¡»/«!»); dictionaries.test.ts (список файлов); legal-cookies.test.ts для es; articles.test.ts (es необязателен).
- Человек-носитель: один из Испании, один из Латинской Америки; privacy и terms — юридическое чтение (и решение, указывать ли, что при расхождении действует английская версия).

## 7. Первый выпуск

Согласен с вашим предложением: весь интерфейс, главная, опыты, шаблоны, письма и напоминания, privacy и terms. Добавил бы: страница «нет сети», демо-данные гостя, письмо недели (одна строка промпта), подбор опыта по названию. Статьи позже: /es/guides и /es/guides/* не открываются (404), не в sitemap и не в hreflang; ссылки на них с es-страниц скрыты.
Январские тексты (/lab/phone-night, /c/january-2027) — переводить после решения по пункту 7 SEO (предложение к 20 января): если страницы станут архивом или уйдут в 301, перевод не нужен.
manifest — оставить одним, английским (как сейчас и для RU).

## 8. Объём и части этапа 2

Перевести для первого выпуска: около 11 900 слов, около 1 700 строк.

| Что | Слов EN |
|---|---|
| Словарь: ядро приложения (Сегодня, привычка, архив, шаги, восстановление, пауза) | ~1 250 |
| Словарь: публичное и вход (главная, старт, демо, шаблоны, вход, ошибки) | ~2 650 |
| Словарь: опыты (lab, experiments, январский челлендж, утренняя оценка, наблюдения) | ~2 100 |
| Словарь: друзья (пакты, челленджи, рейтинг, приглашения, достижения) | ~950 |
| Словарь: настройки и уведомления | ~800 |
| Словарь: прогресс и итоги (неделя, год, карточки) | ~550 |
| Шаблоны привычек (8) | ~1 400 |
| Privacy и Terms | ~1 700 |
| Push, письма, «нет сети», демо, слоган, ключевые слова | ~500 |
| Позже: статьи (3) и /guides | ~3 200 |

Части этапа 2:
- 2а. Каркас без перевода: таблица языков, es-заглушка словаря, регулярки и matcher + тест, robots, /guides без es (типы статей, 404, ссылки), переключатель, hreflang, sitemap, og:locale, lint-design, язык аккаунта в метаданных (daylab_locale) для писем. Затрагивает src/proxy.ts (в main с 29 декабря по новому правилу).
- 2б. Внешнее: миграция (расширенный check, seed_demo, транслит имён), send-reminders (index.ts и lab.ts — заморожены), шаблоны писем, public/sw.js (заморожен; имя кэша прежнее), промпт письма недели.
- 2в. Перевод словаря по шести частям выше, потом шаблоны и privacy/terms. Последним: тексты EN и RU могут ещё поменяться (выкат seo-1 11–15 января, экраны после опыта к 25 января, решение по январским страницам, новый slug no-late-caffeine).
- 2г. Проверка: e2e на es (320 px, hreflang, sitemap, язык браузера, proxy), письма в Mailpit, push-тексты, вычитка носителями, юридическое чтение.

## Вопросы основателю (решены 29 декабря, см. «Решения» выше)

1. Формат: es (0,5; 14:00; og es_ES) или es-419 (0.5; 2:00 p. m.; og es_LA)? Тексты одинаковые, меняются числа и время во всех результатах.
2. Кто вычитывает: носители из Испании и Латинской Америки? Нужна ли юридическая проверка privacy/terms и строка «при расхождении действует английская версия»?
3. Замороженные файлы этапа 2: src/proxy.ts, public/sw.js, send-reminders/index.ts и lab.ts. Можно ли менять их в ветке до 2 февраля (в main — только после) или ждать 2 февраля?
4. Push: переводить тексты, которые сейчас в функции, или новые из docs/release/push-texts.md (они ещё не выкачены)?
5. Ссылки на /guides на es-страницах: скрыть (предлагаю) или вести на /en/guides?
6. База — решено: расширенный check.
7. Термины — решено: protector de racha, sorteo, кавычки «…», ранги без рода (glossary.md).
