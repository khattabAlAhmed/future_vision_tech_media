import { expect, test, type Page } from "@playwright/test";

// Spec 0005: page transitions by level, Lenis on fine pointers with native
// anchors, keyboard and overlays, and Auto resolved again on navigation.
// Device signals are stubbed and can be flipped mid test (window.__signals).

type Level = "full" | "light" | "still";

const isProd = () => test.info().config.metadata.prod === true;

test.skip(() => isProd(), "The preview page is a 404 on Production.");

async function stubSignals(page: Page, deviceMemory = 8) {
  await page.addInitScript((memory: number) => {
    const signals = { deviceMemory: memory, hardwareConcurrency: 8 };
    Object.assign(window, { __signals: signals });
    for (const name of ["deviceMemory", "hardwareConcurrency"] as const) {
      Object.defineProperty(Navigator.prototype, name, {
        configurable: true,
        get: () => signals[name],
      });
    }
    Object.defineProperty(Navigator.prototype, "connection", {
      configurable: true,
      get: () => undefined,
    });
  }, deviceMemory);
}

/** Opens a page at a level: full and light by cookie, still by the setting. */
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
  await stubSignals(page);
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-motion", level);
  await hydrated(page);
}

/** A router push before hydration is lost, so wait for React first. */
const hydrated = (page: Page) =>
  page.waitForFunction(() => {
    const main = document.querySelector("main");
    return main
      ? Object.keys(main).some((key) => key.startsWith("__reactFiber"))
      : false;
  });

/** Waits until MotionRuntime has the full layer running. */
async function fullLayerRunning(page: Page) {
  await page.waitForLoadState("load");
  await expect
    .poll(() =>
      page.evaluate(
        () => performance.getEntriesByName("fv-motion-load", "mark").length,
      ),
    )
    .toBe(1);
}

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** The scroll position once a smooth scroll has come to rest. */
async function settledScrollY(page: Page): Promise<number> {
  let last = -1;
  await expect
    .poll(async () => {
      const now = await scrollY(page);
      const settled = now === last;
      last = now;
      return settled;
    })
    .toBe(true);
  return last;
}

/** Counts transitions, and the page snapshots (old or new images) they take. */
async function countViewTransitions(page: Page) {
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    const state = { __transitions: 0, __snapshots: 0 };
    Object.assign(window, state);
    document.startViewTransition = ((...args: Parameters<typeof start>) => {
      const counts = window as unknown as typeof state;
      counts.__transitions += 1;
      const transition = start(...args);
      transition.ready
        .then(() => {
          counts.__snapshots += document
            .getAnimations()
            .filter((animation) =>
              /^::view-transition-(old|new)\(/.test(
                (animation.effect as KeyframeEffect | null)?.pseudoElement ??
                  "",
              ),
            ).length;
        })
        .catch(() => {});
      return transition;
    }) as typeof document.startViewTransition;
  });
}

const snapshots = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __snapshots: number }).__snapshots,
  );

const transitions = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __transitions: number }).__transitions,
  );

const navigate = async (page: Page, path: string) => {
  await page.evaluate(
    (to) =>
      (
        window as unknown as Window & {
          next: { router: { push: (to: string) => void } };
        }
      ).next.router.push(to),
    path,
  );
  await page.waitForURL(`**${path}`);
};

test.describe("page transitions", () => {
  // covers: AC-5
  test("still takes no view transition snapshots", async ({ page }) => {
    await openAt(page, "/en/design", "still");
    await countViewTransitions(page);
    await navigate(page, "/en");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(500);
    // React may still call startViewTransition for the keyed page swap, but
    // with nothing named, the browser captures no image of the page.
    expect(await snapshots(page)).toBe(0);
  });

  // covers: AC-6
  test("light crossfades without loading the full layer", async ({ page }) => {
    await openAt(page, "/en/design", "light");
    await countViewTransitions(page);
    await navigate(page, "/en");
    await expect.poll(() => transitions(page)).toBeGreaterThanOrEqual(1);
    expect(
      await page.evaluate(
        () => performance.getEntriesByName("fv-motion-load").length,
      ),
    ).toBe(0);
  });

  // covers: AC-7, AC-14
  for (const [edition, sign] of [
    ["en", 1],
    ["ar", -1],
  ] as const) {
    test(`/${edition} at full slides the new page in from the inline end`, async ({
      page,
    }) => {
      await openAt(page, `/${edition}/design`, "full");
      await page.evaluate(() => {
        const seen: string[] = [];
        Object.assign(window, { __slides: seen });
        const watch = () => {
          for (const animation of document.getAnimations()) {
            const effect = animation.effect as KeyframeEffect | null;
            if (!effect?.pseudoElement?.startsWith("::view-transition-new"))
              continue;
            for (const frame of effect.getKeyframes()) {
              if (typeof frame.translate === "string")
                seen.push(frame.translate);
            }
          }
          requestAnimationFrame(watch);
        };
        requestAnimationFrame(watch);
      });
      await navigate(page, `/${edition}`);
      await expect
        .poll(() =>
          page.evaluate(
            () => (window as unknown as { __slides: string[] }).__slides,
          ),
        )
        .not.toEqual([]);
      const slides = await page.evaluate(
        () => (window as unknown as { __slides: string[] }).__slides,
      );
      const offset = Number.parseFloat(slides[0] ?? "");
      expect(Math.sign(offset)).toBe(sign);
      expect(Math.abs(offset)).toBe(16);
    });
  }
});

