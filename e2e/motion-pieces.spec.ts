import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Spec 0005: the motion pieces on the design preview (SplitHeadline,
// PinSection, Magnetic, MediaCursor), leaving full cleanly, and axe at every
// level in all four editions.

type Level = "full" | "light" | "still";

const isProd = () => test.info().config.metadata.prod === true;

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

/** Waits until the full layer is running and its pieces have started. */
async function fullLayerRunning(page: Page) {
  await page.waitForLoadState("load");
  await expect
    .poll(() =>
      page.evaluate(
        () => performance.getEntriesByName("fv-motion-load", "mark").length,
      ),
    )
    .toBe(1);
  await expect(page.locator(".pin-spacer")).toHaveCount(1);
}

const splitHeading = (page: Page) => page.locator("#motion h3").first();

const previewOnly = () =>
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

test.describe("pieces at full", () => {
  previewOnly();
  test.skip(({ isMobile }) => isMobile, "pointer pieces need a fine pointer");

  // covers: AC-9, AC-14
  for (const [edition, words] of [
    ["en", 7],
    ["ar", 5],
  ] as const) {
    test(`/${edition} splits the headline by words and keeps its name`, async ({
      page,
    }) => {
      await openAt(page, `/${edition}/design`, "full");
      await fullLayerRunning(page);
      const heading = splitHeading(page);
      const text = (await heading.textContent()) ?? "";
      await expect(heading.locator("span")).toHaveCount(words);
      await expect(heading).toHaveAccessibleName(text);
      // A heading with a link inside stays whole.
      const linked = page.locator("#motion h3").nth(1);
      await expect(linked.locator("a")).toHaveCount(1);
      await expect(linked).not.toHaveAttribute("aria-label");
    });
  }

  // covers: AC-7, AC-14
  for (const [edition, sign] of [
    ["en", -1],
    ["ar", 1],
  ] as const) {
    test(`/${edition} pins and moves the track along the inline axis`, async ({
      page,
    }) => {
      await openAt(page, `/${edition}/design`, "full");
      await fullLayerRunning(page);
      const spacerTop = await page
        .locator(".pin-spacer")
        .evaluate((element) => element.getBoundingClientRect().top + scrollY);
      await page.evaluate((y) => window.scrollTo(0, y), spacerTop + 600);
      await expect
        .poll(() =>
          page
            .locator(".pin-spacer > div > div")
            .evaluate(
              (track) =>
                new DOMMatrixReadOnly(getComputedStyle(track).transform).m41,
            ),
        )
        .toBeGreaterThan(50 * sign > 0 ? 50 : -Infinity);
      const x = await page
        .locator(".pin-spacer > div > div")
        .evaluate(
          (track) =>
            new DOMMatrixReadOnly(getComputedStyle(track).transform).m41,
        );
      expect(Math.sign(x)).toBe(sign);
    });
  }

  // covers: AC-7, AC-9
  test("Magnetic pulls a little and MediaCursor follows, both decorative", async ({
    page,
  }) => {
    await openAt(page, "/en/design", "full");
    await fullLayerRunning(page);
    const button = page
      .locator("#motion")
      .getByRole("link", { name: "Request a quote" });
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    if (!box) throw new Error("No button box.");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width - 2, box.y + box.height - 2, {
      steps: 4,
    });
    await expect
      .poll(() =>
        button.evaluate((element) => {
          const moving = element.closest("span.inline-block") as HTMLElement;
          return new DOMMatrixReadOnly(getComputedStyle(moving).transform).m41;
        }),
      )
      .toBeGreaterThan(1);
    const pull = await button.evaluate((element) => {
      const moving = element.closest("span.inline-block") as HTMLElement;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(moving).transform);
      return Math.max(Math.abs(matrix.m41), Math.abs(matrix.m42));
    });
    expect(pull).toBeLessThanOrEqual(8);

    const pill = page.locator(
      "#motion [aria-hidden='true'].pointer-events-none",
    );
    await expect(pill).toHaveText("View");
    const media = pill.locator("..");
    const area = await media.boundingBox();
    if (!area) throw new Error("No media box.");
    await page.mouse.move(area.x + 40, area.y + 40);
    await page.mouse.move(area.x + 60, area.y + 60, { steps: 3 });
    await expect(pill).toHaveCSS("opacity", "1");
    await expect(media).not.toHaveCSS("cursor", "none");
  });
});

