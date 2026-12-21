import { expect, type Locator, type Page, test } from "@playwright/test";

// Spec 0004: keyboard, direction, visitor settings and font budget checks.
// The preview page checks skip on Production builds (the page is a 404).

const isProd = () => test.info().config.metadata.prod === true;

// React Aria wires its key and press handlers on hydration, so a key pressed
// before then is lost. React sets its props key on the node when it hydrates.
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

test.describe("keyboard and focus", () => {
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

  // covers: AC-9
  test("every control is reachable with Tab and shows a focus ring", async ({
    page,
  }) => {
    await page.goto("/en/design");
    const seen = new Set<string>();
    for (let step = 0; step < 200; step += 1) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (!element || element === document.body) return null;
        // The Next.js dev tools button is not part of the page.
        if (element.tagName === "NEXTJS-PORTAL") return null;
        // A card's title link draws its ring on the card itself.
        const ringBox = element.closest("article") ?? element;
        const style = getComputedStyle(ringBox);
        const box = element.getBoundingClientRect();
        const where = `${Math.round(box.top + window.scrollY)},${Math.round(box.left)}`;
        return {
          key: `${element.tagName}:${element.textContent?.slice(0, 40)}:${where}`,
          outline: style.outlineStyle,
          width: style.outlineWidth,
        };
      });
      if (!focus) continue;
      if (seen.has(focus.key)) break;
      seen.add(focus.key);
      expect(focus.outline, focus.key).not.toBe("none");
      expect(focus.width, focus.key).toBe("2px");
    }
    expect(seen.size).toBeGreaterThan(30);
  });

  // covers: AC-9
  test("the skip link is first and moves focus to main", async ({ page }) => {
    await page.goto("/ar/design");
    await page.keyboard.press("Tab");
    await expect(page.locator("a[href='#main']")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  // covers: AC-9
  test("a dialog traps focus, closes on Escape and returns focus", async ({
    page,
  }) => {
    await page.goto("/en/design");
    const trigger = await hydrated(
      page.locator("#overlays").getByRole("button", { name: "Open a dialog" }),
    );
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Demo dialog" });
    await expect(dialog).toBeVisible();
    for (let step = 0; step < 4; step += 1) {
      await page.keyboard.press("Tab");
      expect(
        await page.evaluate(
          () => !!document.activeElement?.closest('[role="dialog"]'),
        ),
      ).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  // covers: AC-9
  test("a menu opens with the down arrow and moves with arrows", async ({
    page,
  }) => {
    await page.goto("/en/design");
    await (
      await hydrated(
        page.locator("#overlays").getByRole("button", { name: "Menu" }),
      )
    ).focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Home" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(
      page.getByRole("menuitem", { name: "Our work" }),
    ).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("menuitem", { name: "Home" })).toBeFocused();
  });

  // covers: AC-9, AC-11
  test("a disclosure toggles from its summary with Space", async ({ page }) => {
    await page.goto("/en/design");
    const item = page.locator("#faq details").nth(2);
    await item.locator("summary").focus();
    await page.keyboard.press("Space");
    await expect(item).toHaveAttribute("open", "");
  });
});

test.describe("right to left mirroring", () => {
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

  // covers: AC-8
  for (const { edition, rtl } of [
    { edition: "ar", rtl: true },
    { edition: "en", rtl: false },
  ]) {
    test(`/${edition}/design mirrors overlays, facets and arrows`, async ({
      page,
    }) => {
      await page.goto(`/${edition}/design`);
      const viewport = page.viewportSize();
      if (!viewport) throw new Error("No viewport.");

      const facetShape = await page
        .locator("#buttons-dark-built .facet")
        .first()
        .evaluate((element) =>
          getComputedStyle(element).getPropertyValue("--facet-shape").trim(),
        );
      // Dev serves unminified CSS, so the value keeps its line breaks.
      const facetPolygon = facetShape.replace(/\s+/g, " ");
      // Resolved: the RTL polygon starts at the cut, the LTR one at 0 0.
      expect(facetPolygon).toMatch(
        rtl ? /^polygon\(\.5rem 0, 100% 0/ : /^polygon\(0 0, calc\(/,
      );

      const arrowScale = await page
        .locator("#buttons-dark-built a svg")
        .first()
        .evaluate((element) => getComputedStyle(element).scale);
      expect(arrowScale.startsWith("-1")).toBe(rtl);

      const select = await hydrated(
        page.locator("#forms").getByRole("button").first(),
      );
      await select.click();
      const listbox = page.getByRole("listbox");
      await expect(listbox).toBeVisible();
      const trigger = await select.boundingBox();
      const popover = await listbox.boundingBox();
      if (!trigger || !popover) throw new Error("No boxes.");
      if (rtl) {
        expect(
          Math.abs(trigger.x + trigger.width - (popover.x + popover.width)),
        ).toBeLessThanOrEqual(2);
      } else {
        expect(Math.abs(trigger.x - popover.x)).toBeLessThanOrEqual(2);
      }
      await page.keyboard.press("Escape");

      await page.locator("#overlays").getByRole("button").nth(1).click();
      const sheet = page.locator(".ui-sheet");
      await expect(sheet).toBeVisible();
      await page.waitForTimeout(300);
      const box = await sheet.boundingBox();
      if (!box) throw new Error("No sheet box.");
      if (rtl) expect(Math.round(box.x)).toBe(0);
      else expect(Math.round(box.x + box.width)).toBe(viewport.width);
    });
  }
});

test.describe("visitor settings", () => {
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

  // covers: AC-12
  test("forced colors keep focus rings and square facet borders", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/en/design");
    const facet = page.locator("#buttons-dark-built a.facet").first();
    await expect(facet).toHaveCSS("border-top-style", "solid");
    await expect(facet).toHaveCSS("border-top-width", "1px");
    await expect(facet.locator(".facet-layer")).toBeHidden();
    await facet.focus();
    expect(
      await facet.evaluate((element) => getComputedStyle(element).outlineStyle),
    ).toBe("solid");
  });

  // covers: AC-12
  test("reduced motion removes transitions", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en/design");
    const button = page.locator("#buttons-dark-built .facet").first();
    await expect(button).toHaveCSS("transition-duration", "0s");
    await (
      await hydrated(
        page
          .locator("#overlays")
          .getByRole("button", { name: "Open a dialog" }),
      )
    ).click();
    await expect(page.locator(".ui-modal")).toHaveCSS(
      "animation-duration",
      "0s",
    );
  });

  // covers: AC-12, AC-13, AC-15
  for (const path of ["/ar", "/en", "/ar/design", "/en/design"]) {
    test(`${path} never scrolls sideways at 320px with 200% text`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      await page.addStyleTag({
        content: "html { font-size: 200% !important; }",
      });
      await page.waitForTimeout(200);
      const widths = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(widths.scroll).toBeLessThanOrEqual(widths.client);
    });
  }
});

// Every font that draws Arabic text set in the body stack, as the browser
// reports it. The computed font-family cannot tell: a local fallback earlier
// in the stack can draw the letters while the web font never loads.
const arabicBodyFonts = async (page: Page) => {
  await page.evaluate(() => {
    for (const element of document.body.querySelectorAll("*")) {
      const ownText = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join("");
      const { fontFamily } = getComputedStyle(element);
      if (/[\u0621-\u064a]/.test(ownText) && !/^"?Alexandria/.test(fontFamily))
        element.setAttribute("data-arabic-body", "");
    }
  });
  const client = await page.context().newCDPSession(page);
  await client.send("DOM.enable");
  await client.send("CSS.enable");
  const { root } = await client.send("DOM.getDocument");
  const { nodeIds } = await client.send("DOM.querySelectorAll", {
    nodeId: root.nodeId,
    selector: "[data-arabic-body]",
  });
  const names = new Set<string>();
  for (const nodeId of nodeIds) {
    const { fonts } = await client.send("CSS.getPlatformFontsForNode", {
      nodeId,
    });
    for (const font of fonts)
      names.add(`${font.familyName} (${font.isCustomFont ? "web" : "local"})`);
  }
  return [...names].sort();
};

const usedPlexArabicFaces = (page: Page) =>
  page.evaluate(
    () =>
      [...document.fonts].filter(
        (face) =>
          face.family.includes("IBM Plex Sans Arabic") &&
          face.status !== "unloaded",
      ).length,
  );

test.describe("fonts", () => {
  // covers: AC-5, AC-16
  for (const path of ["/ar", "/sa", "/ar/contact"]) {
    test(`${path} draws Arabic body text in IBM Plex Sans Arabic`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      // Hold the fonts back, so the fallback paints first and the shift below
      // is the real swap.
      await page.route(/\.woff2$/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        await route.continue();
      });
      await page.addInitScript(() => {
        const store = window as unknown as { __shift: number };
        store.__shift = 0;
        new PerformanceObserver((list) => {
          const entries = list.getEntries() as unknown as { value: number }[];
          for (const entry of entries) store.__shift += entry.value;
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(path, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      // Latin, digits and spaces, then the Arabic letters at 400 and 600 (the
      // browser names each static weight by its file).
      expect(await arabicBodyFonts(page)).toEqual([
        "IBM Plex Sans (web)",
        "IBM Plex Sans Arabic (web)",
        "IBM Plex Sans Arabic SemiBold (web)",
      ]);
      expect(await usedPlexArabicFaces(page)).toBeGreaterThan(0);
      const shift = await page.evaluate(
        () => (window as unknown as { __shift: number }).__shift,
      );
      expect(shift).toBeLessThanOrEqual(0.1);
    });
  }

  // covers: AC-16
  for (const path of ["/en", "/sa-en", "/en/contact"]) {
    test(`${path} fetches no IBM Plex Sans Arabic file`, async ({ page }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      expect(await usedPlexArabicFaces(page)).toBe(0);
    });
  }

  // covers: AC-5, AC-16
  for (const edition of ["ar", "en", "sa", "sa-en"]) {
    test(`/${edition} loads at most 5 self hosted fonts without layout shift`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        viewport: { width: 360, height: 780 },
      });
      const page = await context.newPage();
      const fonts: string[] = [];
      const google: string[] = [];
      page.on("request", (request) => {
        const url = request.url();
        if (/fonts\.(googleapis|gstatic)\.com/.test(url)) google.push(url);
        // The dev overlay's own font (`/__nextjs_font/`) is not the site's.
        if (
          request.resourceType() === "font" &&
          !url.includes("/__nextjs_font/")
        )
          fonts.push(url);
      });
      await page.addInitScript(() => {
        const store = window as unknown as { __shift: number };
        store.__shift = 0;
        new PerformanceObserver((list) => {
          const entries = list.getEntries() as unknown as {
            hadRecentInput: boolean;
            value: number;
          }[];
          for (const entry of entries) {
            if (!entry.hadRecentInput) store.__shift += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(`/${edition}`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      expect(google).toEqual([]);
      expect(fonts.length).toBeLessThanOrEqual(5);
      expect(fonts.every((url) => url.endsWith(".woff2"))).toBe(true);
      const shift = await page.evaluate(
        () => (window as unknown as { __shift: number }).__shift,
      );
      expect(shift).toBeLessThanOrEqual(0.1);
      await context.close();
    });
  }
});

test.describe("without JavaScript", () => {
  // covers: AC-15
  test("the home placeholder shows its heading and proof line", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/en");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // The footer repeats the proof line (spec 0009, AC-13).
    await expect(
      page.getByRole("main").getByText("12+ projects", { exact: false }),
    ).toBeVisible();
    await context.close();
  });
});
