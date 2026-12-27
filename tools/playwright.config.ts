import { defineConfig, devices } from "@playwright/test"

// Screenshots for the rebrand (before/after). Uses the production build on port 3100,
// like the e2e suite, but without its global setup. Run: npx playwright test -c tools/playwright.config.ts
export default defineConfig({
  testDir: ".",
  workers: 1,
  timeout: 30 * 60_000,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3100", timezoneId: "Asia/Dushanbe", ...devices["Desktop Chrome"] },
  webServer: {
    command: "npm run build && npm run start -- -p 3100",
    cwd: "..",
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 300_000,
  },
})
