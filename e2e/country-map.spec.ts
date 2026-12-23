import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Spec 0020.3: the country map on the test seed (`npm run seed`, or
// `npm run offline:content`), on home, contact and the Gulf clients page.

type Level = "full" | "light" | "still";

async function openAt(page: Page, path: string, level: Level) {
  if (level === "still") await page.emulateMedia({ reducedMotion: "reduce" });
  else
    await page.context().addCookies([
      {
        name: "fv_motion",
        value: level,
        url: test.info().project.use.baseURL ?? "",
      },
    ]);
  await page.addInitScript(() => {
    for (const name of ["deviceMemory", "hardwareConcurrency"]) {
      Object.defineProperty(Navigator.prototype, name, {
        configurable: true,
        get: () => 8,
      });
    }
  });
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-motion", level);
}

const section = (page: Page) =>
  page.locator('section[aria-labelledby="country-map"]');
const drawing = (page: Page) => section(page).locator("[data-art]");
const city = (page: Page, name: string) =>
  section(page).getByRole("button", { name, exact: true });

/** The time shows only after hydration, so it says the picker is ready. */
const ready = (page: Page) =>
  expect(section(page).locator("[data-city-time]")).toHaveText(/^\d\d:\d\d$/);

test.describe("which country shows", () => {
  // covers: AC-M6
  for (const [path, label, main] of [
    ["/en", "Map of Yemen and its main cities", "Sana'a"],
    ["/sa-en", "Map of Saudi Arabia and its main cities", "Riyadh"],
    ["/ar/contact", "خريطة اليمن وأهم المدن", "صنعاء"],
    ["/sa/contact", "خريطة السعودية وأهم المدن", "الرياض"],
    ["/en/gulf-clients", "Map of Saudi Arabia and its main cities", "Riyadh"],
  ] as const) {
    test(`${path}: ${label}`, async ({ page }) => {
      await page.goto(path);
      await expect(
        section(page).getByRole("img", { name: label }),
      ).toBeAttached();
      await expect(section(page).getByRole("button")).toHaveCount(8);
      await expect(city(page, main)).toHaveAttribute("aria-pressed", "true");
    });
  }

  // covers: AC-M6
  test("the Saudi editions use their own heading", async ({ page }) => {
    await page.goto("/sa-en");
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText(
      "[Test] On your city's time, across Saudi Arabia",
    );
    await page.goto("/en");
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText(
      "[Test] We work on your city's time",
    );
  });
});

test.describe("picking a city", () => {
  // covers: AC-M4
  test("the keyboard moves the ring, the readout and the announcement", async ({
    page,
  }) => {
    await openAt(page, "/en/contact", "still");
    await ready(page);
    const ring = drawing(page).locator(".map-highlight");
    const before = await ring.getAttribute("style");
    await city(page, "Aden").focus();
    await page.keyboard.press("Enter");
    await expect(city(page, "Aden")).toHaveAttribute("aria-pressed", "true");
    await expect(city(page, "Sana'a")).toHaveAttribute("aria-pressed", "false");
    await expect(
      section(page).locator('[data-city-readout="aden"]'),
    ).toHaveText(/Aden/);
    await expect(drawing(page).locator("[data-on]")).toHaveAttribute(
      "data-city",
      "aden",
    );
    await expect(section(page).locator('[aria-live="polite"]')).toHaveText(
      /^Aden\. Local time \d\d:\d\d$/,
    );
    expect(await ring.getAttribute("style")).not.toBe(before);
  });

  // covers: AC-M4
  test("the time is the city's own, in Latin digits", async ({ page }) => {
    await openAt(page, "/sa/contact", "still");
    await ready(page);
    const [shown, near] = await section(page)
      .locator("[data-city-time]")
      .evaluate((el) => {
        const at = (ms: number) =>
          new Intl.DateTimeFormat("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Riyadh",
          }).format(ms);
        const now = Date.now();
        return [el.textContent, [at(now), at(now - 60_000)]] as const;
      });
    expect(near).toContain(shown);
  });

  // covers: AC-M4
  test("a click on a pin presses its city, at full with a mouse only", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "needs a fine pointer");
    const clickPin = async () => {
      const pin = drawing(page).locator('[data-city="mukalla"] .art-facet');
      await pin.scrollIntoViewIfNeeded();
      const box = await pin.boundingBox();
      if (!box) throw new Error("no pin");
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    };
    await openAt(page, "/en/contact", "full");
    await ready(page);
    await clickPin();
    await expect(city(page, "Mukalla")).toHaveAttribute("aria-pressed", "true");

    await openAt(page, "/en/contact", "light");
    await ready(page);
    await clickPin();
    await expect(city(page, "Sana'a")).toHaveAttribute("aria-pressed", "true");
  });

  // covers: AC-M4
  test("the server HTML holds the list and the main city, but no time", async ({
    request,
  }) => {
    const html = await (await request.get("/en/contact")).text();
    const part = html.slice(html.indexOf('aria-labelledby="country-map"'));
    const visible = part.slice(0, part.indexOf("</section>"));
    expect(visible.match(/aria-pressed=/g)).toHaveLength(8);
    expect(visible).toContain('data-city-readout="sanaa"');
    expect(visible).not.toContain("data-city-time");
  });
});

