import { expect, test, type Locator, type Page } from "@playwright/test";

// Spec 0005 (motion and adaptive performance): the level rules, the switch,
// the lazy full layer and its failure path, on the home placeholder in all
// four editions. Device signals are stubbed, so the level never depends on
// the machine running the tests.

interface Signals {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  saveData?: boolean;
  effectiveType?: string;
}

const strong: Signals = { deviceMemory: 8, hardwareConcurrency: 8 };

async function stubSignals(page: Page, signals: Signals) {
  await page.addInitScript((value: Signals) => {
    const define = (name: string, get: () => unknown) =>
      Object.defineProperty(Navigator.prototype, name, {
        configurable: true,
        get,
      });
    define("deviceMemory", () => value.deviceMemory);
    define("hardwareConcurrency", () => value.hardwareConcurrency);
    define("connection", () =>
      value.saveData === undefined && value.effectiveType === undefined
        ? undefined
        : { saveData: value.saveData, effectiveType: value.effectiveType },
    );
  }, signals);
}

/** Clicks an option's visible label, the way a visitor picks it. */
const choose = (group: Locator, name: string) =>
  group.locator("label").filter({ hasText: name }).click();

const motionAttribute = (page: Page) =>
  page.locator("html").getAttribute("data-motion");

/** Whether MotionRuntime started loading the full layer. */
const fullLayerRequested = (page: Page) =>
  page.evaluate(
    () => performance.getEntriesByName("fv-motion-load", "mark").length > 0,
  );

/** Waits until the page is idle after load, when the full layer would start. */
async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.evaluate(
    () => new Promise((done) => requestIdleCallback(() => done(null))),
  );
  await page.waitForTimeout(300);
}

const editions = [
  {
    edition: "ar",
    labels: { group: "الحركة", light: "خفيفة", full: "كاملة", auto: "تلقائي" },
    autoFull: "تلقائي، كاملة الآن",
  },
  {
    edition: "en",
    labels: { group: "Motion", light: "Light", full: "Full", auto: "Auto" },
    autoFull: "Auto, full now",
  },
  {
    edition: "sa",
    labels: { group: "الحركة", light: "خفيفة", full: "كاملة", auto: "تلقائي" },
    autoFull: "تلقائي، كاملة الآن",
  },
  {
    edition: "sa-en",
    labels: { group: "Motion", light: "Light", full: "Full", auto: "Auto" },
    autoFull: "Auto, full now",
  },
];

