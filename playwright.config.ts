import { defineConfig, devices } from "@playwright/test";

// Browser tests against the real dev server, which reads the Sanity
// `development` dataset from .env.local. Run `npm run seed` first.
export default defineConfig({
  testDir: "e2e",
  reporter: "line",
  use: { baseURL: "http://localhost:3000" },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000/en",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
