import { BRAND_NAME } from "../../lib/brand"
import type { Article } from "./index"

/**
 * Guide 5 of the plan: how late you can drink coffee (the founder, 29 Dec 2026).
 *
 * Checked on 29 Dec 2026, each in the source itself:
 * [1] Drake et al. 2013 (PMC3805807, abstract; the full text was behind a reCAPTCHA): 400 mg at
 *     0, 3 and 6 h before habitual bedtime vs placebo, sleep at home, a validated portable sleep
 *     monitor; significant disturbance at all three times; "refrain from substantial caffeine use
 *     for a minimum of 6 hours prior to bedtime".
 * [2] AASM press release, 14 Nov 2013 (read in full): "12 healthy normal sleepers"; three pills a
 *     day for four days at 6, 3 and 0 h, one with 400 mg ("about 2-3 cups of coffee"), on one day
 *     all placebo; a sleep diary and an in-home monitor; at 6 h "more than one hour" less sleep;
 *     "participants were unaware of this sleep disturbance".
 * [3] Gardiner et al. 2023 (open access, CC BY, read in full): 24 controlled crossover studies;
 *     −45 min total sleep, −7% efficiency, +9 min to fall asleep, +12 min awake; the cut-off = the
 *     latest time without a statistically significant effect: coffee 107 mg/250 mL 8.8 h,
 *     pre-workout 217.5 mg 13.2 h, black tea 47 mg none; 10 pm bedtime → coffee before 1:12 pm;
 *     limits: healthy adults, low to moderate habitual intake, not teenagers, over 65, caffeine-naive
 *     or heavy users; statistical significance; "a starting point".
 *     8.8 h = the loss is no longer statistically significant, which doesn't prove it's gone.
 * [4] The experiment "no-late-caffeine": no coffee, black or green tea, cola or energy drinks after
 *     2 pm on the drawn days, morning energy 1–5 (dictionaries, lab.ts rolling("no-late-caffeine",
 *     "energy")). It measures neither sleep nor a personal cut-off. Its first night is the day you
 *     join (joined_on = today, season_start = joined_on), so joining after 2 pm makes day 1 too late.
 */