for (const { edition, labels, autoFull } of editions) {
  test.describe(`/${edition} motion`, () => {
    // covers: AC-1
    test("server HTML never carries data-motion", async ({ request }) => {
      const html = await (await request.get(`/${edition}`)).text();
      const htmlTag = /<html[^>]*>/.exec(html)?.[0] ?? "";
      expect(htmlTag).not.toContain("data-motion");
      expect(html).toContain('setAttribute("data-motion"');
    });

    // covers: AC-1, AC-2, AC-7
    test("a strong device on Auto gets full and loads the full layer", async ({
      page,
    }) => {
      await stubSignals(page, strong);
      await page.goto(`/${edition}`);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
      await expect(page.locator("html")).toHaveAttribute(
        "data-motion-ready",
        "",
      );
      await settle(page);
      expect(await fullLayerRequested(page)).toBe(true);
      // Hydration never reset the attribute.
      expect(await motionAttribute(page)).toBe("full");
      await expect(
        page.getByRole("contentinfo").getByText(autoFull),
      ).toBeVisible();
    });

    // covers: AC-2, AC-6
    test("a weak device gets light and never loads the full layer", async ({
      page,
    }) => {
      await stubSignals(page, { ...strong, deviceMemory: 2 });
      await page.goto(`/${edition}`);
      await expect(page.locator("html")).toHaveAttribute(
        "data-motion",
        "light",
      );
      await settle(page);
      expect(await fullLayerRequested(page)).toBe(false);
    });

    // covers: AC-2, AC-5
    test("reduced motion gets still, with every reveal in its final state", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await stubSignals(page, strong);
      await page.goto(`/${edition}`);
      await expect(page.locator("html")).toHaveAttribute(
        "data-motion",
        "still",
      );
      const reveal = page.locator("[data-reveal]").first();
      await expect(reveal).toHaveCSS("animation-name", "none");
      await expect(reveal).toHaveCSS("opacity", "1");
      await settle(page);
      expect(await fullLayerRequested(page)).toBe(false);
    });

    // covers: AC-3, AC-4
    test("the switch applies a choice at once and saves it", async ({
      page,
      context,
    }) => {
      await stubSignals(page, strong);
      await page.goto(`/${edition}`);
      const group = page.getByRole("radiogroup", { name: labels.group });
      await expect(group).toBeVisible();
      await expect(
        group.getByRole("radio", { name: labels.auto }),
      ).toBeChecked();

      await choose(group, labels.light);
      await expect(page.locator("html")).toHaveAttribute(
        "data-motion",
        "light",
      );
      await expect(
        group.getByRole("radio", { name: labels.light }),
      ).toBeFocused();
      const saved = (await context.cookies()).find(
        (cookie) => cookie.name === "fv_motion",
      );
      expect(saved).toMatchObject({
        value: "light",
        path: "/",
        sameSite: "Lax",
        secure: false,
      });
      expect(saved?.expires ?? 0).toBeGreaterThan(
        Date.now() / 1000 + 360 * 24 * 3600,
      );

      await page.reload();
      await expect(page.locator("html")).toHaveAttribute(
        "data-motion",
        "light",
      );
      await expect(
        group.getByRole("radio", { name: labels.light }),
      ).toBeChecked();

      await choose(group, labels.full);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
      await expect.poll(() => fullLayerRequested(page)).toBe(true);

      await choose(group, labels.auto);
      expect(
        (await context.cookies()).some((cookie) => cookie.name === "fv_motion"),
      ).toBe(false);
    });

    // covers: AC-3
    test("a saved Full choice never shows Auto selected after mount", async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: "fv_motion", value: "full", url: baseURL ?? "" },
      ]);
      await stubSignals(page, { ...strong, deviceMemory: 2 });
      await page.addInitScript(() => {
        // Records every Auto radio state the visitor could ever see.
        const seen: boolean[] = [];
        Object.assign(window, { autoSeen: seen });
        new MutationObserver(() => {
          const group = document.querySelector("[role=radiogroup]");
          const auto =
            group?.querySelector<HTMLInputElement>("input[value=auto]");
          const visible =
            group?.parentElement &&
            getComputedStyle(group.parentElement).visibility !== "hidden";
          if (auto && visible) seen.push(auto.checked);
        }).observe(document, {
          subtree: true,
          childList: true,
          attributes: true,
        });
      });
      await page.goto(`/${edition}`);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
      const group = page.getByRole("radiogroup", { name: labels.group });
      await expect(
        group.getByRole("radio", { name: labels.full }),
      ).toBeChecked();
      const seen = await page.evaluate(
        () => (window as unknown as { autoSeen: boolean[] }).autoSeen,
      );
      expect(seen).not.toContain(true);
    });

    // covers: AC-4
    test("an explicit choice beats reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await stubSignals(page, strong);
      await page.goto(`/${edition}`);
      const group = page.getByRole("radiogroup", { name: labels.group });
      await choose(group, labels.full);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
      await expect(group.locator("..").locator("p").nth(1)).toBeVisible();
      await choose(group, labels.light);
      await expect(page.locator("html")).toHaveAttribute(
        "data-motion",
        "still",
      );
    });

    // covers: AC-8
    test("falls back to light when the full layer fails to load", async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.route(/\.js(\?|$)/, async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        // The full layer chunk is the one carrying the motion easings.
        if (body.includes("fv-in-out")) await route.abort();
        else await route.fulfill({ response, body });
      });
      await stubSignals(page, strong);
      await page.goto(`/${edition}`);
      await expect(page.locator("html")).toHaveAttribute(
        "data-motion",
        "light",
        { timeout: 15_000 },
      );
      expect(errors.join("\n")).toContain("full motion layer failed");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    // covers: AC-8
    test("content in view at load is never hidden to be replayed", async ({
      page,
    }) => {
      await stubSignals(page, strong);
      await page.addInitScript(() => {
        const lowest: number[] = [];
        Object.assign(window, { lowestOpacity: lowest });
        const sample = () => {
          // Only what is on screen: below the fold a reveal may wait.
          for (const element of document.querySelectorAll("[data-reveal]")) {
            const box = element.getBoundingClientRect();
            if (box.bottom <= 0 || box.top >= innerHeight) continue;
            lowest.push(Number(getComputedStyle(element).opacity));
          }
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      });
      await page.goto(`/${edition}`);
      await settle(page);
      expect(await fullLayerRequested(page)).toBe(true);
      await page.waitForTimeout(1000);
      // With no reveal on the first screen, nothing was hidden: 1.
      const lowest = await page.evaluate(() =>
        Math.min(
          1,
          ...(window as unknown as { lowestOpacity: number[] }).lowestOpacity,
        ),
      );
      expect(lowest).toBe(1);
    });
  });
}
