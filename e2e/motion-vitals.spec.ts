import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

// Spec 0005, AC-8 and AC-11: motion keeps mobile Core Web Vitals in "good".
// Spec 0007, AC-20: the same runs carry the media (the hero clip poster is the
// home LCP image), with no clip bytes below full, the clip only after load,
// and no /_next/image request.
// Production build only (`npm run test:e2e:prod`), Chromium mobile, with the
// cache off, 4x CPU slowdown and slow 4G set over CDP before navigation. Each
// value is the median of 5 runs, for the home placeholder in /ar and /en at
// each level.

const isProd = () => test.info().config.metadata.prod === true;

// The IIFE build from the dev dependency, never a CDN.
const webVitalsScript = join(
  process.cwd(),
  "node_modules/web-vitals/dist/web-vitals.iife.js",
);

type Level = "full" | "light" | "still";

const runs = 5;

// Chrome DevTools "Slow 4G".
const slow4g = {
  offline: false,
  latency: 562.5,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

/** The option to tap: always a change from the current choice. */
const tapTarget: Record<Level, Record<"ar" | "en", string>> = {
  full: { ar: "خفيفة", en: "Light" },
  light: { ar: "كاملة", en: "Full" },
  still: { ar: "كاملة", en: "Full" },
};

interface Run {
  lcp: number;
  cls: number;
  tap: number;
  lcpRevealed: boolean;
  fullLayerBytes: number;
  /** Bytes of hero clip files (.mp4, .webm) the page fetched. */
  videoBytes: number;
  /** When the first clip request started, minus the load event end (ms). */
  clipAfterLoad: number | null;
  nextImageRequests: number;
}

const clipFile = /cdn\.sanity\.io\/files\/.+\.(mp4|webm)/;

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? Number.NaN;
};

async function measure(
  page: Page,
  edition: "ar" | "en",
  level: Level,
): Promise<Run> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", slow4g);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  // Each run's tap saves a new choice; start every run from the level.
  await page.context().clearCookies();
  if (level === "still") await page.emulateMedia({ reducedMotion: "reduce" });
  else
    await page.context().addCookies([
      {
        name: "fv_motion",
        value: level,
        url: test.info().project.use.baseURL ?? "",
      },
    ]);

  // Init scripts run wrapped in a function, so publish the IIFE's global.
  await page.addInitScript({
    content: `${readFileSync(webVitalsScript, "utf8")}
window.webVitals = webVitals;`,
  });
  await page.addInitScript(() => {
    const vitals = { lcp: 0, cls: 0, lcpRevealed: false };
    Object.assign(window, { __vitals: vitals });
    const api = (
      window as unknown as {
        webVitals: {
          onLCP: (
            report: (metric: {
              value: number;
              entries: { element?: Element | null }[];
            }) => void,
            options: { reportAllChanges: boolean },
          ) => void;
          onCLS: (
            report: (metric: { value: number }) => void,
            options: { reportAllChanges: boolean },
          ) => void;
        };
      }
    ).webVitals;
    api.onLCP(
      (metric) => {
        vitals.lcp = metric.value;
        const element = metric.entries.at(-1)?.element;
        vitals.lcpRevealed = Boolean(element?.closest("[data-reveal]"));
      },
      { reportAllChanges: true },
    );
    api.onCLS(
      (metric) => {
        vitals.cls = metric.value;
      },
      { reportAllChanges: true },
    );
  });

  const clipResponses: Promise<number>[] = [];
  let nextImageRequests = 0;
  // The tap at the end of a light or still run picks Full, which rightly
  // starts the clip at once; only the clip before the tap counts.
  let tapped = false;
  const counted = new Set<unknown>();
  page.on("request", (request) => {
    if (request.url().includes("/_next/image")) nextImageRequests += 1;
    if (clipFile.test(request.url()) && (level === "full" || !tapped)) {
      counted.add(request);
    }
  });
  page.on("requestfinished", (request) => {
    if (counted.has(request)) {
      clipResponses.push(
        request
          .sizes()
          .then((sizes) => sizes.responseBodySize + sizes.responseHeadersSize),
      );
    }
  });

  await page.goto(`/${edition}`, { waitUntil: "load", timeout: 60_000 });
  await expect(page.locator("html")).toHaveAttribute("data-motion", level);

  let fullLayerBytes = 0;
  if (level === "full") {
    await expect
      .poll(
        () =>
          page.evaluate(
            () => performance.getEntriesByName("fv-motion-load").length,
          ),
        { timeout: 30_000 },
      )
      .toBe(1);
    // A resource entry appears when its response ends, so poll for it
    // (networkidle may have fired before the import started).
    const layerBytes = () =>
      page.evaluate(() => {
        const mark = performance.getEntriesByName("fv-motion-load")[0];
        return performance
          .getEntriesByType("resource")
          .filter(
            (entry): entry is PerformanceResourceTiming =>
              entry instanceof PerformanceResourceTiming &&
              entry.initiatorType === "script" &&
              entry.startTime > (mark?.startTime ?? Infinity),
          )
          .reduce((sum, entry) => sum + entry.transferSize, 0);
      });
    await expect.poll(layerBytes, { timeout: 30_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(1000);
    fullLayerBytes = await layerBytes();
  }

  // The tap's delay: the longest event entry it produces. Every level taps
  // once the page is idle (full already waited for its layer), so the number
  // measures the switch, not the page still loading.
  await page.evaluate(
    () =>
      new Promise((done) =>
        requestIdleCallback(() => done(null), { timeout: 5000 }),
      ),
  );
  await page.evaluate(() => {
    const durations: number[] = [];
    Object.assign(window, { __tap: durations });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) durations.push(entry.duration);
    }).observe({
      type: "event",
      durationThreshold: 16,
    } as PerformanceObserverInit);
  });
  tapped = true;
  const group = page.getByRole("radiogroup");
  await expect(group).toBeVisible();
  await group
    .locator("label")
    .filter({ hasText: tapTarget[level][edition] })
    .tap();
  await page.waitForTimeout(1000);

  // At full the clip starts on idle after load; give it time to arrive.
  if (level === "full") {
    await expect
      .poll(() => clipResponses.length, { timeout: 30_000 })
      .toBeGreaterThan(0);
  }
  const clipAfterLoad = await page.evaluate(() => {
    const navigation = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    const clip = performance
      .getEntriesByType("resource")
      .find((entry) => /\.(mp4|webm)/.test(entry.name));
    return clip && navigation ? clip.startTime - navigation.loadEventEnd : null;
  });
  const videoBytes = (await Promise.all(clipResponses)).reduce(
    (sum, bytes) => sum + bytes,
    0,
  );

  return page.evaluate(
    ({ bytes, media }) => {
      const state = window as unknown as {
        __vitals: { lcp: number; cls: number; lcpRevealed: boolean };
        __tap: number[];
      };
      return {
        ...state.__vitals,
        tap: Math.max(0, ...state.__tap),
        fullLayerBytes: bytes,
        ...media,
      };
    },
    {
      bytes: fullLayerBytes,
      media: { videoBytes, clipAfterLoad, nextImageRequests },
    },
  );
}