test.describe("the drawing", () => {
  // covers: AC-M3, AC-8 (spec 0020)
  test("keeps east and west in Arabic", async ({ page }) => {
    await openAt(page, "/sa", "still");
    const left = (id: string) =>
      drawing(page)
        .locator(`[data-city="${id}"] .art-facet`)
        .evaluate((el) => el.getBoundingClientRect().left);
    expect(await left("jeddah")).toBeLessThan(await left("riyadh"));
    expect(await left("riyadh")).toBeLessThan(await left("dammam"));
  });

  // covers: AC-M3, AC-3 (spec 0020)
  // The narrowest phones have the least room for the names.
  for (const width of [320, 390, 1280]) {
    test(`${width}px: every name on the map is 11px or more, and inside it`, async ({
      page,
      isMobile,
    }) => {
      test.skip(width < 640 !== isMobile, "the other project's width");
      await page.setViewportSize({ width, height: 800 });
      for (const path of ["/en", "/ar", "/sa", "/sa-en"]) {
        await openAt(page, path, "still");
        await ready(page);
        await drawing(page).scrollIntoViewIfNeeded();
        for (const button of await section(page).getByRole("button").all()) {
          await button.click();
          const names = await drawing(page).evaluate((svg) => {
            const box = svg.getBoundingClientRect();
            const scale =
              box.width / (svg as SVGSVGElement).viewBox.baseVal.width;
            return [...svg.querySelectorAll("text")]
              .filter((el) => getComputedStyle(el).display !== "none")
              .map((el) => {
                const at = el.getBoundingClientRect();
                return {
                  name: el.textContent,
                  size: parseFloat(getComputedStyle(el).fontSize) * scale,
                  inside: at.left >= box.left && at.right <= box.right,
                };
              });
          });
          expect(names.length).toBeGreaterThan(0);
          for (const { name, size, inside } of names) {
            expect(size, `${path} ${name}`).toBeGreaterThanOrEqual(11);
            expect(inside, `${path} ${name} inside the map`).toBe(true);
          }
        }
      }
    });
  }

  // covers: AC-M4, AC-7 (spec 0020), WCAG 1.4.4 and 1.4.10
  for (const path of ["/en", "/ar/contact", "/sa", "/sa-en/contact"]) {
    test(`${path}: at 100% and 200% text nothing in the section leaves the screen`, async ({
      page,
      isMobile,
    }) => {
      await openAt(page, path, "still");
      await ready(page);
      for (const text of [100, 200]) {
        await page.addStyleTag({ content: `html { font-size: ${text}% }` });
        for (const width of isMobile ? [320, 768] : [1024, 1280, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          const at = `${width}px, ${text}% text`;
          const faults = () =>
            section(page).evaluate((root) => {
              const { clientWidth } = document.documentElement;
              const list: string[] = [];
              for (const el of root.querySelectorAll(
                "h2, p:not(.sr-only), button, bdi, svg[data-art]",
              )) {
                const box = el.getBoundingClientRect();
                if (box.left < 0 || box.right > clientWidth)
                  list.push(`${el.tagName} ${el.textContent} is off screen`);
              }
              // A city's name may wrap between words, never inside one.
              for (const el of root.querySelectorAll("button > span")) {
                const words = el.textContent?.trim().split(/\s+/).length ?? 0;
                const range = document.createRange();
                range.selectNodeContents(el);
                const lines = new Set(
                  [...range.getClientRects()].map((box) => Math.round(box.top)),
                );
                if (lines.size > words) list.push(`${el.textContent} is cut`);
              }
              return list;
            });
          await expect.poll(faults, { message: at }).toEqual([]);

          // The picker still answers: by touch on phones, by keyboard else.
          const last = section(page).getByRole("button").last();
          const first = section(page).getByRole("button").first();
          for (const button of [last, first]) {
            if (isMobile) await button.tap();
            else await button.press("Enter");
            await expect(button, at).toHaveAttribute("aria-pressed", "true");
          }
          await expect(section(page).locator("[data-city-time]")).toBeVisible();
        }
      }
    });
  }

  // covers: AC-M5, AC-4 (spec 0020)
  for (const [level, limit] of [
    ["full", 1600],
    ["light", 1200],
  ] as const) {
    test(`${level}: the dots land within ${limit}ms`, async ({ page }) => {
      await openAt(page, "/en/contact", level);
      await ready(page);
      await drawing(page).scrollIntoViewIfNeeded();
      await expect(drawing(page)).toHaveAttribute("data-art-state", "in");
      const { ends, loops } = await drawing(page).evaluate((svg) => {
        const running = svg.getAnimations({ subtree: true }).map((a) => ({
          name: (a as CSSAnimation).animationName,
          wave:
            (a.effect as KeyframeEffect).target?.classList.contains(
              "map-wave",
            ) ?? false,
          timing: a.effect!.getComputedTiming(),
        }));
        return {
          ends: running
            .filter((a) => a.wave)
            .map((a) => Number(a.timing.delay) + Number(a.timing.duration)),
          loops: running
            .filter((a) => a.timing.iterations === Infinity)
            .map((a) => a.name),
        };
      });
      expect(ends).toHaveLength(8);
      expect(Math.max(...ends)).toBeLessThanOrEqual(limit);
      expect(loops).toEqual(level === "full" ? ["map-pulse"] : []);
    });
  }

  // covers: AC-M5, AC-4 (spec 0020)
  test("reduced motion: the finished map, nothing moving", async ({ page }) => {
    await openAt(page, "/en/contact", "still");
    await ready(page);
    await drawing(page).scrollIntoViewIfNeeded();
    const state = await drawing(page).evaluate((svg) => ({
      running: svg.getAnimations({ subtree: true }).length,
      waves: [...svg.querySelectorAll(".map-wave")].map(
        (el) => getComputedStyle(el).opacity,
      ),
    }));
    expect(state.running).toBe(0);
    expect(new Set(state.waves)).toEqual(new Set(["1"]));
  });
});

test.describe("accessibility", () => {
  // covers: AC-5, AC-7 (spec 0020), AC-M4
  for (const [path, theme] of [
    ["/en/contact", "dark"],
    ["/sa/contact", "light"],
  ] as const) {
    test(`${path} (${theme}): axe is clean and targets are 44px`, async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: "fv_theme", value: theme, url: baseURL ?? "" },
      ]);
      await openAt(page, path, "still");
      await ready(page);
      const results = await new AxeBuilder({ page })
        .include('section[aria-labelledby="country-map"]')
        .analyze();
      expect(results.violations).toEqual([]);
      const heights = await section(page)
        .getByRole("button")
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
      for (const box of heights) {
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
    });
  }

  // covers: AC-9 (spec 0020), AC-M8
  test("the art preview page shows every country, each map with its own ids", async ({
    page,
  }) => {
    test.skip(
      test.info().config.metadata.prod === true,
      "The preview page is a 404 on Production.",
    );
    await page.goto("/en/design/art");
    for (const code of ["SA", "YE"]) {
      await expect(
        page.locator(`#maps [data-map-preview="${code}"]`),
      ).toHaveCount(2);
    }
    const ids = await page
      .locator("#maps [id], #maps-light [id]")
      .evaluateAll((els) => els.map((el) => el.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
