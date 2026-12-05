import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { editionKeys, editions, type Edition } from "../src/lib/i18n/editions";

// Spec 0013: the work listing, its filter and the case study, on the test
// seed (`npm run seed`, or `npm run offline:content`). Two visible case
// studies: the portal (Tech and Media) and the charity film (Media only);
// one hidden. 404 statuses that depend on the prerendered gate are checked
// on a production build too.

const portal = "/work/test-portal-and-launch-film";
const film = "/work/test-charity-campaign-film";
const hidden = "/work/test-hidden-work";

const titles = {
  ar: { portal: "[تجربة] بوابة وفيلم تعريفي", film: "[تجربة] فيلم حملة خيرية" },
  en: {
    portal: "[Test] Portal and launch film",
    film: "[Test] Charity campaign film",
  },
} as const;

const path = (edition: Edition, after: string) => `/${edition}${after}`;

test.describe("work listing", () => {
  for (const edition of editionKeys) {
    // covers: AC-1
    test(`/${edition}/work lists every visible case study, linked in the same edition`, async ({
      page,
    }) => {
      const response = await page.goto(path(edition, "/work"));
      expect(response?.status()).toBe(200);
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
      const items = main.locator("[data-work-item]");
      await expect(items).toHaveCount(2);
      const t = titles[editions[edition].locale];
      await expect(
        main.getByRole("link", { name: t.portal, exact: true }),
      ).toHaveAttribute("href", path(edition, portal));
      await expect(
        main.getByRole("link", { name: t.film, exact: true }),
      ).toHaveAttribute("href", path(edition, film));
      await expect(main.getByText("[Test] Hidden work")).toHaveCount(0);
    });
  }

  // covers: AC-2
  test("the Media filter keeps both, Tech hides the film, the URL follows", async ({
    page,
  }) => {
    await page.goto("/en/work");
    const filter = page.getByRole("group", { name: "Filter projects" });
    const items = page.locator("[data-work-item]:visible");

    await filter.getByRole("link", { name: "Tech", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/work\?side=built$/);
    await expect(items).toHaveCount(1);
    await expect(filter.getByRole("status")).toHaveText("1 project");
    await expect(
      filter.getByRole("link", { name: "Tech", exact: true }),
    ).toHaveAttribute("aria-current", "true");

    await filter.getByRole("link", { name: "Media", exact: true }).click();
    await expect(page).toHaveURL(/\?side=seen$/);
    await expect(items).toHaveCount(2);

    await filter.getByRole("link", { name: "Show all projects" }).click();
    await expect(page).toHaveURL(/\/en\/work$/);
    await expect(items).toHaveCount(2);
    await expect(filter.getByRole("status")).toHaveText("");
  });

  // covers: AC-2
  test("a shared filtered URL opens filtered; an unknown value is ignored", async ({
    page,
  }) => {
    await page.goto("/ar/work?side=built");
    await expect(page.locator("[data-work-item]:visible")).toHaveCount(1);
    await page.goto("/en/work?side=nope&sector=nope");
    await expect(page.locator("[data-work-item]:visible")).toHaveCount(2);
  });

  // covers: AC-2
  test("the filter is keyboard operable", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop", "keyboard, desktop only");
    await page.goto("/en/work");
    const tech = page.getByRole("link", { name: "Tech", exact: true });
    await tech.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?side=built$/);
    await expect(page.locator("[data-work-item]:visible")).toHaveCount(1);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    // covers: AC-1, AC-2
    test("the whole list is in the HTML and the controls are hidden", async ({
      page,
    }) => {
      await page.goto("/en/work?side=built");
      await expect(page.locator("[data-work-item]")).toHaveCount(2);
      await expect(page.locator("[data-work-filter]")).toBeHidden();
    });
  });

  // covers: AC-5 (the nav link exists while work does)
  test("the header links to the listing", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop", "desktop header");
    await page.goto("/en");
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Work", exact: true }),
    ).toHaveAttribute("href", "/en/work");
  });
});

test.describe("case study", () => {
  // covers: AC-3
  test("shows the story, metrics, services and the next case study", async ({
    page,
  }) => {
    await page.goto(path("en", portal));
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { level: 1, name: titles.en.portal }),
    ).toBeVisible();
    for (const name of [
      "The challenge",
      "What we did",
      "The result",
      "Results in numbers",
      "Services in this project",
    ]) {
      await expect(main.getByRole("heading", { name })).toBeAttached();
    }
    await expect(main.getByText("+40%")).toBeVisible();
    await expect(main.getByText("[Test] Sample Company")).toBeVisible();
    await expect(
      main.getByRole("link", { name: /\[Test\] Web development/ }),
    ).toHaveAttribute("href", "/en/services/test-web-development");
    await expect(
      main.getByRole("link", { name: /Next project/ }),
    ).toHaveAttribute("href", path("en", film));
  });

  // covers: AC-7
  test("the cover is the one eager image", async ({ page }) => {
    await page.goto(path("en", portal));
    const eager = page.locator(
      'main img[loading="eager"], main img[fetchpriority="high"]',
    );
    await expect(eager).toHaveCount(1);
  });

  // covers: AC-4
  test("carries CreativeWork and breadcrumb data with no offer or price", async ({
    page,
  }) => {
    await page.goto(path("ar", portal));
    const raw = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const text = raw.join("");
    expect(text).toContain('"CreativeWork"');
    expect(text).toContain('"BreadcrumbList"');
    expect(text).not.toMatch(/"(offers|price|aggregateRating|review)"/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(
      5,
    );
  });

  // covers: AC-3
  test("a hidden or unknown slug is a 404", async ({ request }) => {
    test.skip(test.info().project.name !== "desktop", "HTTP, desktop only");
    for (const after of [hidden, "/work/no-such-work"]) {
      const response = await request.get(path("en", after), {
        maxRedirects: 0,
      });
      expect(response.status(), after).toBe(404);
    }
  });
});

test.describe("work accessibility", () => {
  for (const [url, theme] of [
    ["/en/work", "dark"],
    ["/ar/work", "light"],
    [`/ar${portal}`, "dark"],
    [`/en${film}`, "light"],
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
