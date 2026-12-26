import { defineConfig, devices } from "@playwright/test"

import base from "../playwright.config"

// Today's timing on the LOCAL test database, the production build the e2e suite makes
// (port 3200), with the e2e demo account — for A/B runs of two branches on one machine.
// Run: DEMO_EMAIL=demo@daylab.dev DEMO_PASSWORD=daylab-demo PERF_URL=http://localhost:3200 \
//      npm run e2e -- -c rebrand/local-perf.config.ts
export default defineConfig({
  ...base,
  testDir: ".",
  testMatch: /perf-today\.spec\.ts/,
  globalSetup: "../e2e/global-setup.ts",
  timeout: 30 * 60_000,
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: { ...base.webServer!, cwd: ".." } as typeof base.webServer,
})
