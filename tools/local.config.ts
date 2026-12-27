import { defineConfig, devices } from "@playwright/test"

import base from "../playwright.config"

// Scripts that change data (the README's screenshots), on the LOCAL test database only:
// the guard, the local build and the fresh tester/demo come from the e2e suite's config.
// Run: npm run e2e -- -c tools/local.config.ts
export default defineConfig({
  ...base,
  testDir: ".",
  testMatch: /readme-shots\.spec\.ts/,
  globalSetup: "../e2e/global-setup.ts",
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: { ...base.webServer!, cwd: ".." } as typeof base.webServer,
})
