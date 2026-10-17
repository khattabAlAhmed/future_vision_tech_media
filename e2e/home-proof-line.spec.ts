import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Spec 0002 AC-8 and spec 0003 AC-1, AC-11. The scaffold home page reads site
// settings from the `development` dataset. Run `npm run seed` first so the
// numbers and the Saudi override match.

const arabicProof = "المشاريع: +12 · سنوات الخبرة: 5 · العملاء: 9";
const englishProof = "12+ projects · 5 years · 9 clients";

const pages = [
  {
    edition: "ar",
    lang: "ar",
    dir: "rtl",
    brand: "فيوتشر فيجن | تقنية وإعلام",
    headline: "نصنع ما يُبنى… وما يُرى",
    proof: arabicProof,
  },
  {
    edition: "en",
    lang: "en",
    dir: "ltr",
    brand: "Future Vision | Tech & Media",
    headline: "Built to work. Made to be seen.",
    proof: englishProof,
  },
  {
    edition: "sa",
    lang: "ar",
    dir: "rtl",
    brand: "فيوتشر فيجن | تقنية وإعلام",
    headline: "[تجربة] عنوان النسخة السعودية",
    proof: arabicProof,
  },
  {
    edition: "sa-en",
    lang: "en",
    dir: "ltr",
    brand: "Future Vision | Tech & Media",
    headline: "[Test] Saudi version headline",
    proof: englishProof,
  },
];

for (const { edition, lang, dir, brand, headline, proof } of pages) {
  test.describe(`/${edition}`, () => {
    // covers: AC-1, AC-11 (spec 0003), AC-8 (spec 0002)
    test("shows the brand, the edition's headline and the proof line", async ({
      page,
    }) => {
      await page.goto(`/${edition}`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(
        page.getByRole("heading", { level: 1, name: brand }),
      ).toBeVisible();
      await expect(page.getByText(headline, { exact: true })).toBeVisible();
      await expect(page.getByText(proof, { exact: true })).toBeVisible();
    });

    // covers: AC-8 (spec 0002, main page text is in the HTML without JavaScript)
    test("has the same text in the server HTML", async ({ request }) => {
      const response = await request.get(`/${edition}`);
      expect(response.status()).toBe(200);
      const html = await response.text();
      expect(html).toContain(`<html lang="${lang}" dir="${dir}">`);
      expect(html).toContain(brand.replace("&", "&amp;"));
      expect(html).toContain(proof);
    });

    test("has no WCAG A or AA violations", async ({ page }) => {
      await page.goto(`/${edition}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
    });
  });
}
