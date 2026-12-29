import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // the domain move's pages: never cached, and the address they were opened at goes nowhere
  async headers() {
    return ["moving", "handoff"].map((page) => ({
      // every language the code knows (src/i18n/locales.ts); a disabled one has no such page anyway
      source: `/:locale(en|ru|es)/${page}`,
      headers: [
        { key: "Cache-Control", value: "no-store" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }))
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
