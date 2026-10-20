import { join } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const isProd = () => test.info().config.metadata.prod === true;

// Spec 0007, AC-19: zero axe violations with media present, at every motion
// level, before and after a player starts; every control reachable with Tab
// and showing an unclipped focus ring. The YouTube API is the offline stub.

const stubPath = join(
  process.cwd(),
  "e2e",
  "fixtures",
  "youtube-iframe-api.js",
);
const wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

type Level = "full" | "light" | "still";

async function setLevel(page: Page, level: Level) {
  if (level === "still") {
    await page.emulateMedia({ reducedMotion: "reduce" });
    return;
  }
  await page
    .context()
    .addCookies([
      { name: "fv_motion", value: level, url: "http://localhost:3000" },
    ]);
}

async function hydrated(locator: Locator) {
  await expect
    .poll(() =>
      locator.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactProps")),
      ),
    )
    .toBe(true);
}

async function expectNoViolations(page: Page) {
  // The stub's iframe stands in for YouTube's own page, which is not ours.
  const results = await new AxeBuilder({ page })
    .withTags(wcag)
    .exclude("iframe[data-yt-stub]")
    .analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
}

/** The focused element's outline is drawn and not cut by any ancestor. */
async function expectVisibleRing(page: Page) {
  const ring = await page.evaluate(() => {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement)) return null;
    // A React Aria slider thumb draws the ring on the thumb, not the input.
    const target =
      element.matches("input[type=range]") &&
      element.closest("[data-focus-visible]")
        ? (element.closest("[data-focus-visible]") as HTMLElement)
        : element;
    const style = getComputedStyle(target);
    const width = Number.parseFloat(style.outlineWidth);
    const offset = Number.parseFloat(style.outlineOffset);
    const spread = Math.max(0, width + offset);
    const box = target.getBoundingClientRect();
    const ringBox = {
      left: box.left - spread,
      top: box.top - spread,
      right: box.right + spread,
      bottom: box.bottom + spread,
    };
    let clipped = false;
    for (let node = target.parentElement; node; node = node.parentElement) {
      const clip = getComputedStyle(node);
      if (clip.overflow === "visible" && clip.clipPath === "none") continue;
      const outer = node.getBoundingClientRect();
      if (
        ringBox.left < outer.left - 0.5 ||
        ringBox.top < outer.top - 0.5 ||
        ringBox.right > outer.right + 0.5 ||
        ringBox.bottom > outer.bottom + 0.5
      ) {
        clipped = true;
      }
    }
    return {
      style: style.outlineStyle,
      width,
      clipped,
      label: target.getAttribute("aria-label"),
    };
  });
  expect(ring?.style).not.toBe("none");
  expect(ring?.width).toBeGreaterThanOrEqual(2);
  expect(ring?.clipped, `ring cut on ${ring?.label}`).toBe(false);
}

for (const level of ["full", "light", "still"] as const) {
  test.describe(`at ${level}`, () => {
    // covers: AC-19
    test("home has no violations with the hero clip", async ({ page }) => {
      await setLevel(page, level);
      await page.goto("/en");
      await page.waitForLoadState("load");
      if (level === "full") {
        await page.locator("main video").scrollIntoViewIfNeeded();
        await expect(
          page.getByRole("button", { name: "Pause background video" }),
        ).toBeVisible({
          timeout: 10_000,
        });
        await expect(page.locator("main video")).toHaveAttribute(
          "aria-hidden",
          "true",
        );
      }
      await expectNoViolations(page);
    });

    for (const edition of ["en", "ar"] as const) {
      // covers: AC-19
      test(`/${edition} preview has no violations before and after play`, async ({
        page,
      }) => {
        test.skip(isProd(), "The preview page is a 404 on Production.");
        await setLevel(page, level);
        await page.route("https://www.youtube.com/iframe_api", (route) =>
          route.fulfill({ path: stubPath, contentType: "text/javascript" }),
        );
        await page.goto(`/${edition}/design`);
        const inline = page.locator("#media-showreel-inline");
        const play = inline.locator("button").first();
        await hydrated(play);
        await expectNoViolations(page);
        for (const image of await page.locator("#media-images img").all()) {
          await expect(image).toHaveAttribute("alt", "");
        }

        await play.scrollIntoViewIfNeeded();
        await play.click();
        await expect(inline.locator("iframe")).toBeAttached({ timeout: 5_000 });
        await expect(inline.getByRole("slider").first()).toBeVisible({
          timeout: 5_000,
        });
        await expectNoViolations(page);
      });
    }
  });
}

test.describe("keyboard", () => {
  // covers: AC-19
  test("Tab reaches every player control with a visible ring", async ({
    page,
    isMobile,
  }) => {
    test.skip(isProd(), "The preview page is a 404 on Production.");
    test.skip(isMobile, "keyboard order is checked on desktop");
    await page.route("https://www.youtube.com/iframe_api", (route) =>
      route.fulfill({ path: stubPath, contentType: "text/javascript" }),
    );
    await page.goto("/en/design");
    const inline = page.locator("#media-showreel-inline");
    const play = inline.getByRole("button", { name: /^Play video/ });
    await hydrated(play);
    await play.focus();
    await expectVisibleRing(page);
    await page.keyboard.press("Enter");
    await expect(inline.getByRole("button", { name: "Pause" })).toBeFocused({
      timeout: 5_000,
    });

    const expected = [
      "Pause",
      "Video position",
      "Mute",
      "Volume",
      "Turn on captions",
      "Full screen",
    ];
    const reached: string[] = [];
    for (let step = 0; step < expected.length; step += 1) {
      if (step > 0) await page.keyboard.press("Tab");
      await expectVisibleRing(page);
      reached.push(
        await page.evaluate(() => {
          const element = document.activeElement;
          return (
            element?.getAttribute("aria-label") ??
            element?.closest("[role=group]")?.getAttribute("aria-label") ??
            element?.closest("[aria-label]")?.getAttribute("aria-label") ??
            ""
          );
        }),
      );
    }
    expect(reached).toEqual(expected);
  });

  // covers: AC-16, AC-19
  test("Tab reaches the hero clip toggle with a visible ring", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "keyboard order is checked on desktop");
    await setLevel(page, "full");
    await page.goto("/en");
    const toggle = page.getByRole("button", { name: "Pause background video" });
    await page.locator("main video").scrollIntoViewIfNeeded();
    await expect(toggle).toBeVisible({ timeout: 10_000 });
    await toggle.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    await expectVisibleRing(page);
  });
});