export const coffeeCutOff: Article = {
  slug: "how-late-can-you-drink-coffee",
  updated: "2026-12-29",
  author: { name: "Masrur Mansurov", url: "https://github.com/MasrurMansurov" },
  sources: [
    {
      cite: "Drake C, Roehrs T, Shambroom J, Roth T. Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed. Journal of Clinical Sleep Medicine. 2013;9(11):1195–1200. doi:10.5664/jcsm.3170",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3805807/",
    },
    {
      cite: "American Academy of Sleep Medicine. Late afternoon and early evening caffeine can disrupt sleep at night. Press release, 14 November 2013",
      url: "https://aasm.org/late-afternoon-and-early-evening-caffeine-can-disrupt-sleep/",
    },
    {
      cite: "Gardiner C, Weakley J, Burke LM, Roach GD, Sargent C, Maniar N, Townshend A, Halson SL. The effect of caffeine on subsequent sleep: a systematic review and meta-analysis. Sleep Medicine Reviews. 2023;69:101764. doi:10.1016/j.smrv.2023.101764",
      url: "https://doi.org/10.1016/j.smrv.2023.101764",
    },
    {
      cite: { en: `${BRAND_NAME}: the experiment “No caffeine after 2 pm”`, ru: `${BRAND_NAME}: опыт «Без кофеина после 14:00»` },
      url: { en: "https://getdaylab.com/en/lab/no-late-caffeine", ru: "https://getdaylab.com/ru/lab/no-late-caffeine" },
    },
  ],
  tryPrimaryHref: "/lab/no-late-caffeine",
  trySecondaryHref: "/demo",

  en: {
    title: "How late can you drink coffee? What the studies actually measured",
    metaTitle: "How Late Can You Drink Coffee? What the Studies Measured",
    metaDescription:
      "Six hours or 8.8? Two well-known studies answer different questions: one gave 400 mg of caffeine, the other modelled one 107 mg cup. What each found.",
    lead: "There is no single safe hour. The two numbers you see most often, six hours and 8.8 hours before bed, come from studies that asked different questions. One gave 400 mg of caffeine, about two to three cups of coffee, at six, three and zero hours before bed.[1][2] The other combined 24 studies to estimate how long before bed one ordinary cup, 107 mg, has to be for the sleep it costs to stop being statistically significant.[3] Neither can tell you where your own line is.",
    sections: [
      {
        heading: "Six hours: a large dose, measured at home",
        blocks: [
          {
            kind: "p",
            text: "In the study by Christopher Drake and colleagues, 12 healthy people who slept normally took three pills a day for four days, at six, three and zero hours before their usual bedtime. On three of the days one of the pills held 400 mg of caffeine and the other two were placebo; on the fourth day all three were placebo.[2] Sleep was measured at home, with a sleep diary and a portable sleep monitor.[1][2]",
          },
          {
            kind: "p",
            text: "Caffeine disturbed sleep at all three times, six hours before bed included.[1] At six hours, sleep on the monitor was more than an hour shorter, yet the participants' own reports suggested they hadn't noticed.[2] The authors' advice: no substantial caffeine for at least six hours before bed.[1]",
          },
          {
            kind: "p",
            text: "Six hours was the earliest time they tried. So the study says “at least six”, not that six is enough.",
          },
        ],
      },
      {
        heading: "8.8 hours: one cup, estimated from 24 studies",
        blocks: [
          {
            kind: "p",
            text: "Carissa Gardiner and colleagues pooled 24 controlled crossover studies. On average caffeine cut total sleep by 45 minutes and sleep efficiency by 7%, made falling asleep take 9 minutes longer and added 12 minutes awake during the night.[3]",
          },
          {
            kind: "p",
            text: "They then modelled how the effect fades with dose and time. Their cut-off is the latest time caffeine can be taken without a statistically significant loss of sleep: 8.8 hours before bed for a cup of coffee (107 mg per 250 mL), 13.2 hours for a serving of pre-workout supplement (217.5 mg), and no cut-off at all for a cup of black tea (47 mg). With a 10 pm bedtime, that means coffee before 1:12 pm.[3]",
          },
        ],
      },
      {
        heading: "Why the numbers differ",
        blocks: [
          {
            kind: "table",
            head: ["", "Drake, 2013", "Gardiner, 2023"],
            rows: [
              ["Caffeine", "400 mg, about 2–3 cups", "107 mg, one cup"],
              ["Before bed", "at 6, 3 and 0 hours", "any time, from a model"],
              ["Who", "12 healthy adults", "24 studies of healthy adults"],
              ["Answer", "at 6 hours, still over an hour less sleep", "after 8.8 hours, the loss is no longer statistically significant"],
            ],
          },
          {
            kind: "p",
            text: "So the two numbers don't contradict each other. A large dose still costs sleep six hours before bed, and for a single cup, by the model, the loss stops being statistically significant at about 8.8 hours. That doesn't prove the effect is gone by then. The review's authors name their own limits. The studies were of healthy adults with a low to moderate everyday caffeine intake, so teenagers, people over 65, people who never have caffeine and heavy users may differ. The cut-offs rest on statistical significance, and people vary. The authors suggest treating the cut-offs as a starting point and adjusting to how you sleep.[3]",
          },
        ],
      },
      {
        heading: `What ${BRAND_NAME}'s experiment checks`,
        blocks: [
          {
            kind: "p",
            text: `${BRAND_NAME}'s experiment asks a narrower question: on days with no caffeine after 2 pm (no coffee, black or green tea, cola or energy drinks), is your energy higher the next morning?[4] A draw picks the days, and every morning you rate your energy from 1 to 5.`,
          },
          {
            kind: "list",
            items: [
              {
                title: "It doesn't measure sleep",
                text: "Only your energy in the morning. In Drake's study people didn't notice an hour of lost sleep themselves,[2] so a morning rating can miss what a sleep monitor sees.",
              },
              {
                title: "It doesn't find your cut-off",
                text: "It compares one time, 2 pm, with your usual days. If you go to bed at 23:00, 2 pm is nine hours before; at 22:00 it's eight, a little under the review's 8.8 hours for a cup.",
              },
              { title: "It answers for you only", text: "Whatever the result, it's about your mornings, not about people in general." },
            ],
          },
          { kind: "p", text: "This page is not medical advice." },
        ],
      },
    ],
    tryTitle: "Test it on yourself",
    tryText: "The experiment runs for 28 nights, and the first night is the day you join. So join before 2 pm: later, that first day's 2 pm has already passed. It needs a free account; without signing up, you can look around the demo.",
    tryPrimary: "See the experiment",
    trySecondary: "See the demo",
    sourcesTitle: "Sources",
    checked: (date) => `Masrur Mansurov · sources checked ${date}`,
    sourceNotes: [
      "The study. We read its abstract; the full text wasn't available to us.",
      "The American Academy of Sleep Medicine on the same study: how many people took part and the hour of lost sleep.",
      "The meta-analysis, open access.",
      "What the experiment asks you to skip and how it's rated.",
    ],
  },

  ru: {
    title: "До какого часа можно пить кофе: что на самом деле измерили исследования",
    metaTitle: "До какого часа можно пить кофе: что показали исследования",
    metaDescription:
      "Шесть часов или 8,8? Два известных исследования отвечают на разные вопросы: в одном давали 400 мг кофеина, в другом считали одну чашку на 107 мг.",
    lead: "Единого безопасного часа нет. Две цифры, которые встречаются чаще всего, — 6 и 8,8 часа до сна — взяты из исследований, которые задавали разные вопросы. В одном давали 400 мг кофеина, это примерно 2–3 чашки кофе, за шесть, три и ноль часов до сна.[1][2] В другом свели 24 исследования, чтобы оценить, за сколько часов до сна потеря сна от одной обычной чашки на 107 мг перестаёт быть статистически значимой.[3] Ни одно из них не скажет, где граница именно у вас.",
    sections: [
      {
        heading: "Шесть часов: большая доза, сон мерили дома",
        blocks: [
          {
            kind: "p",
            text: "В исследовании Кристофера Дрейка с коллегами 12 здоровых людей с нормальным сном четыре дня подряд принимали по три таблетки: за шесть, три и ноль часов до обычного отбоя. В три из этих дней одна из таблеток содержала 400 мг кофеина, а две другие были плацебо; в четвёртый день плацебо были все три.[2] Сон мерили дома — дневником сна и портативным монитором.[1][2]",
          },
          {
            kind: "p",
            text: "Кофеин нарушал сон во всех трёх случаях, в том числе за шесть часов до сна.[1] При приёме за шесть часов сон по монитору стал короче больше чем на час, но, судя по собственным отчётам, участники этого не заметили.[2] Совет авторов: не принимать заметных доз кофеина хотя бы за шесть часов до сна.[1]",
          },
          {
            kind: "p",
            text: "Шесть часов — самое раннее время, которое проверяли. Поэтому исследование говорит «не меньше шести», а не «шести достаточно».",
          },
        ],
      },
      {
        heading: "8,8 часа: одна чашка, оценка по 24 исследованиям",
        blocks: [
          {
            kind: "p",
            text: "Кэрисса Гардинер с коллегами объединили 24 контролируемых перекрёстных исследования. В среднем кофеин сокращал общее время сна на 45 минут, а эффективность сна — на 7%; засыпание затягивалось на 9 минут, а ночью добавлялось 12 минут бодрствования.[3]",
          },
          {
            kind: "p",
            text: "Затем по модели оценили, как эффект слабеет в зависимости от дозы и времени. Граница — самое позднее время, когда кофеин ещё не даёт статистически значимой потери сна: 8,8 часа до сна для чашки кофе (107 мг на 250 мл), 13,2 часа для порции предтренировочной добавки (217,5 мг), а для чашки чёрного чая (47 мг) границы нет вовсе. Если ложиться в 22:00, кофе стоит выпить до 13:12.[3]",
          },
        ],
      },
      {
        heading: "Почему цифры разные",
        blocks: [
          {
            kind: "table",
            head: ["", "Дрейк, 2013", "Гардинер, 2023"],
            rows: [
              ["Кофеин", "400 мг, примерно 2–3 чашки", "107 мг, одна чашка"],
              ["До сна", "за 6, 3 и 0 часов", "любое время, по модели"],
              ["Кто", "12 здоровых взрослых", "24 исследования здоровых взрослых"],
              ["Ответ", "и за 6 часов сон короче более чем на час", "после 8,8 часа потеря уже статистически незначима"],
            ],
          },
          {
            kind: "p",
            text: "Так что цифры друг другу не противоречат. Большая доза отнимает сон и за шесть часов до отбоя, а для одной чашки, по модели, потеря сна перестаёт быть статистически значимой примерно через 8,8 часа. Это не доказывает, что к этому времени эффекта уже нет. Авторы обзора сами называют ограничения. В исследованиях участвовали здоровые взрослые, которые пьют кофеин мало или умеренно, поэтому у подростков, людей старше 65 лет, тех, кто кофеин не пьёт совсем, и тех, кто пьёт его много, всё может быть иначе. Границы опираются на статистическую значимость, а люди разные. Авторы советуют считать эти границы отправной точкой и подстраиваться под собственный сон.[3]",
          },
        ],
      },
      {
        heading: `Что проверяет опыт ${BRAND_NAME}`,
        blocks: [
          {
            kind: "p",
            text: `Опыт ${BRAND_NAME} задаёт вопрос поуже: в дни без кофеина после 14:00 — без кофе, чёрного и зелёного чая, колы и энергетиков — больше ли у вас энергии на следующее утро?[4] Дни выбирает жребий, а каждое утро вы оцениваете энергию от 1 до 5.`,
          },
          {
            kind: "list",
            items: [
              {
                title: "Он не измеряет сон",
                text: "Только утреннюю энергию. В исследовании Дрейка люди сами не заметили потерянного часа сна,[2] так что утренняя оценка может пропустить то, что видит монитор сна.",
              },
              {
                title: "Он не находит вашу границу",
                text: "Он сравнивает одно время, 14:00, с вашими обычными днями. Если вы ложитесь в 23:00, 14:00 — это за девять часов до сна, если в 22:00 — за восемь, чуть меньше 8,8 часа из обзора для чашки.",
              },
              { title: "Ответ касается только вас", text: "Каким бы ни вышел результат, он о ваших утрах, а не о людях вообще." },
            ],
          },
          { kind: "p", text: "Эта страница — не медицинский совет." },
        ],
      },
    ],
    tryTitle: "Проверьте на себе",
    tryText: "Опыт идёт 28 ночей, и первая ночь приходится на день, когда вы вступаете. Поэтому вступайте до 14:00: позже 14:00 первого дня уже пройдут. Для опыта нужен бесплатный аккаунт, а без регистрации можно посмотреть демо.",
    tryPrimary: "Посмотреть опыт",
    trySecondary: "Посмотреть демо",
    sourcesTitle: "Источники",
    checked: (date) => `Масрур Мансуров · источники проверены ${date}`,
    sourceNotes: [
      "Само исследование. Мы прочитали его аннотацию: полный текст нам не был доступен.",
      "Американская академия медицины сна о том же исследовании: сколько было участников и час потерянного сна.",
      "Метаанализ, в открытом доступе.",
      "Что опыт просит не пить и как его оценивают.",
    ],
  },
}
