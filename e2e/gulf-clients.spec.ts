import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Spec 0018 on the test seed (`npm run seed`, or `npm run offline:content`):
// the Gulf group holds an intro and two topics (contract, meetings).

test.describe("working with Gulf clients", () => {
  // covers: AC-1
  test("shows the intro and every topic in dashboard order", async ({
    page,
  }) => {
    await page.goto("/en/gulf-clients");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Working with Gulf clients",
    );
    const main = page.getByRole("main");
    await expect(
      main.getByText("[Test] Gulf clients page intro."),
    ).toBeVisible();
    await expect(main.getByRole("heading", { level: 3 })).toHaveText([
      "[Test] Contract",
      "[Test] Meetings",
    ]);
    await expect(main).not.toContainText(/\b(SAR|USD|\$|ريال)\s?\d/);
  });

  // covers: AC-2
  test("the header links to it on the Saudi version only, the footer everywhere", async ({
    page,
  }) => {
    await page.goto("/sa-en");
    // In the header bar from lg, in the header's menu below it.
    await expect(
      page.getByRole("banner").locator("a[href='/sa-en/gulf-clients']"),
    ).not.toHaveCount(0);
    await expect(
      page.getByRole("contentinfo").locator("a[href='/sa-en/gulf-clients']"),
    ).toHaveCount(1);

    await page.goto("/en");
    await expect(
      page.getByRole("banner").locator("a[href='/en/gulf-clients']"),
    ).toHaveCount(0);
    await expect(
      page.getByRole("contentinfo").locator("a[href='/en/gulf-clients']"),
    ).toHaveCount(1);
  });

  // covers: AC-3
  test("the Saudi home invites to the page, the Yemen home does not", async ({
    page,
  }) => {
    await page.goto("/sa");
    const band = page.locator('section[aria-labelledby="home-gulf"]');
    await expect(band.locator("a[href='/sa/gulf-clients']")).toHaveCount(1);
    await page.goto("/ar");
    await expect(
      page.locator('section[aria-labelledby="home-gulf"]'),
    ).toHaveCount(0);
  });

  for (const [url, theme] of [
    ["/sa/gulf-clients", "dark"],
    ["/en/gulf-clients", "light"],
  ] as const) {
    // covers: AC-5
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

test.describe("Saudi version", () => {
  // covers: spec 0017 AC-1
  test("the tagline shows on the Saudi version only", async ({ page }) => {
    await page.goto("/sa-en");
    await expect(
      page.getByRole("main").getByText("[Test] Saudi version line"),
    ).toBeVisible();
    await expect(
      page.getByRole("contentinfo").getByText("[Test] Saudi version line"),
    ).toHaveCount(1);
    await page.goto("/sa");
    await expect(
      page.getByRole("main").getByText("[تجربة] سطر النسخة السعودية"),
    ).toBeVisible();
    await page.goto("/en");
    await expect(page.getByText("[Test] Saudi version line")).toHaveCount(0);
  });
});
