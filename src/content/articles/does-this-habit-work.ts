import { BRAND_NAME } from "../../lib/brand"
import type { Article } from "./index"

/**
 * Guide 1: how to tell if a habit works for you (the founder's plan, 29 Dec 2026).
 *
 * Every number here was checked against its source on 29 Dec 2026:
 * [1] Duan, Kravitz & Schmid 2013 (PMC3972259): "multiple-period crossover trials conducted within
 *     individual patients"; assignment "usually randomized"; "the same patient serves as his/her
 *     own control"; suitable for "stable treatment response, quick onset of treatment effect, and
 *     modest or negligible carryover effects".
 * [2] src/lib/lab.ts: rolling experiments are 28 nights in blocks of 2 (blockDays), half the blocks
 *     changed in a shuffled order (balancedLayout; nothing spreads them over weeks), every night
 *     counted by the draw (pairs), a 90% interval, "same" within ±0.4 (SAME_BAND), "early" under
 *     10 rated mornings of a kind (VERDICT_PER_ARM), "notEnough" under 5 (MIN_PER_ARM).
 *     A guest can't join (guestBlocked in actions/lab.ts): an experiment needs an account. The result
 *     opens the morning after the last night once it's rated, or the day after (revealOpen).
 * [3] tools/lab-sim: the 28-night rows of the README's table — no effect 179 of 3,000 called clear,
 *     1 point found in 1,653 of 2,000, half a point in 330 of 1,000. A simulation, not user data.
 */
