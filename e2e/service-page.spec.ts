import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";

import { editionKeys, editions, type Edition } from "../src/lib/i18n/editions";

// Spec 0008, milestone 1: the thin service page in all four editions. Run
// `npm run seed` first. Statuses that depend on the prerendered gate (404 and
// 308) are checked on a production build (`npm run test:e2e:prod`); the
// page itself is checked on both servers.

const isProd = () => test.info().config.metadata.prod === true;
const noRedirect = { maxRedirects: 0 } as const;

const web = "/services/test-web-development";
const video = "/services/test-video-production";
const ksa = "/services/test-cloud-hosting";

// The market link swaps its href to the target home once the page hydrates,
// so a click before then follows the server href. React sets its props key
// on the node when it hydrates.
const hydrated = async (locator: Locator) => {
  await expect
    .poll(() =>
      locator.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactProps")),
      ),
    )
    .toBe(true);
  return locator;
};

const titles = {
  ar: { web: "[تجربة] تطوير المواقع", ksa: "[تجربة] الاستضافة السحابية" },
  en: { web: "[Test] Web development", ksa: "[Test] Cloud hosting" },
} as const;

const path = (edition: Edition, after: string) => `/${edition}${after}`;

test.describe("service page gate", () => {
  test.beforeEach(() => {
    test.skip(
      test.info().project.name !== "desktop",
      "HTTP checks, desktop only",
    );
  });

  for (const edition of editionKeys) {
    // covers: AC-1, AC-2 (spec 0008)
    test(`/${edition}: both seed services answer 200, the Saudi one only on Saudi editions`, async ({
      request,
    }) => {
      for (const after of [web, video]) {
        const response = await request.get(path(edition, after), noRedirect);
        expect(response.status(), after).toBe(200);
      }
      const saudi = editions[edition].market === "sa";
      const response = await request.get(path(edition, ksa), noRedirect);
      if (saudi) expect(response.status()).toBe(200);
      else {
        test.skip(!isProd(), "404 status on a production build only");
        expect(response.status()).toBe(404);
      }
    });

    // covers: AC-2 (spec 0008)
    test(`/${edition}/services/test-old-web answers 308 to the renamed service`, async ({
      request,
    }) => {
      test.skip(!isProd(), "production build only");
      const response = await request.get(
        path(edition, "/services/test-old-web"),
        noRedirect,
      );
      expect(response.status()).toBe(308);
      // Next 16.4 sends Location twice on the first, uncached response; both
      // copies must point at the renamed service.
      const locations = response
        .headersArray()
        .filter(({ name }) => name.toLowerCase() === "location")
        .map(({ value }) => new URL(value, "http://x").pathname);
      expect(locations.length).toBeGreaterThan(0);
      expect(new Set(locations)).toEqual(new Set([path(edition, web)]));
    });
  }

  // covers: AC-2, AC-3 (spec 0008)
  test("an unknown slug and the _none sentinel are real 404s with the not found body", async ({
    request,
  }) => {
    test.skip(!isProd(), "production build only");
    for (const after of ["/services/no-such-service", "/services/_none"]) {
      const response = await request.get(path("en", after), noRedirect);
      expect(response.status(), after).toBe(404);
      expect(await response.text()).toContain("Page not found");
    }
  });

  // covers: AC-15 (spec 0008)
  test("the sitemap lists each service once per edition where it exists", async ({
    request,
  }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      ([, loc = ""]) => new URL(loc).pathname,
    );
    for (const edition of editionKeys) {
      expect(locs).toContain(path(edition, web));
      expect(locs).toContain(path(edition, video));
    }
    expect(locs.filter((loc) => loc.endsWith(ksa)).sort()).toEqual(
      [path("sa", ksa), path("sa-en", ksa)].sort(),
    );
  });

  // covers: AC-15 (spec 0008)
  test("llms.txt lists the services, the Saudi only one under Saudi Arabia", async ({
    request,
  }) => {
    const text = await (await request.get("/llms.txt")).text();
    const saudi = text.slice(text.indexOf("## Saudi Arabia"));
    const before = text.slice(0, text.indexOf("## Saudi Arabia"));
    expect(before).toContain("### Services");
    // llms.ts escapes the brackets of the [Test] prefix in link labels.
    expect(before).toContain("Web development](");
    expect(before).toContain(`/en${web})`);
    expect(before).not.toContain(ksa);
    expect(saudi).toContain(`/sa-en${ksa})`);
    expect(saudi).toContain(`/sa${ksa})`);
  });
});

