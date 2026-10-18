import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Spec 0004: the design system preview page and the component rules it
// shows. `npm run test:e2e` (dev) proves the page renders; `npm run
// test:e2e:prod` builds with VERCEL_ENV=production and proves the 404.

const isProd = () => test.info().config.metadata.prod === true;

const editions = [
  { edition: "ar", dir: "rtl" },
  { edition: "en", dir: "ltr" },
  { edition: "sa", dir: "rtl" },
  { edition: "sa-en", dir: "ltr" },
] as const;

test.describe("design preview gate", () => {
  // covers: AC-13
  test("is a 404 on a Production build and a noindex page elsewhere", async ({
    request,
  }) => {
    const response = await request.get("/en/design");
    if (isProd()) {
      expect(response.status()).toBe(404);
      return;
    }
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/);
    expect(html).not.toContain('rel="alternate"');
  });
});

for (const { edition, dir } of editions) {
  test.describe(`/${edition}/design`, () => {
    test.skip(() => isProd(), "The preview page is a 404 on Production.");

    // covers: AC-13
    test("has no accessibility violations", async ({ page }) => {
      await page.goto(`/${edition}/design`);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
    });
  });
}

test.describe("design preview content", () => {
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

  // covers: AC-4, AC-13
  test("shows every color token and no failing contrast pair", async ({
    page,
  }) => {
    await page.goto("/en/design");
    const colors = page.getByRole("region", { name: "Color · table" });
    await expect(colors.locator("tbody tr")).toHaveCount(12);
    const contrast = page.getByRole("region", {
      name: "Contrast pairs · table",
    });
    await expect(contrast.locator("tbody tr").first()).toBeVisible();
    await expect(contrast.getByText("Fails")).toHaveCount(0);
  });

  // covers: AC-11
  test("keeps disclosure answers in the HTML and opens one at a time", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/ar/design");
    const items = page.locator("#faq details");
    await expect(items).toHaveCount(3);
    await expect(items.nth(1)).toContainText("نعم، نعمل عن بُعد");
    await expect(items.first()).toHaveAttribute("open", "");
    await items.nth(1).locator("summary").click();
    await expect(items.nth(1)).toHaveAttribute("open", "");
    await expect(items.first()).not.toHaveAttribute("open", "");
    await context.close();
  });
});
