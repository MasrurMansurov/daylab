import { describe, expect, it } from "vitest"

import { anyProtocol, isRolling } from "@/lib/lab"
import { INDEXABLE_PATHS } from "@/lib/seo"

import { GUIDE_EXPERIMENTS, GUIDE_SLUGS, IF_THEN_SOURCE } from "./habit-guides"

describe("habit guides → experiments", () => {
  it("lead only to rolling experiments (open on any night, never a closed season)", () => {
    for (const [key, slugs] of Object.entries(GUIDE_EXPERIMENTS)) {
      expect(GUIDE_SLUGS).toHaveProperty(key)
      for (const slug of slugs ?? []) {
        const p = anyProtocol(slug)
        expect(p, `${key} → ${slug}`).not.toBeNull()
        expect(isRolling(p!), `${key} → ${slug} is rolling`).toBe(true)
        expect(INDEXABLE_PATHS).toContain(`/lab/${slug}`)
      }
    }
  })

  it("cite the if-then meta-analysis by its DOI", () => {
    expect(IF_THEN_SOURCE).toBe("https://doi.org/10.1016/S0065-2601(06)38002-1")
  })
})
