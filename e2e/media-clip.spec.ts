import { expect, test, type Page } from "@playwright/test";

const isProd = () => test.info().config.metadata.prod === true;

// Spec 0007, AC-15 to AC-17: the hero clip plays only at the full motion
// level, after load, and is never requested at light or still. Runs against
// the seed (`npm run seed`), whose site settings hold the placeholder clip.

const editions = [
  {
    edition: "ar",
    pause: "إيقاف فيديو الخلفية",
    play: "تشغيل فيديو الخلفية",
    light: "خفيفة",
    full: "كاملة",
  },
  {
    edition: "en",
    pause: "Pause background video",
    play: "Play background video",
    light: "Light",
    full: "Full",
  },
  {
    edition: "sa",
    pause: "إيقاف فيديو الخلفية",
    play: "تشغيل فيديو الخلفية",
    light: "خفيفة",
    full: "كاملة",
  },
  {
    edition: "sa-en",
    pause: "Pause background video",
    play: "Play background video",
    light: "Light",
    full: "Full",
  },
];

const clipPattern = /cdn\.sanity\.io\/files\/.+\.(mp4|webm)/;

/** Every clip file request the page makes. */
function recordClipRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (clipPattern.test(request.url())) urls.push(request.url());
  });
  return urls;
}

async function setChoice(page: Page, choice: "full" | "light") {
  await page
    .context()
    .addCookies([
      { name: "fv_motion", value: choice, url: "http://localhost:3000" },
    ]);
}

/** Waits past load and idle, when the clip would have started. */
async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.evaluate(
    () => new Promise((done) => requestIdleCallback(() => done(null))),
  );
  await page.waitForTimeout(500);
}

const heroVideo = (page: Page) => page.locator("main video").first();

/** The clip pauses below the fold (AC-15), so tests bring it into view first. */
async function showClip(page: Page) {
  await expect(heroVideo(page)).toBeAttached({ timeout: 10_000 });
  await heroVideo(page).scrollIntoViewIfNeeded();
}

const isPlaying = (page: Page) =>
  page.evaluate(() => {
    const video = document.querySelector("main video");
    return (
      video instanceof HTMLVideoElement &&
      !video.paused &&
      video.currentTime > 0
    );
  });

for (const { edition, pause, play, light, full } of editions) {
  test.describe(`/${edition} hero clip`, () => {
    // covers: AC-15, AC-17
    test("at full, starts after load with no poster attribute", async ({
      page,
    }) => {
      await setChoice(page, "full");
      const requests = recordClipRequests(page);
      await page.goto(`/${edition}`);

      await showClip(page);
      await expect.poll(() => isPlaying(page), { timeout: 10_000 }).toBe(true);
      expect(requests.length).toBeGreaterThan(0);

      const timing = await page.evaluate(() => {
        const nav = performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming;
        const clip = performance
          .getEntriesByType("resource")
          .find((entry) => /\.(mp4|webm)/.test(entry.name));
        return { loadEnd: nav.loadEventEnd, clipStart: clip?.startTime ?? -1 };
      });
      expect(timing.clipStart).toBeGreaterThanOrEqual(timing.loadEnd);

      const video = heroVideo(page);
      expect(await video.getAttribute("poster")).toBeNull();
      await expect(video).toHaveAttribute("aria-hidden", "true");
      const muted = await video.evaluate(
        (element: HTMLVideoElement) => element.muted,
      );
      expect(muted).toBe(true);
    });

    // covers: AC-16
    test("the toggle pauses and plays the clip", async ({ page }) => {
      await setChoice(page, "full");
      await page.goto(`/${edition}`);
      await showClip(page);
      const toggle = page.getByRole("button", { name: pause });
      await expect(toggle).toBeVisible({ timeout: 10_000 });
      const box = await toggle.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(24);
      expect(box?.height).toBeGreaterThanOrEqual(24);

      await toggle.click();
      await expect.poll(() => isPlaying(page)).toBe(false);
      await page.getByRole("button", { name: play }).click();
      await expect.poll(() => isPlaying(page)).toBe(true);
    });

    // covers: AC-15
    test("at light, no clip is requested and no toggle exists", async ({
      page,
    }) => {
      await setChoice(page, "light");
      const requests = recordClipRequests(page);
      await page.goto(`/${edition}`);
      await settle(page);
      expect(requests).toEqual([]);
      await expect(page.locator("main video")).toHaveCount(0);
      await expect(page.getByRole("button", { name: pause })).toHaveCount(0);
    });

    // covers: AC-15
    test("at still (reduced motion), no clip is requested", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const requests = recordClipRequests(page);
      await page.goto(`/${edition}`);
      await settle(page);
      expect(await page.locator("html").getAttribute("data-motion")).toBe(
        "still",
      );
      expect(requests).toEqual([]);
      await expect(page.locator("main video")).toHaveCount(0);
    });

    // covers: AC-16
    test("switching to Light removes the clip; back to Full starts it at once", async ({
      page,
    }) => {
      await setChoice(page, "full");
      await page.goto(`/${edition}`);
      await showClip(page);
      await expect.poll(() => isPlaying(page), { timeout: 10_000 }).toBe(true);

      // The motion switch sits in the footer (spec 0009), so bring the clip
      // back into view: it pauses offscreen.
      const group = page.getByRole("contentinfo").getByRole("radiogroup");
      await group.locator("label").filter({ hasText: light }).click();
      await expect(page.locator("main video")).toHaveCount(0);
      await expect(page.getByRole("button", { name: pause })).toHaveCount(0);

      await group.locator("label").filter({ hasText: full }).click();
      await showClip(page);
      await expect.poll(() => isPlaying(page), { timeout: 5_000 }).toBe(true);
    });
  });
}

test.describe("/en hero clip, viewport and navigation", () => {
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

  // covers: AC-15, AC-16
  test("pauses offscreen, keeps the toggle, and resumes in view", async ({
    page,
  }) => {
    await setChoice(page, "full");
    await page.goto("/en/design");
    const clip = page.locator("#media-hero-clip video");
    await clip.scrollIntoViewIfNeeded();
    await expect
      .poll(() => clip.evaluate((video: HTMLVideoElement) => !video.paused), {
        timeout: 10_000,
      })
      .toBe(true);

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect
      .poll(() => clip.evaluate((video: HTMLVideoElement) => video.paused))
      .toBe(true);
    await expect(
      page
        .locator("#media-hero-clip")
        .getByRole("button", { name: "Play background video" })
        .or(
          page
            .locator("#media-hero-clip")
            .getByRole("button", { name: "Pause background video" }),
        ),
    ).toBeAttached();

    await clip.scrollIntoViewIfNeeded();
    await expect
      .poll(() => clip.evaluate((video: HTMLVideoElement) => !video.paused))
      .toBe(true);
  });

  // covers: AC-15
  test("after a client navigation home, the clip starts without a new load", async ({
    page,
  }) => {
    await setChoice(page, "full");
    await page.goto("/en/design");
    await page.waitForLoadState("load");
    await page.locator('main a[href="/en"]').first().click();
    await expect(page).toHaveURL(/\/en$/);
    await showClip(page);
    await expect.poll(() => isPlaying(page), { timeout: 10_000 }).toBe(true);
  });
});
