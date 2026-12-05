import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { editionKeys, editions } from "../src/lib/i18n/editions";

// Spec 0014: the About page on the test seed (`npm run seed`, or
// `npm run offline:content`): a two paragraph story, two process steps, two
// commitments (one with "24h"), one team member with a photo, and the
// shared numbers 12, 5 and 9.

const text = {
  ar: {
    title: "من نحن",
    lead: "[تجربة] الفقرة الأولى من القصة.",
    member: "[تجربة] سارة",
  },
  en: {
    title: "About",
    lead: "[Test] The story's first paragraph.",
    member: "[Test] Sara",
  },
} as const;

test.describe("about page", () => {
  for (const edition of editionKeys) {
    const t = text[editions[edition].locale];

    // covers: AC-1, AC-2
    test(`/${edition}/about shows the story, process, team and commitments`, async ({
      page,
    }) => {
      const response = await page.goto(`/${edition}/about`);
      expect(response?.status()).toBe(200);
      const main = page.getByRole("main");
      await expect(
        main.getByRole("heading", { level: 1, name: t.title }),
      ).toBeVisible();
      await expect(main.getByText(t.lead)).toBeVisible();
      await expect(main.locator("#about-process + ol > li")).toHaveCount(2);
      await expect(
        main.getByRole("heading", { level: 3, name: t.member }),
      ).toBeVisible();
      await expect(main.locator("#about-team ~ ul img")).toHaveAttribute(
        "alt",
        /\S/,
      );
      await expect(main.getByText("24h")).toBeVisible();
    });
  }

  // covers: AC-3
  test("the numbers are the shared site settings numbers", async ({ page }) => {
    await page.goto("/en/about");
    const numbers = page.getByRole("main").locator("dl dd");
    await expect(numbers).toHaveText(["12+", "5", "9"]);
  });

  // covers: AC-5
  test("carries AboutPage, Person and breadcrumb data with no price", async ({
    page,
  }) => {
    await page.goto("/ar/about");
    const raw = (
      await page.locator('script[type="application/ld+json"]').allTextContents()
    ).join("");
    expect(raw).toContain('"AboutPage"');
    expect(raw).toContain('"Person"');
    expect(raw).toContain('"BreadcrumbList"');
    expect(raw).not.toMatch(/"(offers|price|aggregateRating|review)"/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(
      5,
    );
  });

  // covers: AC-4 (the nav link exists while the story does)
  test("the header links to the page", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop", "desktop header");
    await page.goto("/en");
    await expect(
      page
        .getByRole("banner")
        .getByRole("link", { name: "About", exact: true }),
    ).toHaveAttribute("href", "/en/about");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    // covers: AC-1
    test("the page text is in the HTML", async ({ page }) => {
      await page.goto("/en/about");
      await expect(page.getByText(text.en.lead)).toBeVisible();
      await expect(page.getByText(text.en.member)).toBeVisible();
    });
  });

  for (const [url, theme] of [
    ["/en/about", "dark"],
    ["/ar/about", "light"],
  ] as const) {
    // covers: AC-6
    test(`${url} (${theme}): axe finds no violations`, async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        {
          name: "fv_theme",
          value: theme,
          url: baseURL ?? "http://localhost:3000",
        },
      ]);
      await page.goto(url);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
