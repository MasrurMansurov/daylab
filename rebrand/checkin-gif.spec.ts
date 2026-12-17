import { writeFileSync } from "node:fs"
import { expect, test } from "@playwright/test"

// docs/screenshots/checkin.gif: one check-in on the demo, before and after (sharp).
// It taps a cell, so it runs only against the LOCAL test database, like the e2e suite:
//   npm run e2e -- -c rebrand/local.config.ts
// (the database is rebuilt and the demo made afresh first; e2e/local-db.ts refuses production).
const OUT = "docs/screenshots"

test("checkin gif", async ({ browser }) => {
  // one check-in, before and after, joined into docs/screenshots/checkin.gif (sharp)
  const sharp = (await import("sharp")).default
  const ctx = await browser.newContext({ viewport: { width: 760, height: 520 }, deviceScaleFactor: 1, colorScheme: "light" })
  const p = await ctx.newPage()
  await p.goto("/en/login")
  await p.getByLabel("Email").fill("demo@streakly.dev")
  await p.getByLabel("Password").fill("streakly-demo")
  await p.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(p).toHaveURL(/dashboard/)
  // pin the card by its id: a "not done yet" filter would jump to the next card after the click
  const first = p.locator("[id^=habit-]").filter({ has: p.locator('button[aria-pressed="false"][aria-label^="Mark"]') }).first()
  const id = await first.getAttribute("id")
  const card = p.locator(`#${id}`)
  const toggle = card.locator('button[aria-pressed][aria-label^="Mark"]').first()
  await card.scrollIntoViewIfNeeded()
  await p.waitForTimeout(600)
  // a fixed region — the card's top row (the cell, the name, the streak): the card grows after the
  // check-in (a question row appears), so element shots would jump
  const box = (await card.boundingBox())!
  const clip = { x: box.x, y: box.y, width: box.width, height: 92 }
  // two states, before and after the tap: GIF has 256 colors, so the half-filled frames of the
  // real 220 ms fill came out as gray noise
  const before = await p.screenshot({ clip })
  await toggle.click()
  await expect(toggle).toHaveAttribute("aria-pressed", "true")
  await p.waitForTimeout(700)
  const after = await p.screenshot({ clip })
  const frames = [before, after]
  // undo the same toggle: the demo stays as it was
  await toggle.click()
  await expect(toggle).toHaveAttribute("aria-pressed", "false")
  await p.waitForTimeout(800)
  await ctx.close()

  const meta = await sharp(frames[0]).metadata()
  const w = meta.width!, h = meta.height!
  const raws = await Promise.all(frames.map((f) => sharp(f).resize(w, h).ensureAlpha().raw().toBuffer()))
  const gif = await sharp(Buffer.concat(raws), { raw: { width: w, height: h * raws.length, channels: 4, pageHeight: h } as never })
    .gif({ loop: 0, delay: [1400, 2200], effort: 7 })
    .toBuffer()
  writeFileSync(`${OUT}/checkin.gif`, gif)
})
