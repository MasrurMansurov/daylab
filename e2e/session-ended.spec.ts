import { createClient } from "@supabase/supabase-js"
import { expect, test } from "@playwright/test"

import { addHabit } from "./actions"
import { e2eSupabase } from "./local-db"

// A session that ended elsewhere (a password reset or "sign out everywhere" ends every other
// device's): the app pages ask Supabase while they render (src/components/session-gate.tsx), so
// that browser sees none of its data — not even in the HTML — and lands on sign-in, once.

test("an ended session sees none of its data and goes to sign-in", async ({ page }) => {
  const { url, key, secretKey } = e2eSupabase({ needSecret: true })
  await page.goto("/en/login")
  await page.getByLabel("Email").fill("tester@daylab.dev")
  await page.getByLabel("Password").fill("daylab-tester")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/en\/dashboard$/)
  const name = `E2E private ${Date.now()}`
  await addHabit(page, name)

  // another device signs out everywhere: every session of the account ends (this one too)
  const other = createClient(url, key, { auth: { persistSession: false } })
  const { error } = await other.auth.signInWithPassword({ email: "tester@daylab.dev", password: "daylab-tester" })
  expect(error).toBeNull()
  await other.auth.signOut({ scope: "global" })

  try {
    // what the server sends this browser for Today: no habit, not in the HTML nor the page's data
    const res = await page.request.get("/en/dashboard")
    const body = await res.text()
    expect(body).not.toContain(name)
    expect(body).toContain("/auth/ended")

    // in the browser: to sign-in, once, with this browser's session cookies gone
    await page.goto("/en/dashboard")
    await expect(page).toHaveURL(/\/en\/login$/)
    await expect(page.getByText(name)).toHaveCount(0)
    expect((await page.context().cookies()).filter((c) => /^sb-[^-]+-auth-token/.test(c.name))).toHaveLength(0)
    await page.goto("/en/dashboard")
    await expect(page).toHaveURL(/\/en\/login$/)
  } finally {
    const admin = createClient(url, secretKey!, { auth: { persistSession: false } })
    await admin.from("habits").delete().eq("name", name)
  }
})

test("/auth/ended signs nobody out by itself: a live session goes back to Today", async ({ page }) => {
  await page.goto("/en/login")
  await page.getByLabel("Email").fill("tester@daylab.dev")
  await page.getByLabel("Password").fill("daylab-tester")
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click()
  await expect(page).toHaveURL(/\/en\/dashboard$/)
  await page.goto("/auth/ended?locale=en")
  await expect(page).toHaveURL(/\/en\/dashboard$/)
  expect((await page.context().cookies()).some((c) => /^sb-[^-]+-auth-token/.test(c.name))).toBe(true)
})