test.describe("Auto on navigation", () => {
  // covers: AC-10
  test("resolves again on a new pathname, never mid page or on a hash", async ({
    page,
  }) => {
    await stubSignals(page);
    await page.goto("/en/design");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
    await hydrated(page);
    await page.evaluate(() => {
      (
        window as unknown as { __signals: { deviceMemory: number } }
      ).__signals.deviceMemory = 2;
    });
    await page.evaluate(() => {
      location.hash = "#forms";
    });
    await page.waitForTimeout(300);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
    await navigate(page, "/en");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "light");
  });

  // covers: AC-10
  test("signals never change an explicit choice", async ({ page }) => {
    await openAt(page, "/en/design", "full");
    await page.evaluate(() => {
      (
        window as unknown as { __signals: { deviceMemory: number } }
      ).__signals.deviceMemory = 2;
    });
    await navigate(page, "/en");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
  });
});

test.describe("Lenis", () => {
  // covers: AC-7
  test("runs at full on a fine pointer only", async ({ page, isMobile }) => {
    await openAt(page, "/en/design", "full");
    await fullLayerRunning(page);
    if (isMobile) {
      await page.waitForTimeout(500);
      await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
    } else {
      await expect(page.locator("html")).toHaveClass(/\blenis\b/);
    }
  });

  test.describe("on a fine pointer", () => {
    test.skip(({ isMobile }) => isMobile, "Lenis runs on fine pointers only");

    // covers: AC-7
    test("smooths the wheel", async ({ page }) => {
      await openAt(page, "/en/design", "full");
      await fullLayerRunning(page);
      await expect(page.locator("html")).toHaveClass(/\blenis\b/);
      await page.mouse.move(640, 400);
      await page.mouse.wheel(0, 800);
      await page.waitForTimeout(50);
      const early = await scrollY(page);
      await expect.poll(() => scrollY(page)).toBeGreaterThan(700);
      expect(early).toBeLessThan(700);
    });

    // covers: AC-9
    test("keyboard keys scroll the page with focus on body", async ({
      page,
    }) => {
      await openAt(page, "/en/design", "full");
      await fullLayerRunning(page);
      await expect(page.locator("html")).toHaveClass(/\blenis\b/);
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      let last = await settledScrollY(page);
      for (const key of ["PageDown", "Space", "ArrowDown", "End"]) {
        await page.keyboard.press(key);
        await expect.poll(() => scrollY(page)).toBeGreaterThan(last);
        last = await settledScrollY(page);
      }
      await page.keyboard.press("Home");
      await expect.poll(() => scrollY(page)).toBe(0);
    });

    // covers: AC-9
    test("an anchor jump stays put instead of snapping back", async ({
      page,
    }) => {
      await openAt(page, "/en/design", "full");
      await fullLayerRunning(page);
      await page.evaluate(() => {
        location.hash = "#forms";
      });
      await page.waitForTimeout(800);
      // The target lands its own 24px margin below the header, which the
      // page keeps clear with `scroll-padding` (spec 0009).
      const { top, header } = await page
        .locator("#forms")
        .evaluate((element) => ({
          top: element.getBoundingClientRect().top,
          header: parseFloat(
            getComputedStyle(document.documentElement).scrollPaddingBlockStart,
          ),
        }));
      expect(Math.abs(top - (header + 24))).toBeLessThanOrEqual(4);
    });

    // covers: AC-9
    test("stops while a dialog is open and starts again after", async ({
      page,
    }) => {
      await openAt(page, "/en/design", "full");
      await fullLayerRunning(page);
      const trigger = page
        .locator("#overlays")
        .getByRole("button", { name: "Open a dialog" });
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.locator("html")).toHaveClass(/lenis-stopped/);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page.locator("html")).not.toHaveClass(/lenis-stopped/);
      expect(
        await page.evaluate(() => document.documentElement.style.overflow),
      ).toBe("");
      const before = await scrollY(page);
      await page.mouse.move(640, 400);
      await page.mouse.wheel(0, 400);
      await expect.poll(() => scrollY(page)).toBeGreaterThan(before + 200);
    });
  });
});

test.describe("skip link", () => {
  // covers: AC-9
  for (const level of ["full", "light", "still"] as const) {
    test(`moves focus to main at ${level}`, async ({ page }) => {
      await openAt(page, "/en/design", level);
      if (level === "full") await fullLayerRunning(page);
      await page.keyboard.press("Tab");
      await expect(page.locator("a[href='#main']")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator("main#main")).toBeFocused();
    });
  }
});