test.describe("leaving full", () => {
  previewOnly();
  test.skip(({ isMobile }) => isMobile, "Lenis runs on fine pointers only");

  // covers: AC-4
  test("Light tears everything down and keeps the visitor's place", async ({
    page,
    request,
  }) => {
    await openAt(page, "/en/design", "full");
    await fullLayerRunning(page);
    await expect(page.locator("html")).toHaveClass(/\blenis\b/);
    const spacerTop = await page
      .locator(".pin-spacer")
      .evaluate((element) => element.getBoundingClientRect().top + scrollY);
    await page.evaluate((y) => window.scrollTo(0, y), spacerTop + 2000);
    await page.waitForTimeout(500);

    const before = await page.evaluate(() => {
      for (const element of document.querySelectorAll("main *")) {
        const { top } = element.getBoundingClientRect();
        if (top >= 0) {
          element.setAttribute("data-anchor", "");
          return top;
        }
      }
      return null;
    });
    if (before === null) throw new Error("Nothing in view.");

    // The keyboard, so picking Light never scrolls to the switch first.
    await page.evaluate(() =>
      document
        .querySelector<HTMLInputElement>("#motion input[value=full]")
        ?.focus({ preventScroll: true }),
    );
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "light");

    await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
    await expect(page.locator(".pin-spacer")).toHaveCount(0);
    expect(
      await page.evaluate(
        () =>
          [...document.querySelectorAll<HTMLElement>("main *")].filter(
            (element) => /translate|matrix/.test(element.style.transform),
          ).length,
      ),
    ).toBe(0);
    const after = await page
      .locator("[data-anchor]")
      .evaluate((element) => element.getBoundingClientRect().top);
    expect(Math.abs(after - before)).toBeLessThanOrEqual(4);

    // The split headline is back to the server HTML.
    const serverHtml = await (await request.get("/en/design")).text();
    const heading = splitHeading(page);
    await expect(heading.locator("span")).toHaveCount(0);
    expect(serverHtml).toContain(
      `>${(await heading.textContent()) ?? "missing"}</h3>`,
    );
    await expect(heading).not.toHaveAttribute("aria-label");

    // And back up to Full with no reload.
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
    await expect(page.locator("html")).toHaveClass(/\blenis\b/);
  });
});

test.describe("no replay above the fold", () => {
  previewOnly();
  // covers: AC-8
  test("the preview's first screen never drops below full opacity", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const lowest: number[] = [];
      Object.assign(window, { lowestOpacity: lowest });
      const sample = () => {
        for (const element of document.querySelectorAll("main *")) {
          const box = element.getBoundingClientRect();
          if (box.top < innerHeight && box.bottom > 0) {
            lowest.push(Number(getComputedStyle(element).opacity));
          }
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await openAt(page, "/en/design", "full");
    await page.waitForLoadState("load");
    await page.waitForTimeout(2000);
    expect(
      await page.evaluate(() =>
        Math.min(
          ...(window as unknown as { lowestOpacity: number[] }).lowestOpacity,
        ),
      ),
    ).toBe(1);
  });
});

test.describe("accessibility at every level", () => {
  for (const edition of ["ar", "en", "sa", "sa-en"]) {
    for (const level of ["full", "light", "still"] as const) {
      for (const path of [`/${edition}`, `/${edition}/design`]) {
        // covers: AC-9
        test(`${path} at ${level} has no WCAG A or AA violations`, async ({
          page,
        }) => {
          test.skip(
            isProd() && path.endsWith("/design"),
            "The preview page is a 404 on Production.",
          );
          await openAt(page, path, level);
          if (level === "full") {
            await page.waitForLoadState("load");
            await expect
              .poll(() =>
                page.evaluate(
                  () =>
                    performance.getEntriesByName("fv-motion-load", "mark")
                      .length,
                ),
              )
              .toBe(1);
          }
          const results = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(results.violations.map((violation) => violation.id)).toEqual(
            [],
          );
        });
      }
    }
  }
});
