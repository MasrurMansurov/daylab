import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // "${…}" in ordinary quotes is shown as is (it reached the live site once: en.ts closing note)
  { rules: { "no-template-curly-in-string": "error" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Supabase Edge Functions run on Deno with their own tooling
    "supabase/functions/**",
    "public/sw.js",
  ]),
]);

export default eslintConfig;