test.describe("motion keeps mobile Core Web Vitals good", () => {
  test.skip(() => !isProd(), "production build only");
  test.skip(
    ({ browserName, isMobile }) => browserName !== "chromium" || !isMobile,
    "Chromium mobile only",
  );
  test.describe.configure({ timeout: 300_000 });

  for (const edition of ["ar", "en"] as const) {
    for (const level of ["full", "light", "still"] as const) {
      // covers: AC-8, AC-11
      test(`/${edition} at ${level}`, async ({ context }) => {
        const results: Run[] = [];
        for (let run = 0; run < runs; run += 1) {
          const page = await context.newPage();
          results.push(await measure(page, edition, level));
          await page.close();
        }
        const summary = {
          lcp: median(results.map((result) => result.lcp)),
          cls: median(results.map((result) => result.cls)),
          tap: median(results.map((result) => result.tap)),
          fullLayerKb:
            median(results.map((result) => result.fullLayerBytes)) / 1024,
        };
        test.info().annotations.push({
          type: "vitals",
          description: JSON.stringify(summary),
        });
        console.log(`/${edition} ${level}`, JSON.stringify(summary));

        expect(summary.lcp).toBeLessThanOrEqual(2500);
        expect(summary.cls).toBeLessThanOrEqual(0.1);
        expect(summary.tap).toBeLessThanOrEqual(200);
        expect(results.some((result) => result.lcpRevealed)).toBe(false);
        if (level === "full") {
          expect(summary.fullLayerKb).toBeGreaterThan(0);
          expect(summary.fullLayerKb).toBeLessThanOrEqual(80);
        }

        // covers: AC-20 (spec 0007)
        for (const result of results) {
          expect(result.nextImageRequests).toBe(0);
          if (level === "full") {
            expect(result.clipAfterLoad).not.toBeNull();
            expect(result.clipAfterLoad ?? -1).toBeGreaterThanOrEqual(0);
          } else {
            expect(result.videoBytes).toBe(0);
          }
        }
      });
    }
  }
});
