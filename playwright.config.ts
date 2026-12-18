import { defineConfig, devices } from "@playwright/test"

import { e2eSupabase } from "./e2e/local-db"

// The tests change data, so they run only against a local Supabase (e2e/local-db.ts). This line
// stops the run, before anything is built, started or written, if the database isn't local.
const supabase = e2eSupabase({ needSecret: true })

// its own port, and never an already running server: one built earlier may point at production
const PORT = 3200

export default defineConfig({
  testDir: "./e2e",
  // makes the tester and demo accounts afresh on the local database before every run
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false, // tests share the demo account
  workers: 1,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    timezoneId: "Asia/Dushanbe",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /(public|nav)\.spec\.ts/, grepInvert: /installable/ },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 240_000,
    // the app is built against the local database (these override .env.local)
    env: {
      NEXT_PUBLIC_SUPABASE_URL: supabase.url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabase.key,
      // the domain move (e2e/domain-move.spec.ts): this build is the new address at localhost,
      // and the same server at old.localhost plays the old one (another site to the browser)
      NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
      LEGACY_HOSTS: "old.localhost",
      SUPABASE_SECRET_KEY: supabase.secretKey!,
    },
  },
})
