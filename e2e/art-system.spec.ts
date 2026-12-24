import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Spec 0021: the rendered pictures on their preview page. The in view trigger
// and the three motion levels (AC-9), the finished picture with reduced
// motion, no mirroring in Arabic, and axe on dark and light (AC-8).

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

const scene = (page: Page) => page.locator('#built [data-art="web"]').first();

/** Timing of every animation inside a piece: delay plus duration, in ms. */
const artAnimationEnds = (page: Page) =>
  scene(page).evaluate((art) =>
    art.getAnimations({ subtree: true }).map((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return Number(timing?.delay ?? 0) + Number(timing?.duration ?? 0);
    }),
  );

test.describe("the in view trigger", () => {
  // covers: AC-4 (spec 0020), AC-K3 (spec 0020.1)
  test("full: rests hidden, rises when seen, pauses when it leaves", async ({
    page,
  }) => {
    await openAt(page, "/en/design/art", "full");
    await page.waitForLoadState("load");
    await expect(scene(page)).toHaveAttribute("data-art-state", "rest");
    const hidden = await scene(page).evaluate(
      (el) => getComputedStyle(el).opacity,
    );
    expect(hidden).toBe("0");

    await scene(page).scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "in");
    expect((await artAnimationEnds(page)).length).toBeGreaterThan(0);

    await page.locator("#maps").scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "out");
  });

  // covers: AC-4 (spec 0020)
  test("light: fades in once, within 1200ms, then stays", async ({ page }) => {
    await openAt(page, "/en/design/art", "light");
    await page.waitForLoadState("load");
    await scene(page).scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "in");
    const ends = await artAnimationEnds(page);
    expect(ends.length).toBeGreaterThan(0);
    expect(Math.max(...ends)).toBeLessThanOrEqual(1200);

    await page.locator("#maps").scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "in");
  });

  // covers: AC-4 (spec 0020)
  test("reduced motion: finished at once, no animation", async ({ page }) => {
    await openAt(page, "/en/design/art", "still");
    await page.waitForLoadState("load");
    await scene(page).scrollIntoViewIfNeeded();
    await expect(scene(page)).toHaveAttribute("data-art-state", "in");
    expect(await artAnimationEnds(page)).toEqual([]);
    const opacity = await scene(page).evaluate(
      (el) => getComputedStyle(el).opacity,
    );
    expect(opacity).toBe("1");
  });
});

test.describe("the two themes", () => {
  // covers: AC-9 (spec 0021)
  test("each ground shows its own version, unmirrored in Arabic", async ({
    page,
  }) => {
    await openAt(page, "/ar/design/art", "still");
    for (const [tone, other] of [
      ["dark", "light"],
      ["light", "dark"],
    ] as const) {
      const piece = page.locator(
        `#built [data-tone="${tone}"] [data-art="web"]`,
      );
      await piece.scrollIntoViewIfNeeded();
      await expect(piece.locator(`.rendered-art-${tone}`)).toBeVisible();
      await expect(piece.locator(`.rendered-art-${other}`)).toBeHidden();
      const transform = await piece.evaluate(
        (el) => getComputedStyle(el).transform,
      );
      expect(transform).toBe("none");
    }
  });
});

test.describe("accessibility", () => {
  // covers: AC-8 (spec 0021)
  for (const edition of ["en", "ar"] as const) {
    test(`pictures have an empty alt and the page passes axe (${edition})`, async ({
      page,
    }) => {
      await openAt(page, `/${edition}/design/art`, "still");
      const alts = await page
        .locator("#built [data-art] img")
        .evaluateAll((els) => els.map((el) => el.getAttribute("alt")));
      expect(new Set(alts)).toEqual(new Set([""]));
      const results = await new AxeBuilder({ page })
        .include("#built")
        .include("#cards")
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
