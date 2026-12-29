import { afterEach, describe, expect, it, vi } from "vitest"

/**
 * Spanish is behind NEXT_PUBLIC_LOCALE_ES (src/i18n/locales.ts). With it off, the site must be
 * exactly what it was: English and Russian, the same sitemap, hreflang and robots, no Spanish
 * anywhere, a Spanish browser sent to English. With it on, Spanish appears everywhere but /guides.
 * The flag is read when the modules load, so each case loads them afresh.
 */
async function load(spanish: boolean) {
  vi.resetModules()
  vi.stubEnv("NEXT_PUBLIC_LOCALE_ES", spanish ? "1" : "")
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://getdaylab.com")
  return {
    config: await import("./config"),
    account: await import("./account"),
    seo: await import("@/lib/seo"),
    links: await import("@/lib/auth-links"),
    sitemap: (await import("@/app/sitemap")).default,
    robots: (await import("@/app/robots")).default,
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

/** robots.txt's Disallow before Spanish existed (seo-1, 867d077), written out by hand. */
const ROBOTS_BEFORE = [
  "/en/dashboard", "/ru/dashboard", "/en/experiments", "/ru/experiments", "/en/progress", "/ru/progress",
  "/en/habits", "/ru/habits", "/en/friends", "/ru/friends", "/en/archive", "/ru/archive",
  "/en/settings", "/ru/settings", "/en/me", "/ru/me", "/en/wrapped", "/ru/wrapped", "/auth/",
]

describe("Spanish off (the default): English and Russian exactly as before", () => {
  it("serves two languages, and a Spanish browser gets English", async () => {
    const { config } = await load(false)
    expect(config.locales).toEqual(["en", "ru"])
    expect(config.isLocale("es")).toBe(false)
    expect(config.splitLocale("/es/dashboard")).toEqual({ locale: null, path: "/es/dashboard" })
    for (const header of ["es", "es-ES,es;q=0.9", "es-MX,es;q=0.9,en;q=0.5", "es-419"]) expect(config.localeFromAcceptLanguage(header), header).toBe("en")
    expect(config.localeFromAcceptLanguage("ru-RU,ru;q=0.9")).toBe("ru")
    expect(config.localeNames.en).toBe("English")
  })

  it("lists the same sitemap: every page in English and Russian, nothing in Spanish", async () => {
    const { sitemap, seo } = await load(false)
    const entries = sitemap()
    expect(entries).toHaveLength(seo.INDEXABLE_PATHS.length * 2)
    for (const e of entries) {
      expect(e.url).toMatch(/^https:\/\/getdaylab\.com\/(en|ru)(\/|$)/)
      expect(Object.keys(e.alternates!.languages!)).toEqual(["en", "ru", "x-default"])
    }
    expect(JSON.stringify(entries)).not.toContain("/es")
  })

  it("keeps the same hreflang and og:locale", async () => {
    const { seo } = await load(false)
    expect(seo.alternatesFor("ru", "/lab")).toEqual({
      canonical: "/ru/lab",
      languages: { en: "/en/lab", ru: "/ru/lab", "x-default": "/en/lab" },
    })
    expect(seo.alternatesFor("en", "")!.languages).toEqual({ en: "/en", ru: "/ru", "x-default": "/" })
    expect(seo.openGraphFor("en", "").locale).toBe("en_US")
    expect(seo.openGraphFor("en", "").alternateLocale).toEqual(["ru_RU"])
    expect(seo.openGraphFor("ru", "/guides").alternateLocale).toEqual(["en_US"])
  })

  it("keeps the same robots.txt", async () => {
    const { robots } = await load(false)
    expect(robots().rules).toEqual({ userAgent: "*", allow: "/", disallow: ROBOTS_BEFORE })
  })

  it("treats /es/… as no language at all, and writes no language to accounts", async () => {
    const { links, account } = await load(false)
    expect(links.localeOf("/es/lab/phone-night")).toBeUndefined()
    expect(links.joinPage("/es/lab/phone-night")).toBeNull()
    expect(links.joinPage("/ru/lab/phone-night")).toBe("/ru/lab/phone-night")
    expect(account.accountLocale("en")).toEqual({})
    expect(account.guestSignIn("ru")).toBeUndefined()
  })
})

describe("Spanish on (NEXT_PUBLIC_LOCALE_ES=1)", () => {
  it("serves Spanish, and every es-* browser gets it", async () => {
    const { config } = await load(true)
    expect(config.locales).toEqual(["en", "ru", "es"])
    for (const header of ["es", "es-ES,es;q=0.9", "es-MX,es;q=0.9,en;q=0.5", "es-419", "es-AR"]) expect(config.localeFromAcceptLanguage(header), header).toBe("es")
    expect(config.localeFromAcceptLanguage("pt-BR,pt;q=0.9")).toBe("en")
    expect(config.localesOf("/lab")).toEqual(["en", "ru", "es"])
    expect(config.localesOf("/guides")).toEqual(["en", "ru"])
    expect(config.localesOf("/guides/does-this-habit-work")).toEqual(["en", "ru"])
    // a page that merely starts with the same letters is not /guides
    expect(config.localesOf("/guidesx")).toEqual(["en", "ru", "es"])
  })

  it("puts Spanish in the sitemap and hreflang, except /guides; x-default stays English", async () => {
    const { sitemap, seo } = await load(true)
    const urls = sitemap().map((e) => e.url)
    expect(urls).toContain("https://getdaylab.com/es")
    expect(urls).toContain("https://getdaylab.com/es/lab/no-late-caffeine")
    expect(urls.some((u) => u.includes("/es/guides"))).toBe(false)
    expect(urls.filter((u) => u.includes("/en/guides")).length).toBeGreaterThan(0)
    expect(seo.alternatesFor("en", "/lab")!.languages).toEqual({ en: "/en/lab", ru: "/ru/lab", es: "/es/lab", "x-default": "/en/lab" })
    expect(seo.alternatesFor("en", "")!.languages).toMatchObject({ es: "/es", "x-default": "/" })
    expect(seo.alternatesFor("en", "/guides")!.languages).toEqual({ en: "/en/guides", ru: "/ru/guides", "x-default": "/en/guides" })
    expect(seo.openGraphFor("es", "/lab").locale).toBe("es_ES")
  })

  it("keeps crawlers out of the Spanish app pages too", async () => {
    const { robots } = await load(true)
    const disallow = (robots().rules as { disallow: string[] }).disallow
    expect(disallow).toContain("/es/dashboard")
    expect(disallow).toContain("/es/wrapped")
  })

  it("follows the language through sign-in links and into the account", async () => {
    const { links, account } = await load(true)
    expect(links.localeOf("/es/lab/phone-night")).toBe("es")
    expect(links.joinPage("/es/c/january-2027")).toBe("/es/c/january-2027")
    expect(account.accountLocale("es")).toEqual({ data: { daylab_locale: "es" } })
    expect(account.guestSignIn("es")).toEqual({ options: { data: { daylab_locale: "es" } } })
  })
})
