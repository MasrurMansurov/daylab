import { describe, expect, it } from "vitest"

import { INDEXABLE_PATHS } from "@/lib/seo"

import { ARTICLES, urlOf, type ArticleBlock, type ArticleText } from "./index"

const texts = (t: ArticleText) => [
  t.lead,
  ...t.sections.flatMap((s) =>
    s.blocks.flatMap((b) =>
      b.kind === "p"
        ? [b.text]
        : b.kind === "list"
          ? b.items.map((i) => i.text)
          : b.kind === "table"
            ? b.rows.flat()
            : b.kind === "entry"
              ? [...b.facts.map(([, v]) => v), b.fits, b.notFits]
              : [b.caption]
    )
  ),
]
const shape = (b: ArticleBlock) =>
  b.kind === "list" ? `list${b.ordered ? "-ordered" : ""}:${b.items.length}` : b.kind === "table" ? `table:${b.rows.length}` : b.kind === "entry" ? `entry:${b.title}:${b.facts.length}` : b.kind
const digits = (s: string) => (s.match(/\d+/g) ?? []).join(" ")

describe.each(ARTICLES)("guide $slug", (a) => {
  it("is in the sitemap", () => {
    expect(INDEXABLE_PATHS).toContain(`/guides/${a.slug}`)
  })

  it("has the same structure in English and Russian", () => {
    expect(a.ru.sections.length).toBe(a.en.sections.length)
    a.en.sections.forEach((s, i) => expect(a.ru.sections[i].blocks.map(shape)).toEqual(s.blocks.map(shape)))
    expect(a.ru.sourceNotes.length).toBe(a.sources.length)
    expect(a.en.sourceNotes.length).toBe(a.sources.length)
  })

  it("cites only sources it lists, the same ones in both languages", () => {
    for (const locale of ["en", "ru"] as const) {
      const cited = texts(a[locale]).flatMap((t) => [...t.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))
      for (const n of cited) expect(n, `[${n}] in ${locale}`).toBeLessThanOrEqual(a.sources.length)
      expect(new Set(cited).size, `every source is cited (${locale})`).toBe(a.sources.length)
    }
    const order = (locale: "en" | "ru") => texts(a[locale]).map((t) => [...t.matchAll(/\[(\d+)\]/g)].map((m) => m[1]).join(","))
    expect(order("ru")).toEqual(order("en"))
  })

  it("gives the same numbers in both tables", () => {
    a.en.sections.forEach((s, i) =>
      s.blocks.forEach((b, j) => {
        if (b.kind !== "table") return
        const ru = a.ru.sections[i].blocks[j] as typeof b
        const nums = (rows: string[][]) => rows.map(([, ...values]) => values.map((v) => digits(v.replace(/(\d),(\d{3})/g, "$1$2").replace(/(\d)[.,](\d)/g, "$1.$2"))))
        expect(nums(ru.rows)).toEqual(nums(b.rows))
        expect(ru.head.length).toBe(b.head.length)
      })
    )
  })

  it("gives the same numbers in both languages' app facts", () => {
    a.en.sections.forEach((s, i) =>
      s.blocks.forEach((b, j) => {
        if (b.kind !== "entry") return
        const ru = a.ru.sections[i].blocks[j] as typeof b
        expect(ru.facts.map(([, v]) => digits(v)), b.title).toEqual(b.facts.map(([, v]) => digits(v)))
      })
    )
  })

  it("fits a search result: title up to 60, description up to 160 characters", () => {
    for (const locale of ["en", "ru"] as const) {
      expect(a[locale].metaTitle.length, locale).toBeLessThanOrEqual(60)
      expect(a[locale].metaDescription.length, locale).toBeLessThanOrEqual(160)
    }
  })

  it("links only to guides that exist, the same ones in both languages", () => {
    const links = (locale: "en" | "ru") => texts(a[locale]).flatMap((t) => [...t.matchAll(/\[[^\]]+\]\((\/[^)]*)\)/g)].map((m) => m[1]))
    for (const href of links("en")) expect(ARTICLES.map((x) => `/guides/${x.slug}`), href).toContain(href)
    expect(links("ru")).toEqual(links("en"))
  })

  it("links every source", () => {
    for (const s of a.sources) for (const locale of ["en", "ru"] as const) expect(urlOf(s, locale)).toMatch(/^https:\/\//)
  })
})
