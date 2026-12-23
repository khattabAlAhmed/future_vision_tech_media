import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Spec 0020: the art system on its preview page. The in view trigger and
// the three motion levels (AC-4), the finished frame with reduced motion,
// direction (AC-8) and axe on dark and light (AC-7).

type Level = "full" | "light" | "still";

const isProd = () => test.info().config.metadata.prod === true;

test.skip(() => isProd(), "The preview page is a 404 on Production.");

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

const scene = (page: Page) => page.locator('#art [data-art="web"]').first();

/** Timing of every animation inside a piece: delay plus duration, in ms. */
const artAnimationEnds = (page: Page) =>
  scene(page).evaluate((svg) =>
    svg.getAnimations({ subtree: true }).map((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return Number(timing?.delay ?? 0) + Number(timing?.duration ?? 0);
    }),
  );

test.describe("the in view trigger", () => {
  // covers: AC-4 (spec 0020), AC-K3 (spec 0020.1)
  test("full: rests hidden, draws in when seen, pauses when it leaves", async ({
    page,
  }) => {
    await openAt(page, "/en/design/art", "full");
    await page.waitForLoadState("load");
    await expect(scene(page)).toHaveAttribute("data-art-state", "rest");
    const hidden = await scene(page)
      .locator(".art-fill")
      .first()
      .evaluate((el) => getComputedStyle(el).opacity);
    expect(hidden).toBe("0");

    await scene(page).scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "in");
    expect((await artAnimationEnds(page)).length).toBeGreaterThan(0);

    await page.locator("#maps-light").scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "out");
  });

  // covers: AC-4 (spec 0020)
  test("light: draws in once, within 1200ms, then stays", async ({ page }) => {
    await openAt(page, "/en/design/art", "light");
    await page.waitForLoadState("load");
    await scene(page).scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "in");
    const ends = await artAnimationEnds(page);
    expect(ends.length).toBeGreaterThan(0);
    expect(Math.max(...ends)).toBeLessThanOrEqual(1200);

    await page.locator("#maps-light").scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "in");
  });

  // covers: AC-4 (spec 0020)
  test("reduced motion: finished at once, no animation", async ({ page }) => {
    await openAt(page, "/en/design/art", "still");
    await page.waitForLoadState("load");
    await scene(page).scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "in");
    expect(await artAnimationEnds(page)).toEqual([]);
    const opacities = await scene(page)
      .locator(".art-fill, .art-label")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(new Set(opacities)).toEqual(new Set(["1"]));
  });
});

test.describe("direction", () => {
  test.skip(({ isMobile }) => isMobile, "labels hide on narrow boards");

  // covers: AC-8 (spec 0020)
  for (const dir of ["ltr", "rtl"] as const) {
    test(`Arabic page, ${dir} copy: unmirrored, labels west of the plates`, async ({
      page,
    }) => {
      await openAt(page, "/ar/design/art", "still");
      const piece = page
        .locator(`#art [dir="${dir}"] [data-art="web"]`)
        .first();
      await piece.scrollIntoViewIfNeeded();
      const result = await piece.evaluate((svg) => {
        const label = svg.querySelector<SVGTextElement>(
          '.art-label[data-side="west"]',
        );
        const leader = svg.querySelector<SVGPolylineElement>(
          ".art-annotation polyline",
        );
        const box = label?.getBBox();
        return {
          transform: getComputedStyle(svg).transform,
          labelEnd: box ? box.x + box.width : null,
          leaderStart: leader ? leader.getBBox().x : null,
        };
      });
      expect(result.transform).toBe("none");
      expect(result.labelEnd).not.toBeNull();
      expect(result.labelEnd ?? 0).toBeLessThanOrEqual(
        (result.leaderStart ?? 0) + 1,
      );
    });
  }
});

test.describe("accessibility", () => {
  // covers: AC-5, AC-7 (spec 0020)
  for (const edition of ["en", "ar"] as const) {
    test(`art is hidden from assistive tech and passes axe (${edition})`, async ({
      page,
    }) => {
      await openAt(page, `/${edition}/design/art`, "still");
      const hiddenFlags = await page
        .locator("#art [data-art], #art-light [data-art]")
        .evaluateAll((els) => els.map((el) => el.getAttribute("aria-hidden")));
      expect(new Set(hiddenFlags)).toEqual(new Set(["true"]));
      const results = await new AxeBuilder({ page })
        .include("#art")
        .include("#art-light")
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
