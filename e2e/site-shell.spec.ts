import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  editionFor,
  editionKeys,
  editions,
  otherLocale,
  type Edition,
} from "../src/lib/i18n/editions";

// Spec 0009, milestone 1: the thin header and footer on every page, in all
// four editions. Runs against the dev server; run `npm run seed` first.

const web = "/services/test-web-development";
const video = "/services/test-video-production";
const ksa = "/services/test-cloud-hosting";
const missing = "/no-such-page";

const numbers = { ye: "967700000001", sa: "966500000001" } as const;

const text = {
  ar: {
    mainNav: "التنقل الرئيسي",
    built: "ما يُبنى",
    seen: "ما يُرى",
    web: "[تجربة] تطوير المواقع",
    video: "[تجربة] إنتاج الفيديو",
    ksa: "[تجربة] الاستضافة السحابية",
    other: "English",
  },
  en: {
    mainNav: "Main navigation",
    built: "Built",
    seen: "Seen",
    web: "[Test] Web development",
    video: "[Test] Video production",
    ksa: "[Test] Cloud hosting",
    other: "العربية",
  },
} as const;

const path = (edition: Edition, after = "") => `/${edition}${after}`;

// A switch rewrites its href on pointerenter once hydrated, and the dev
// server hydrates slowly, so hover again until the href arrives.
async function hoverUntilHref(page: Page, link: Locator, href: string) {
  await expect(async () => {
    await page.mouse.move(0, 0);
    await link.hover();
    await expect(link).toHaveAttribute("href", href, { timeout: 500 });
  }).toPass();
}

async function shellHrefs(page: Page): Promise<string[]> {
  return page
    .locator("header.site-header a[href], footer a[href]")
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    );
}

const desktopOnly = (reason: string) =>
  test.skip(test.info().project.name !== "desktop", reason);