test.describe("service page", () => {
  // covers: AC-1, AC-5, AC-6, AC-11 (spec 0008); AC-D11, AC-D13 (spec 0019.1)
  test("/ar shows the Built sheet: hero, overview, specs, deliverables, steps, work, FAQ and the quote block, in that order", async ({
    page,
  }) => {
    await page.goto(path("ar", web));
    const main = page.locator("main#main");
    await expect(main).toHaveAttribute("data-world", "built");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(
      titles.ar.web,
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    const order = await main
      .locator(":scope > section")
      .evaluateAll((sections) =>
        sections.map(
          (section) =>
            section.getAttribute("aria-labelledby") ?? section.id ?? "",
        ),
      );
    expect(order).toEqual([
      "service-title",
      "service-overview",
      "service-specs",
      "service-deliverables",
      "service-steps",
      "service-work",
      "service-faq",
      "service-quote",
    ]);
    const sections = main.locator(":scope > section");
    await expect(sections.nth(0)).toContainText("[تجربة] مواقع سريعة");
    await expect(sections.nth(0)).toHaveAttribute("data-door", "built");
    await expect(sections.nth(1)).toContainText("[تجربة] نص الخدمة.");
    await expect(main.locator("#service-quote")).toHaveText("اطلب عرض سعر");
    // Built never shows the Seen only fields (AC-D13).
    await expect(main.locator("#service-stills")).toHaveCount(0);
  });

  // covers: AC-5 (spec 0008)
  test("the hero cover is the one eager, high priority image", async ({
    page,
  }) => {
    await page.goto(path("en", web));
    const hero = page.locator("main#main > section").first();
    await expect(hero.locator("img")).toHaveAttribute("fetchpriority", "high");
    await expect(page.locator('img[fetchpriority="high"]')).toHaveCount(1);
  });

  for (const [edition, digits] of [
    ["ar", "967700000001"],
    ["sa-en", "966500000001"],
  ] as const) {
    // covers: AC-11 (spec 0008)
    test(`/${edition}: the quote block uses the edition's WhatsApp number and names the service`, async ({
      page,
    }) => {
      await page.goto(path(edition, web));
      const locale = editions[edition].locale;
      const quote = page.locator(
        'main#main section[aria-labelledby="service-quote"]',
      );
      const links = quote.getByRole("link");
      await expect(links).toHaveCount(2);
      const whatsapp = await links.nth(0).getAttribute("href");
      const email = await links.nth(1).getAttribute("href");
      expect(whatsapp).toMatch(
        new RegExp(`^https://wa\\.me/${digits}\\?text=`),
      );
      expect(decodeURIComponent(whatsapp?.split("?text=")[1] ?? "")).toContain(
        titles[locale].web,
      );
      expect(email).toMatch(/^mailto:test@example\.com\?subject=/);
      await expect(links.nth(0)).toHaveAttribute("target", "_blank");
      expect(await page.locator('a[href="#"], a[href=""]').count()).toBe(0);
    });
  }

  // covers: AC-1 (spec 0008)
  test("with JavaScript off, the title, summary, body and quote text are in the HTML", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(path("en", web));
    const main = page.locator("main#main");
    await expect(main).toContainText(titles.en.web);
    await expect(main).toContainText("[Test] Fast bilingual websites.");
    await expect(main).toContainText("[Test] Service body.");
    await expect(main).toContainText("Request a quote");
    await context.close();
  });

  // covers: AC-13 (spec 0008)
  test("the language switch stays on the service; on a Saudi only service the market switch goes home", async ({
    page,
  }) => {
    await page.goto(path("en", web));
    const footer = page.getByRole("contentinfo");
    await footer.getByRole("link", { name: "العربية" }).click();
    await expect(page).toHaveURL(new RegExp(`/ar${web}$`));

    // The switch checks the page's hreflang links when it is used.
    await page.goto(path("sa", ksa));
    const marketSwitch = page
      .getByRole("contentinfo")
      .getByRole("navigation", { name: "نسخة الموقع" });
    const yemen = await hydrated(
      marketSwitch.getByRole("link", { name: "اليمن" }),
    );
    await yemen.click();
    await expect(page).toHaveURL(/\/ar$/);
  });

  // covers: AC-14 (spec 0008)
  test("the structured data is a Service, its page and a breadcrumb, never an offer", async ({
    page,
  }) => {
    await page.goto(path("sa-en", ksa));
    const raw = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const nodes = raw.flatMap(
      (text) =>
        (JSON.parse(text) as { "@graph": { "@type": string }[] })["@graph"],
    );
    expect(nodes.map((node) => node["@type"])).toEqual([
      "Service",
      "WebPage",
      "BreadcrumbList",
    ]);
    expect(raw.join("")).not.toMatch(/"(offers|price|aggregateRating|review)"/);
    const service = nodes[0] as {
      name?: string;
      areaServed?: { name: string }[];
    };
    expect(service.name).toBe(titles.en.ksa);
    expect(service.areaServed?.map((area) => area.name)).toEqual([
      "Saudi Arabia",
    ]);
  });

  for (const edition of editionKeys) {
    // covers: AC-19, in part (spec 0008)
    test(`/${edition}: axe finds no violations`, async ({ page }) => {
      await page.goto(path(edition, web));
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
