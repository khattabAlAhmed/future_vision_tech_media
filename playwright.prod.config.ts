import { defineConfig } from "@playwright/test";

import base from "./playwright.config";

// The same suite against a production build (spec 0003/0001): 404 bodies are
// only server rendered there. Port 3100, so a dev server can stay up. Built
// as Vercel Production, so the design preview page is a 404 (spec 0004, AC-13).
const baseURL = "http://localhost:3100";

export default defineConfig({
  ...base,
  metadata: { prod: true },
  use: { ...base.use, baseURL },
  webServer: {
    command: "npm run build && npm run start -- -p 3100",
    url: baseURL,
    reuseExistingServer: false,
    env: { VERCEL_ENV: "production" },
    timeout: 300_000,
  },
});