export const doesThisHabitWork: Article = {
  slug: "does-this-habit-work",
  updated: "2026-12-29",
  author: { name: "Masrur Mansurov", url: "https://github.com/MasrurMansurov" },
  sources: [
    {
      cite: "Duan N, Kravitz RL, Schmid CH. Single-patient (n-of-1) trials: a pragmatic clinical decision methodology for patient-centered comparative effectiveness research. Journal of Clinical Epidemiology. 2013;66(8 Suppl):S21–S28. doi:10.1016/j.jclinepi.2013.04.006",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3972259/",
    },
    {
      cite: {
        en: `${BRAND_NAME}: how an experiment draws its nights and reads the result (src/lib/lab.ts)`,
        ru: `${BRAND_NAME}: как опыт расставляет ночи и читает результат (src/lib/lab.ts)`,
      },
      url: "https://github.com/MasrurMansurov/daylab/blob/main/src/lib/lab.ts",
    },
    {
      cite: { en: `${BRAND_NAME}: the simulation of 28-night experiments (tools/lab-sim)`, ru: `${BRAND_NAME}: симуляция опытов на 28 ночей (tools/lab-sim)` },
      url: "https://github.com/MasrurMansurov/daylab/tree/main/tools/lab-sim",
    },
  ],
  tryPrimaryHref: "/lab",
  trySecondaryHref: "/demo",

  en: {
    title: "How to tell if a habit actually works for you",
    metaTitle: "How to Tell if a Habit Actually Works for You",
    metaDescription:
      "A streak shows that you kept a habit, not that it helped. How to test it on yourself fairly: nights picked by chance, one morning rating, a fixed length.",
    lead: "A streak tells you that you kept a habit. It can't tell you whether the habit changed anything. For that you need nights with the habit and nights without it, the same measure for both, and chance, not you, deciding which night is which. Medicine calls this a single-patient, or n-of-1, trial: one person, compared with themselves.[1]",
    sections: [
      {
        heading: "Why a streak can't answer it",
        blocks: [
          {
            kind: "p",
            text: "Say you walk in the evening and feel better the next morning. It may be the walk. It may also be that you go for a walk on the evenings when you already feel fine, that the week got easier, or that you expected to feel better. A streak gives the habit credit for all of it.",
          },
          {
            kind: "list",
            items: [
              { title: "You choose the days", text: "A habit is easier on a good day, so the good day ends up looking like the habit's doing." },
              { title: "Life changes at the same time", text: "A new season, a quiet week at work or a cold you just got over move your mornings too." },
              {
                title: "You know what you hope to see",
                text: "If you believe in the habit, you may rate the morning a little higher. When you rate yourself, this can't be removed completely.",
              },
            ],
          },
        ],
      },
      {
        heading: "What a fair test looks like",
        blocks: [
          {
            kind: "p",
            text: "Single-patient trials switch between two treatments over several periods, and the order is usually decided at random.[1] The same rules work for a habit:",
          },
          {
            kind: "list",
            ordered: true,
            items: [
              { title: "Two kinds of nights, one change", text: "On some nights you do the thing you're testing, on the others you live as usual. Change only that one thing." },
              {
                title: "Chance picks the nights",
                text: `A draw decides which nights are changed, so you can't keep the easy ones for the habit. In ${BRAND_NAME} nights come in pairs: each pair is either usual or changed, exactly half the pairs are changed, and the draw sets their order.[2]`,
              },
              {
                title: "One measure, chosen in advance",
                text: "For example, your energy from 1 to 5 the next morning. Choose it before you start, so you can't go looking for whichever number happened to improve.",
              },
              {
                title: "A fixed length, no peeking",
                text: "Decide how many nights before the first one, and look at the result only at the end. Stopping the moment the numbers look good turns luck into a result.",
              },
              {
                title: "Every night counts as the draw said",
                text: "A changed night counts as changed even if you didn't manage it. Otherwise the nights you skipped, often the hard ones, quietly drop out of one side of the comparison.[2]",
              },
            ],
          },
          {
            kind: "nights",
            caption: "28 nights in 14 pairs, as one draw set them. Each pair is usual or changed, seven of each.",
            usual: "as usual",
            changed: "changed",
          },
        ],
      },
      {
        heading: "Which habits can be tested this way",
        blocks: [
          {
            kind: "p",
            text: "The design suits a treatment that acts quickly, gets a steady response and leaves little behind once it stops.[1] For a habit, that means its effect should show by the next morning and be gone by the night after.",
          },
          {
            kind: "list",
            items: [
              { title: "Fits", text: "[caffeine late in the day](/guides/how-late-can-you-drink-coffee), screens before bed, the time you go to bed, an evening walk, a few lines written before sleep." },
              {
                title: "Doesn't fit",
                text: "anything that builds up over weeks, like training for a run: its effect carries over from night to night and the comparison breaks. Nor does a change you can't switch on and off from one night to the next.",
              },
            ],
          },
        ],
      },
      {
        heading: "How many nights it takes",
        blocks: [
          {
            kind: "p",
            text: `Mornings vary on their own, so a few nights prove little. To see how often a 28-night experiment gets it right, we ran ${BRAND_NAME}'s own analysis on simulated people.[3] This is a simulation, not data from real users: every simulated person did every changed night and rated every morning from 1 to 5, and their ratings swung at random from one morning to the next.`,
          },
          {
            kind: "table",
            head: ["Simulated 28-night experiment", "How often the analysis found a clear difference"],
            rows: [
              ["The habit changed nothing", "6% (179 of 3,000)"],
              ["The habit added 1 point", "83% (1,653 of 2,000)"],
              ["The habit added half a point", "33% (330 of 1,000)"],
            ],
          },
          {
            kind: "p",
            text: "So 28 nights usually find a difference of about one point out of five, a half-point difference mostly stays hidden, and now and then the analysis reports a difference that isn't there. In the simulation, ratings varied from morning to morning with a standard deviation of 0.8 points (before rounding). If your mornings vary more, or you miss some, a real difference is found less often. And the simulation has no expectations in it: in real life, knowing which night is which can add a difference the habit didn't cause.",
          },
        ],
      },
      {
        heading: "What the answer can tell you",
        blocks: [
          {
            kind: "p",
            text: "At the end you see the difference between the two kinds of mornings and a range around it: the values the data can't rule out, a 90% interval.[2] With enough rated mornings it reads one of three ways:",
          },
          {
            kind: "list",
            items: [
              { title: "A difference of …", text: "the whole range lies above zero, or the whole range below it." },
              { title: "About the same", text: "the range stays within 0.4 points of zero on both sides." },
              { title: "No clear difference", text: "the range reaches both sides of zero and is too wide to call it the same. The data can't tell." },
            ],
          },
          {
            kind: "p",
            text: "Enough means at least 10 rated mornings after each kind of night. With fewer, the result is “A first look only”, and with fewer than 5, “Too few rated mornings”.[2] Each kind gets 14 nights, so five unrated mornings after one kind already leave you without a verdict.",
          },
          {
            kind: "p",
            text: "Whatever it says, the answer is about you, not about people in general, and it isn't medical advice.",
          },
        ],
      },
    ],
    tryTitle: `Run one with ${BRAND_NAME}`,
    tryText: `${BRAND_NAME} does all of this for you: the nights are drawn when you join, Today tells you which night it is, you rate the morning with one tap, and the result stays sealed until the morning after the last night. A 28-night experiment can start on any evening. It needs a free account; without signing up, you can look around the demo.`,
    tryPrimary: "See the experiments",
    trySecondary: "See the demo",
    sourcesTitle: "Sources",
    checked: (date) => `Masrur Mansurov · sources checked ${date}`,
    sourceNotes: ["The methods paper, open access.", "The code that runs every experiment.", "The simulation behind the table, with its model."],
  },

  ru: {
    title: "Как понять, помогает ли вам привычка",
    metaTitle: "Как понять, помогает ли привычка именно вам",
    metaDescription:
      "Серия показывает, что вы держите привычку, но не что она помогает. Как честно проверить это на себе: ночи по жребию, одна оценка утром, срок заранее.",
    lead: "Серия показывает, что вы держите привычку. Но изменила ли привычка хоть что-нибудь, серия не скажет. Для этого нужны ночи с привычкой и ночи без неё, одна и та же мера для тех и других и жребий, который решает, какая ночь какая, — вместо вас. В медицине это называют опытом на одном пациенте, n-of-1: человека сравнивают с ним самим.[1]",
    sections: [
      {
        heading: "Почему серия не даёт ответа",
        blocks: [
          {
            kind: "p",
            text: "Допустим, вы гуляете вечером и наутро чувствуете себя лучше. Дело может быть в прогулке. А может быть, вы выходите гулять как раз в те вечера, когда и так хорошо, неделя выдалась спокойнее или вы просто ждали, что станет лучше. Серия запишет всё это на счёт привычки.",
          },
          {
            kind: "list",
            items: [
              { title: "Дни выбираете вы", text: "В хороший день привычку проще выполнить, и хороший день выглядит её заслугой." },
              { title: "Жизнь меняется одновременно с привычкой", text: "Новый сезон, тихая неделя на работе или прошедшая простуда тоже меняют ваши утра." },
              {
                title: "Вы знаете, чего ждёте",
                text: "Если вы верите в привычку, вы можете оценить утро чуть выше. Когда человек оценивает себя сам, это до конца не убрать.",
              },
            ],
          },
        ],
      },
      {
        heading: "Как выглядит честная проверка",
        blocks: [
          {
            kind: "p",
            text: "В опытах на одном пациенте два лечения чередуют несколько раз, и порядок обычно решает жребий.[1] Для привычки подходят те же правила:",
          },
          {
            kind: "list",
            ordered: true,
            items: [
              { title: "Два вида ночей, одно изменение", text: "В одни ночи вы делаете то, что проверяете, в другие живёте как обычно. Меняйте только это." },
              {
                title: "Ночи выбирает жребий",
                text: `Какие ночи будут с изменением, решает жребий, поэтому лёгкие ночи не достанутся привычке нарочно. В ${BRAND_NAME} ночи идут парами: каждая пара целиком либо обычная, либо с изменением, пар с изменением ровно половина, а их порядок задаёт жребий.[2]`,
              },
              {
                title: "Одна мера, выбранная заранее",
                text: "Например, энергия по шкале от 1 до 5 на следующее утро. Выберите её до начала, чтобы потом не искать ту цифру, которая случайно выросла.",
              },
              {
                title: "Срок заранее, без подглядывания",
                text: "Решите, сколько будет ночей, ещё до первой из них, и смотрите на результат только в конце. Если остановиться, как только цифры понравились, удача превратится в результат.",
              },
              {
                title: "Каждая ночь считается так, как выпал жребий",
                text: "Ночь с изменением засчитывается как ночь с изменением, даже если вы не справились. Иначе пропущенные ночи, часто самые трудные, незаметно выпадут из одной стороны сравнения.[2]",
              },
            ],
          },
          {
            kind: "nights",
            caption: "28 ночей, 14 пар — так их расставил один жребий. Каждая пара либо обычная, либо с изменением, по семь тех и других.",
            usual: "как обычно",
            changed: "с изменением",
          },
        ],
      },
      {
        heading: "Какие привычки так можно проверить",
        blocks: [
          {
            kind: "p",
            text: "Такой опыт подходит, когда лечение действует быстро, ответ на него устойчивый и после отмены почти ничего не остаётся.[1] Для привычки это значит: эффект должен проявиться к следующему утру и пройти к следующей ночи.",
          },
          {
            kind: "list",
            items: [
              { title: "Подходит", text: "[кофеин во второй половине дня](/guides/how-late-can-you-drink-coffee), экраны перед сном, время отхода ко сну, вечерняя прогулка, несколько строк перед сном." },
              {
                title: "Не подходит",
                text: "то, что копится неделями, например подготовка к забегу: эффект переходит с ночи на ночь, и сравнение ломается. И то, что нельзя включать и выключать от одной ночи к другой.",
              },
            ],
          },
        ],
      },
      {
        heading: "Сколько нужно ночей",
        blocks: [
          {
            kind: "p",
            text: `Утра и сами по себе бывают разными, поэтому несколько ночей ничего не докажут. Чтобы понять, как часто опыт на 28 ночей ошибается, мы прогнали анализ ${BRAND_NAME} на смоделированных людях.[3] Это симуляция, а не данные настоящих пользователей: каждый смоделированный человек выполнял все ночи с изменением и оценивал каждое утро от 1 до 5, а оценки случайно колебались от утра к утру.`,
          },
          {
            kind: "table",
            head: ["Симуляция опыта на 28 ночей", "Как часто анализ нашёл ясную разницу"],
            rows: [
              ["Привычка ничего не меняла", "6% (179 из 3000)"],
              ["Привычка добавляла 1 балл", "83% (1653 из 2000)"],
              ["Привычка добавляла полбалла", "33% (330 из 1000)"],
            ],
          },
          {
            kind: "p",
            text: "Значит, за 28 ночей разницу примерно в один балл из пяти обычно видно, разница в полбалла чаще остаётся незамеченной, а изредка анализ находит разницу, которой нет. В симуляции оценки колебались от утра к утру со стандартным отклонением 0,8 балла (до округления). Если ваши утра скачут сильнее или вы пропускаете оценки, настоящую разницу найти труднее. А ожиданий в симуляции нет совсем: в жизни знание, какая ночь какая, может добавить разницу, которой привычка не давала.",
          },
        ],
      },
      {
        heading: "Что может сказать ответ",
        blocks: [
          {
            kind: "p",
            text: "В конце вы видите разницу между двумя видами утр и диапазон вокруг неё — значения, которые данные не позволяют исключить, 90-процентный интервал.[2] Если оценённых утр достаточно, ответ бывает одним из трёх:",
          },
          {
            kind: "list",
            items: [
              { title: "Разница … балла", text: "весь диапазон выше нуля или весь ниже." },
              { title: "Примерно одинаково", text: "диапазон не отходит от нуля дальше чем на 0,4 балла в обе стороны." },
              { title: "Ясной разницы нет", text: "диапазон заходит по обе стороны от нуля и слишком широк, чтобы назвать результаты одинаковыми. Данные не позволяют сказать." },
            ],
          },
          {
            kind: "p",
            text: "Достаточно — это хотя бы 10 оценённых утр после каждого вида ночей. Если меньше, результат будет «Только первый взгляд», а если меньше 5 — «Мало оценённых утр».[2] Ночей каждого вида по 14, поэтому пять неоценённых утр после одного вида уже оставляют без ответа.",
          },
          {
            kind: "p",
            text: "Что бы ни вышло, ответ касается вас, а не людей вообще, и это не медицинский совет.",
          },
        ],
      },
    ],
    tryTitle: `Проверьте с ${BRAND_NAME}`,
    tryText: `${BRAND_NAME} делает всё это за вас: ночи расставляет жребий, когда вы вступаете в опыт, экран «Сегодня» подсказывает, какая сегодня ночь, утро вы оцениваете одним касанием, а результат скрыт до утра после последней ночи. Опыт на 28 ночей можно начать в любой вечер. Для опыта нужен бесплатный аккаунт, а без регистрации можно посмотреть демо.`,
    tryPrimary: "Посмотреть опыты",
    trySecondary: "Посмотреть демо",
    sourcesTitle: "Источники",
    checked: (date) => `Масрур Мансуров · источники проверены ${date}`,
    sourceNotes: ["Статья о методе, в открытом доступе.", "Код, по которому идёт каждый опыт.", "Симуляция, на которой построена таблица, вместе с моделью."],
  },
}
