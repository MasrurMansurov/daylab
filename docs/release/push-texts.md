# Push texts for the redesign (apply after 2 February 2027)

`supabase/functions/send-reminders/index.ts` is frozen until the pilot ends (2 Feb). These are the new
texts for the redesign, ready to paste into its `TEXT` object, and the two links that change. Nothing
here is deployed. Keys not listed stay as they are.

Why: the redesign puts the experiment first and drops pressure from the copy. No "at risk", no
"keep it alive"; say what happened and what one check-in does. The experiment's night and condition
lead the evening push; pacts now live in Profile → Friends.

## Links

| Push | Was | Becomes |
|---|---|---|
| pact turn / both did it | `/${locale}/dashboard` | `/${locale}/friends` (pacts moved there) |
| high five / nudge | `/${locale}/dashboard` | `/${locale}/friends` |

## Texts

| Key | RU now | RU new | EN new |
|---|---|---|---|
| `title` | Не прерывайте серию | Привычки на сегодня | Today's habits |
| `riskTitle(n)` | Серия N дней под угрозой | Серия N дней ждёт отметки | Your N-day streak is waiting |
| `risk(name, n)` | «…» — N дней подряд. Одна отметка сегодня — и серия продолжится. | «…»: N дней подряд. Одна отметка сегодня — и счёт идёт дальше. | “…”: N days in a row. One check-in today and the count goes on. |
| `comebackTitle` | Отличный день, чтобы вернуться | Вчера пропуск | Missed yesterday |
| `comeback(name)` | Вчера был пропуск — отметьте «…» сегодня, и это засчитается как возвращение. | Отметьте «…» сегодня: это возвращение, и серия начнётся заново. | Check in “…” today: it's a comeback, and the streak starts again. |
| `labTitle(n, total)` | Ночь N из M | Ночь N из M · опыт | Night N of M · experiment |
| `labRate` | И оцените энергию за сегодня — это результат прошлой ночи. | Утром оцените энергию: это результат прошлой ночи. | In the morning, rate your energy: it's last night's result. |
| `labRateMood` | И оцените настроение за сегодня — это результат прошлой ночи. | Утром оцените настроение: это результат прошлой ночи. | In the morning, rate your mood: it's last night's result. |
| `labLast` | Оцените энергию за сегодня — это результат последней ночи. После этого откроется ваш результат. | Оцените энергию: это последняя ночь опыта. После оценки откроется результат. | Rate your energy: it's the experiment's last night. Your result opens after this rating. |
| `labLastMood` | (то же про настроение) | Оцените настроение: это последняя ночь опыта. После оценки откроется результат. | Rate your mood: it's the experiment's last night. Your result opens after this rating. |
| `checkIn(name)` | ✓ … | Отметить: … | Check in: … |

The `✓` in the action button goes: emoji-like marks are out of the interface copy (`lint:design`),
and the word says what the button does.

## Paste-ready (RU and EN, only the changed keys)

```ts
// en
title: "Today's habits",
riskTitle: (n: number) => `Your ${n}-day streak is waiting`,
risk: (name: string, n: number) => `“${name}”: ${n} days in a row. One check-in today and the count goes on.`,
checkIn: (name: string) => `Check in: ${name}`,
comebackTitle: "Missed yesterday",
comeback: (name: string) => `Check in “${name}” today: it's a comeback, and the streak starts again.`,
labTitle: (n: number, total: number) => `Night ${n} of ${total} · experiment`,
labRate: "In the morning, rate your energy: it's last night's result.",
labRateMood: "In the morning, rate your mood: it's last night's result.",
labLast: "Rate your energy: it's the experiment's last night. Your result opens after this rating.",
labLastMood: "Rate your mood: it's the experiment's last night. Your result opens after this rating.",

// ru
title: "Привычки на сегодня",
riskTitle: (n: number) => `Серия ${n} ${ruPlural(n, "день", "дня", "дней")} ждёт отметки`,
risk: (name: string, n: number) => `«${name}»: ${n} ${ruPlural(n, "день", "дня", "дней")} подряд. Одна отметка сегодня — и счёт идёт дальше.`,
checkIn: (name: string) => `Отметить: ${name}`,
comebackTitle: "Вчера пропуск",
comeback: (name: string) => `Отметьте «${name}» сегодня: это возвращение, и серия начнётся заново.`,
labTitle: (n: number, total: number) => `Ночь ${n} из ${total} · опыт`,
labRate: "Утром оцените энергию: это результат прошлой ночи.",
labRateMood: "Утром оцените настроение: это результат прошлой ночи.",
labLast: "Оцените энергию: это последняя ночь опыта. После оценки откроется результат.",
labLastMood: "Оцените настроение: это последняя ночь опыта. После оценки откроется результат.",
```

After pasting: keep `src/i18n/dictionaries → push` in sync (the comment above `TEXT` says so) and
deploy the function with the rest of the release, not before 2 February.