for (const edition of editionKeys) {
  const { locale, market } = editions[edition];
  const t = text[locale];
  const otherEdition = editionFor(otherLocale(locale), market);

  test.describe(`/${edition} shell`, () => {
    // covers: AC-1
    for (const after of ["", web, "/design", missing]) {
      test(`${after || "home"} has one header, one footer and no edition bar`, async ({
        page,
      }) => {
        await page.goto(path(edition, after));
        await expect(page.getByRole("banner")).toHaveCount(1);
        await expect(page.getByRole("contentinfo")).toHaveCount(1);
        await expect(page.locator("main#main")).toHaveCount(1);
        // The header sits before the page transition, the footer after it.
        const order = await page.evaluate(() => {
          const header = document.querySelector("header.site-header");
          const main = document.querySelector("main#main");
          const footer = document.querySelector("footer");
          if (!header || !main || !footer) return null;
          return [
            header.compareDocumentPosition(main) &
              Node.DOCUMENT_POSITION_FOLLOWING,
            main.compareDocumentPosition(footer) &
              Node.DOCUMENT_POSITION_FOLLOWING,
          ].every(Boolean);
        });
        expect(order).toBe(true);
      });
    }

    // covers: AC-3, AC-6, AC-16
    test("the doors list Built then Seen with the edition's services", async ({
      page,
    }) => {
      desktopOnly("the doors show in the bar where the full nav fits");
      await page.goto(path(edition));
      const nav = page.getByRole("navigation", { name: t.mainNav });
      const summaries = nav.locator("details[name='site-door'] > summary");
      await expect(summaries).toHaveCount(2);
      await expect(summaries.nth(0)).toContainText(t.built);
      await expect(summaries.nth(1)).toContainText(t.seen);

      await summaries.nth(0).click();
      const built = nav.locator("details[data-door='built']");
      await expect(built).toHaveAttribute("open", "");
      await expect(
        built.getByRole("link", { name: t.web, exact: true }),
      ).toHaveAttribute("href", path(edition, web));
      // The Saudi only service shows on Saudi editions only.
      await expect(
        built.getByRole("link", { name: t.ksa, exact: true }),
      ).toHaveCount(market === "sa" ? 1 : 0);

      // One door open at a time.
      await summaries.nth(1).click();
      await expect(nav.locator("details[data-door='seen']")).toHaveAttribute(
        "open",
        "",
      );
      await expect(built).not.toHaveAttribute("open", "");
      await expect(
        nav
          .locator("details[data-door='seen']")
          .getByRole("link", { name: t.video, exact: true }),
      ).toHaveAttribute("href", path(edition, video));
    });

    // covers: AC-6, AC-13
    test("the footer columns match the doors", async ({ page }) => {
      await page.goto(path(edition));
      const footer = page.getByRole("contentinfo");
      await expect(
        footer.getByRole("link", { name: t.web, exact: true }),
      ).toHaveAttribute("href", path(edition, web));
      await expect(
        footer.getByRole("link", { name: t.video, exact: true }),
      ).toHaveAttribute("href", path(edition, video));
      await expect(
        footer.getByRole("link", { name: t.ksa, exact: true }),
      ).toHaveCount(market === "sa" ? 1 : 0);
    });

    // covers: AC-7 (spec 0016: the contact page exists, so the CTA links to it)
    test("the quote button goes to the contact page", async ({ page }) => {
      await page.goto(path(edition));
      const header = page.getByRole("banner");
      const quote = header.locator(
        `a[href='${path(edition, "/contact")}']:visible`,
      );
      await expect(quote).toHaveCount(1);
      await expect(quote).not.toHaveAttribute("target", "_blank");
    });

    // covers: AC-13
    test("the footer contact links are real and the address is Yemen", async ({
      page,
    }) => {
      await page.goto(path(edition));
      const footer = page.getByRole("contentinfo");
      await expect(footer.locator("a[href^='mailto:']")).toHaveCount(1);
      await expect(footer.locator("a[href^='tel:+']")).toHaveCount(1);
      await expect(
        footer.locator(`a[href='https://wa.me/${numbers[market]}']`),
      ).toHaveCount(1);
      await expect(footer.locator("address")).toContainText(
        locale === "ar" ? "اليمن" : "Yemen",
      );
    });

    // covers: AC-8
    test("the footer language switch stays on the service page", async ({
      page,
    }) => {
      await page.goto(path(edition, web));
      const link = page
        .getByRole("contentinfo")
        .getByRole("link", { name: t.other, exact: true });
      await hoverUntilHref(page, link, path(otherEdition, web));
    });

    // covers: AC-8
    test("on a not found page the language switch goes to the other home", async ({
      page,
    }) => {
      await page.goto(path(edition, missing));
      const link = page
        .getByRole("contentinfo")
        .getByRole("link", { name: t.other, exact: true });
      await hoverUntilHref(page, link, path(otherEdition));
    });

    // covers: AC-1, AC-13, key invariant (every shell link answers 200)
    test("every shell link answers 200 and none is # or empty", async ({
      page,
      request,
    }) => {
      desktopOnly("HTTP checks, desktop only");
      // The server HTML already holds every link: no need for the images.
      await page.goto(path(edition, web), { waitUntil: "domcontentloaded" });
      const hrefs = await shellHrefs(page);
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        expect(href, "no empty or # link").not.toMatch(/^(#.*)?$/);
        if (!href.startsWith("/"))
          expect(href).toMatch(/^(https:\/\/|mailto:|tel:\+)/);
      }
      // The bar, its menu and the footer repeat the same pages, so each URL
      // is asked for once, a few at a time.
      const waiting = [...new Set(hrefs.filter((h) => h.startsWith("/")))];
      expect(waiting.length).toBeGreaterThan(0);
      await Promise.all(
        Array.from({ length: 4 }, async () => {
          for (let href = waiting.shift(); href; href = waiting.shift()) {
            const response = await request.get(href);
            expect(response.status(), href).toBe(200);
          }
        }),
      );
    });

    // covers: AC-10
    test("main starts below the header", async ({ page }) => {
      await page.goto(path(edition));
      const header = await page.locator("header.site-header").boundingBox();
      const padding = await page
        .locator("main#main")
        .evaluate((main) => getComputedStyle(main).paddingBlockStart);
      expect(header).not.toBeNull();
      expect(Math.round(parseFloat(padding))).toBe(
        Math.round(header?.height ?? 0),
      );
    });
  });
}

/**
 * What is wrong with the header bar right now: every visible label that
 * breaks onto a second line, and every label or control past the screen's
 * sides. Text inside closed disclosures and for screen readers is left out.
 */
const barFaults = (page: Page) =>
  page.locator(".site-header-bar").evaluate((bar) => {
    const width = document.documentElement.clientWidth;
    const faults: string[] = [];
    const outside = (box: DOMRect) => box.left < 0 || box.right > width;
    const texts = document.createTreeWalker(bar, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const node = texts.currentNode;
      const words = node.textContent?.trim();
      if (!words || !node.parentElement?.checkVisibility()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const boxes = [...range.getClientRects()].filter((box) => box.width > 1);
      // Screen reader text is clipped to one pixel by its parent.
      if (node.parentElement.closest(".sr-only") || boxes.length === 0)
        continue;
      if (new Set(boxes.map((box) => Math.round(box.top))).size > 1)
        faults.push(`"${words}" wraps`);
      if (boxes.some(outside)) faults.push(`"${words}" is off screen`);
    }
    for (const control of bar.querySelectorAll("a, button, summary")) {
      const box = control.getBoundingClientRect();
      if (control.checkVisibility() && outside(box))
        faults.push(`${control.textContent?.trim()} is off screen`);
    }
    return faults;
  });

for (const edition of editionKeys) {
  // covers: AC-3, AC-7, AC-12, AC-18
  test(`/${edition} header: labels stay on one line and on the screen`, async ({
    page,
  }) => {
    desktopOnly("sets its own widths");
    await page.goto(path(edition));
    await page.evaluate(() => document.fonts.ready);
    const nav = page.locator(".site-header-bar nav").first();
    const menu = page.locator(".site-header-bar [data-site-menu]");
    // 1263 is a 1280 laptop with a classic Windows scroll bar.
    for (const [width, full] of [
      [320, false],
      [1024, false],
      [1263, true],
      [1280, true],
      [1440, true],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      // Either the full nav or the menu, never both and never neither.
      await expect(nav).toBeVisible({ visible: full });
      await expect(menu).toBeVisible({ visible: !full });
      await expect
        .poll(() => barFaults(page), { message: `at ${width}px` })
        .toEqual([]);
    }

    // Text at 200% (WCAG 1.4.4, 1.4.10).
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    for (const width of [320, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await expect
        .poll(() => barFaults(page), { message: `at ${width}px, 200% text` })
        .toEqual([]);
    }
  });
}

// covers: AC-9 (the scrim darkens the page, never the logo and the menu)
test("the header's scrim is painted behind its content", async ({ page }) => {
  await page.goto(path("en"));
  const layers = await page.locator(".site-header-bar").evaluate((bar) => ({
    scrim: getComputedStyle(bar, "::before").zIndex,
    own: getComputedStyle(bar).isolation,
  }));
  expect(layers).toEqual({ scrim: "-1", own: "isolate" });
});

// covers: AC-8 (spec 0009)
test("on a Saudi only service the market switch goes to the Yemen home", async ({
  page,
}) => {
  await page.goto(path("sa", ksa));
  const link = page
    .getByRole("contentinfo")
    .getByRole("navigation", { name: "نسخة الموقع" })
    .getByRole("link", { name: "اليمن", exact: true });
  await hoverUntilHref(page, link, "/ar");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // covers: AC-4, AC-9, AC-12
  test("the doors and links work as plain HTML and the header scrolls away", async ({
    page,
  }) => {
    await page.goto(path("en"));
    const header = page.locator("header.site-header");
    await expect(header).toHaveCSS("position", "absolute");

    const isDesktop = test.info().project.name === "desktop";
    // On the desktop project the doors sit in the bar; on mobile, in the menu.
    const scope = page.getByRole("navigation", {
      name: isDesktop ? text.en.mainNav : "Site menu",
    });
    if (!isDesktop)
      await header.locator("details.group\\/menu > summary").click();
    const built = scope.locator("details[data-door='built']");
    await built.locator("> summary").click();
    await expect(built).toHaveAttribute("open", "");
    const link = built.getByRole("link", { name: text.en.web, exact: true });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(path("en", web));
  });
});
