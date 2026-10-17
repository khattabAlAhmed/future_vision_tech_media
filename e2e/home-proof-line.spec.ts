import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Spec 0002, AC-8. The scaffold home page reads site settings from the
// `development` dataset. Run `npm run seed` first so the numbers match.

const pages = [
  {
    locale: "ar",
    brand: "فيوتشر فيجن | تقنية وإعلام",
    headline: "نصنع ما يُبنى… وما يُرى",
    proof: "المشاريع: +12 · سنوات الخبرة: 5 · العملاء: 9",
  },
  {
    locale: "en",
    brand: "Future Vision | Tech & Media",
    headline: "Built to work. Made to be seen.",
    proof: "12+ projects · 5 years · 9 clients",
  },
];

for (const { locale, brand, headline, proof } of pages) {
  test.describe(`/${locale}`, () => {
    // covers: AC-8
    test("shows the short brand name, headline and proof line", async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      await expect(
        page.getByRole("heading", { level: 1, name: brand }),
      ).toBeVisible();
      await expect(page.getByText(headline, { exact: true })).toBeVisible();
      await expect(page.getByText(proof, { exact: true })).toBeVisible();
    });

    // covers: AC-8 (main page text is in the HTML without JavaScript)
    test("has the same text in the server HTML", async ({ request }) => {
      const response = await request.get(`/${locale}`);
      expect(response.status()).toBe(200);
      const html = await response.text();
      expect(html).toContain(brand.replace("&", "&amp;"));
      expect(html).toContain(proof);
    });

    test("has no WCAG A or AA violations", async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
    });
  });
}

test("an unknown language gives the not found page, never English", async ({
  request,
}) => {
  const response = await request.get("/fr");
  expect(response.status()).toBe(404);
  expect(await response.text()).not.toContain("12+ projects");
});
