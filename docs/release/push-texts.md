# Push texts for the redesign

`supabase/functions/send-reminders/index.ts` carries the January experiment's reminders: it is not
deployed before 1 February, and a deploy needs the founder's consent (the rule of 29 December 2026).
These are the new texts for the redesign, ready to paste into its `TEXT` object, and the two links
that change. Nothing here is deployed. Keys not listed stay as they are.

Why: the redesign puts the experiment first and drops pressure from the copy. No "at risk", no
"keep it alive"; say what happened and what one check-in does. The experiment's night and condition
lead the evening push; pacts now live in Profile → Friends.

## Links

| Push | Was | Becomes |
|---|---|---|
| pact turn / both did it | `/${locale}/dashboard` | `/${locale}/friends` (pacts moved there) |
| high five / nudge | `/${locale}/dashboard` | `/${locale}/friends` |

## Texts

| Key | RU now | RU new | EN new | ES (i18n-es) |
|---|---|---|---|---|
| `title` | Не прерывайте серию | Привычки на сегодня | Today's habits | Hábitos de hoy |
| `riskTitle(n)` | Серия N дней под угрозой | Серия N дней ждёт отметки | Your N-day streak is waiting | Tu racha de N días te espera |
| `risk(name, n)` | «…» — N дней подряд. Одна отметка сегодня — и серия продолжится. | «…»: N дней подряд. Одна отметка сегодня — и счёт идёт дальше. | “…”: N days in a row. One check-in today and the count goes on. | «…»: N días seguidos. Márcalo hoy y la cuenta sigue. |
| `comebackTitle` | Отличный день, чтобы вернуться | Вчера пропуск | Missed yesterday | Ayer sin marcar |
| `comeback(name)` | Вчера был пропуск — отметьте «…» сегодня, и это засчитается как возвращение. | Отметьте «…» сегодня: это возвращение, и серия начнётся заново. | Check in “…” today: it's a comeback, and the streak starts again. | Marca «…» hoy: así vuelves y la racha empieza de nuevo. |
| `labTitle(n, total)` | Ночь N из M | Ночь N из M · опыт | Night N of M · experiment | Noche N de M · experimento |
| `labRate` | И оцените энергию за сегодня — это результат прошлой ночи. | И оцените энергию за сегодня: это результат прошлой ночи. | Rate today's energy too: it's last night's result. | Puntúa también tu energía de hoy: es el resultado de anoche. |
| `labRateMood` | И оцените настроение за сегодня — это результат прошлой ночи. | И оцените настроение за сегодня: это результат прошлой ночи. | Rate today's mood too: it's last night's result. | Puntúa también tu ánimo de hoy: es el resultado de anoche. |
| `labLast` | Оцените энергию за сегодня — это результат последней ночи. После этого откроется ваш результат. | Оцените энергию за сегодня: это последняя оценка опыта. После неё откроется результат. | Rate today's energy: it's the experiment's last rating. Your result opens right after. | Puntúa tu energía de hoy: es la última puntuación del experimento. Después se abre tu resultado. |
| `labLastMood` | (то же про настроение) | Оцените настроение за сегодня: это последняя оценка опыта. После неё откроется результат. | Rate today's mood: it's the experiment's last rating. Your result opens right after. | Puntúa tu ánimo de hoy: es la última puntuación del experimento. Después se abre tu resultado. |
| `checkIn(name)` | ✓ … | Отметить: … | Check in: … | Marcar: … |

### When the function sends them (checked against index.ts on 30 December)

| Key | Sent when |
|---|---|
| `title` | the daily push, no streak of 3+ days due, not the 1st of a month with a quiet habit, no comeback |
| `riskTitle`, `risk` | a daily habit due today has a streak of 3+ days (the app's streak: freezes, vacation, repaired days) |
| `comebackTitle`, `comeback` | no streak of 3+ at stake, and a daily habit's yesterday is not checked in, not repaired, not on vacation, with earlier check-ins. **A day saved by a freeze counts as missed here** (src/lib/comeback.ts) |
| `checkIn` | the button of every daily push that names a habit |
| `labTitle`, `labRate…` | the evening push of a participant, every night of their season; `labRate…` is added when today's rating (the result of last night) is still missing |
| `labLast…` | the day after the last night (1 February for the pilot), at the reminder time, if that day isn't rated |

Two things don't match, both open (the founder's decision; the function stays as it is until then):

1. **`comeback`: "the streak starts again" is false after a freeze.** Two misses a month are frozen
   automatically, so the streak is kept, and the app says so ("missed yesterday, streak kept"). With
   a kept streak of 1–2 days the push still says the streak starts again. With 3+ the `risk` text
   goes instead, which is right. A text true in both cases: RU «Отметьте «…» сегодня: это
   возвращение.» · EN "Check in “…” today: it's a comeback." · ES «Marca «…» hoy: así vuelves.» —
   or two texts, picked by `streak > 0` (a change in the function).
2. **A reminder time before 05:00.** The function takes the night and "today's rating" by the
   ordinary date; the app's experiment screens stay in last night until 05:00 (lib/lab-day.ts), and
   the morning can't be rated before then. With a reminder at, say, 00:30, the push names the coming
   night's number and condition and asks to rate a morning that can't be rated yet (on 1 February
   too: "Rate today's energy: it's the experiment's last rating"). The default time is 20:00; any
   minute can be chosen. This is in the current texts as well.

ES: Spanish is in the i18n-es branch, in `supabase/functions/send-reminders/text-es.ts` (every key:
the ones above from the new EN texts, the rest from today's EN) and `lab.ts` (`LAB_TONIGHT_B.es`). It
ships with Spanish (docs/release/es.md), with RU and EN in the function as they are now; their new
texts above go out separately, not before 1 February. A draft until a native speaker reads it
(docs/i18n-es/glossary.md).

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
labRate: "Rate today's energy too: it's last night's result.",
labRateMood: "Rate today's mood too: it's last night's result.",
labLast: "Rate today's energy: it's the experiment's last rating. Your result opens right after.",
labLastMood: "Rate today's mood: it's the experiment's last rating. Your result opens right after.",

// ru
title: "Привычки на сегодня",
riskTitle: (n: number) => `Серия ${n} ${ruPlural(n, "день", "дня", "дней")} ждёт отметки`,
risk: (name: string, n: number) => `«${name}»: ${n} ${ruPlural(n, "день", "дня", "дней")} подряд. Одна отметка сегодня — и счёт идёт дальше.`,
checkIn: (name: string) => `Отметить: ${name}`,
comebackTitle: "Вчера пропуск",
comeback: (name: string) => `Отметьте «${name}» сегодня: это возвращение, и серия начнётся заново.`,
labTitle: (n: number, total: number) => `Ночь ${n} из ${total} · опыт`,
labRate: "И оцените энергию за сегодня: это результат прошлой ночи.",
labRateMood: "И оцените настроение за сегодня: это результат прошлой ночи.",
labLast: "Оцените энергию за сегодня: это последняя оценка опыта. После неё откроется результат.",
labLastMood: "Оцените настроение за сегодня: это последняя оценка опыта. После неё откроется результат.",
```

After pasting: keep `src/i18n/dictionaries → push` in sync (the comment above `TEXT` says so) and
deploy the function with the rest of the release, not before 1 February and with the founder's consent.
