import { fileURLToPath } from "node:url"

import { defineConfig } from "vitest/config"

// The simulation runs only on its own (minutes, not seconds): npx vitest run -c tools/lab-sim/vitest.config.ts
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } },
  test: { include: ["tools/lab-sim/*.test.ts"], testTimeout: 6 * 60 * 60_000, reporters: ["verbose"] },
})
