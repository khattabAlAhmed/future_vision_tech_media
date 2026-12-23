import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Unit and integration tests. Browser tests live in e2e/ and run with Playwright.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: [
      "src/**/*.test.{ts,tsx}",
      "seed/**/*.test.ts",
      "scripts/**/*.test.ts",
    ],
  },
});
