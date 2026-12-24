import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Spec 0015: the home blocks on the test seed (`npm run seed`, or
// `npm run offline:content`). Marked "show on home": the web development
// service (Built), the portal case study, and one testimonial whose market
// is Saudi Arabia only. The hero itself is covered by v-hero,
// home-proof-line and media-clip.

test.describe("home blocks", () => {
  // covers: AC-3
  test("each door lists its services marked for home and links to its overview", async ({
    page,
  }) => {
    await page.goto("/en");
    const doors = page.getByRole("main").locator("#home-doors + div");
    const built = doors.getByRole("list", { name: "Built services" });
    await expect(built.getByRole("link")).toHaveText([
      "[Test] Web development",
    ]);
    await expect(
      doors.getByRole("list", { name: "Seen services" }),
    ).toHaveCount(0);
    await expect(
      doors.getByRole("link", { name: "Explore what we build" }),
    ).toHaveAttribute("href", "/en/built");
    await expect(
      doors.getByRole("link", { name: "Explore what we make seen" }),
    ).toHaveAttribute("href", "/en/seen");
  });

  // covers: AC-4
  test("selected work shows only the case study marked for home", async ({
    page,
  }) => {
    await page.goto("/ar");
    const section = page.locator('section[aria-labelledby="home-work"]');
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "[تجربة] بوابة وفيلم تعريفي",
    ]);
    await expect(
      section.getByRole("link", { name: "شاهد كل أعمالنا" }),
    ).toHaveAttribute("href", "/ar/work");
  });

  // covers: AC-4
  test("the Saudi testimonial shows on /sa only, labelled when translated", async ({
    page,
  }) => {
    await page.goto("/sa-en");
    const section = page.locator(
      'section[aria-labelledby="home-testimonials"]',
    );
    await expect(
      section.getByText("[Test] Great and fast work."),
    ).toBeVisible();
    await expect(section.getByText("Translated")).toBeVisible();

    await page.goto("/en");
    await expect(
      page.locator('section[aria-labelledby="home-testimonials"]'),
    ).toHaveCount(0);
  });

  // covers: AC-5
  test("no image is eager: the headline is the largest paint", async ({
    page,
  }) => {
    await page.goto("/en");
    await expect(page.locator('main img[loading="eager"]')).toHaveCount(0);
  });

  for (const [url, theme] of [
    ["/en", "dark"],
    ["/sa", "light"],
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
