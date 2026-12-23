import AxeBuilder from "@axe-core/playwright";
import {
  expect as baseExpect,
  test,
  type Locator,
  type Page,
} from "@playwright/test";

// Spec 0020.4: the state art where visitors meet it. The 404 pages, the
// error page, the empty filter line, the contact form's states and the
// video loader's place are checked at the three motion levels, in both
// directions, with axe. No real lead is ever sent: every send here fills
// the honeypot, which the server answers as "sent" and never stores
// (spec 0016, AC-4), or never reaches the server at all.

// A page may still be compiling on the dev server when its test starts.
const expect = baseExpect.configure({ timeout: 20_000 });
test.beforeEach(() => test.setTimeout(150_000));

type Level = "full" | "light" | "still";

const isProd = () => test.info().config.metadata.prod === true;

async function setUp(
  page: Page,
  level: Level,
  theme: "dark" | "light" = "dark",
) {
  const url = test.info().project.use.baseURL ?? "";
  if (level === "still") await page.emulateMedia({ reducedMotion: "reduce" });
  await page
    .context()
    .addCookies([
      { name: "fv_theme", value: theme, url },
      ...(level === "still" ? [] : [{ name: "fv_motion", value: level, url }]),
    ]);
  await page.addInitScript(() => {
    for (const name of ["deviceMemory", "hardwareConcurrency"]) {
      Object.defineProperty(Navigator.prototype, name, {
        configurable: true,
        get: () => 8,
      });
    }
  });
}

const art = (page: Page, name: string) =>
  page.locator(`main [data-art="${name}"]`);

/** Waits until React owns a node, so a change made by hand stays. */
async function hydrated(target: Locator) {
  await expect
    .poll(() =>
      target
        .first()
        .evaluate((node) =>
          Object.keys(node).some((key) => key.startsWith("__react")),
        ),
    )
    .toBe(true);
}

/**
 * Opens a missing page. While the dev server is still compiling the
 * reserved page, the proxy answers with its plain fallback (spec 0003/0001),
 * so ask again until the real page comes.
 */
async function openMissing(page: Page, path: string) {
  await expect(async () => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(art(page, "not-found")).toHaveCount(1, { timeout: 2_000 });
  }).toPass({ timeout: 120_000 });
}

/** Every animation inside a piece: its end in ms, and whether it loops. */
const animationsOf = (page: Page, name: string) =>
  art(page, name).evaluate((svg) =>
    svg.getAnimations({ subtree: true }).map((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return {
        end: Number(timing?.delay ?? 0) + Number(timing?.duration ?? 0),
        loops: timing?.iterations === Infinity,
        state: animation.playState,
      };
    }),
  );

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include("main").analyze()).violations;

test.describe("the 404 art", () => {
  for (const [path, title, theme] of [
    ["/en/no-such-page", "Page not found", "dark"],
    ["/sa/no-such-page", "الصفحة غير موجودة", "light"],
    ["/no-such-edition/page", "الصفحة غير موجودة", "dark"],
  ] as const) {
    // covers: AC-Y1
    test(`${path} (${theme}): real 404, text first, art hidden, axe`, async ({
      page,
    }) => {
      await setUp(page, "still", theme);
      await openMissing(page, path);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        title,
      );
      const piece = art(page, "not-found");
      await piece.scrollIntoViewIfNeeded();
      await expect(piece).toHaveAttribute("aria-hidden", "true");
      // The text comes before the art, and nothing scrolls sideways.
      const order = await page.evaluate(() => {
        const h1 = document.querySelector("main h1");
        const svg = document.querySelector("main [data-art]");
        return {
          after: Boolean(
            h1 &&
            svg &&
            h1.compareDocumentPosition(svg) & Node.DOCUMENT_POSITION_FOLLOWING,
          ),
          overflow:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        };
      });
      expect(order).toEqual({ after: true, overflow: 0 });
      expect(await axe(page)).toEqual([]);
    });
  }

  // covers: AC-Y1, AC-4 (spec 0020)
  test("full: comes apart, then drifts on a 6s loop", async ({ page }) => {
    await setUp(page, "full");
    await openMissing(page, "/en/no-such-page");
    await art(page, "not-found").scrollIntoViewIfNeeded();
    await expect(art(page, "not-found")).toHaveAttribute(
      "data-art-state",
      "in",
    );
    const loops = (await animationsOf(page, "not-found")).filter(
      (animation) => animation.loops,
    );
    expect(loops).toHaveLength(4);
  });

  // covers: AC-Y1, AC-4 (spec 0020)
  test("light: settles once within 1200ms, with no loop", async ({ page }) => {
    await setUp(page, "light");
    await openMissing(page, "/ar/no-such-page");
    await art(page, "not-found").scrollIntoViewIfNeeded();
    await expect(art(page, "not-found")).toHaveAttribute(
      "data-art-state",
      "in",
    );
    const animations = await animationsOf(page, "not-found");
    expect(animations.length).toBeGreaterThan(0);
    expect(animations.some((animation) => animation.loops)).toBe(false);
    expect(Math.max(...animations.map(({ end }) => end))).toBeLessThanOrEqual(
      1200,
    );
  });

  // covers: AC-Y1, AC-4, AC-8 (spec 0020)
  test("still: rests apart, unmirrored in Arabic", async ({ page }) => {
    await setUp(page, "still");
    await openMissing(page, "/ar/no-such-page");
    const piece = art(page, "not-found");
    await piece.scrollIntoViewIfNeeded();
    expect(await animationsOf(page, "not-found")).toEqual([]);
    const frame = await piece.evaluate((svg) => {
      const fills = [...svg.querySelectorAll(".art-fill")];
      const box = (part: string) =>
        svg
          .querySelector<SVGGElement>(`[data-part="${part}"]`)
          ?.getBoundingClientRect();
      return {
        hidden: fills.filter((el) => getComputedStyle(el).opacity !== "1")
          .length,
        // The logo's left wing stays on the left in Arabic too.
        leftFirst: (box("facet-0")?.left ?? 0) < (box("facet-3")?.left ?? 0),
      };
    });
    expect(frame).toEqual({ hidden: 0, leftFirst: true });
  });
});

test.describe("the error page", () => {
  /**
   * Makes the work filter throw while it renders, as a real fault would:
   * its URL reader fails until the flag is cleared.
   */
  async function breakThePage(page: Page, path: string) {
    await page.goto(path);
    await hydrated(page.locator("[data-work-filter] a"));
    await expect(async () => {
      await page.evaluate(() => {
        const w = window as unknown as { __break?: boolean };
        if (w.__break === undefined) {
          const read = URLSearchParams.prototype.get;
          URLSearchParams.prototype.get = function (name: string) {
            if (w.__break && name === "side") throw new Error("secret detail");
            return read.call(this, name);
          };
        }
        w.__break = true;
        history.replaceState(history.state, "", "?side=built");
        window.dispatchEvent(new Event("fv:work-filter"));
      });
      await expect(art(page, "error")).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 30_000 });
  }

  for (const [path, title, retry, home, theme] of [
    [
      "/en/work",
      "Something broke on our side",
      "Try again",
      "Back to home",
      "dark",
    ],
    [
      "/ar/work",
      "حدث خلل من جهتنا",
      "أعد المحاولة",
      "العودة إلى الرئيسية",
      "light",
    ],
  ] as const) {
    // covers: AC-Y1
    test(`${path} (${theme}): says it in the page's language, hides the detail, recovers`, async ({
      page,
    }) => {
      await setUp(page, "still", theme);
      await breakThePage(page, path);
      const heading = page.getByRole("heading", { level: 1, name: title });
      await expect(heading).toBeFocused();
      await expect(page.getByRole("main")).not.toContainText("secret detail");
      await expect(page.getByRole("link", { name: home })).toHaveAttribute(
        "href",
        path.replace("/work", ""),
      );
      expect(await animationsOf(page, "error")).toEqual([]);
      expect(await axe(page)).toEqual([]);

      await page.evaluate(() => {
        (window as unknown as { __break?: boolean }).__break = false;
      });
      // The dev error badge can sit over the button, so press it by key.
      await page.getByRole("button", { name: retry }).focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("[data-work-filter]")).toBeVisible({
        timeout: 30_000,
      });
      await expect(heading).toHaveCount(0);
    });
  }
});

test.describe("the empty filter", () => {
  // Every filter choice on the seed matches a project, so the empty line is
  // shown by hand: this covers how it looks, not when it shows.
  for (const [path, words, theme] of [
    ["/en/work", "No project matches this filter yet.", "dark"],
    ["/ar/work", "لا يوجد مشروع يطابق هذا الاختيار حتى الآن.", "light"],
  ] as const) {
    // covers: AC-Y2
    test(`${path} (${theme}): the plate at 160 by 120 over the words`, async ({
      page,
    }) => {
      await setUp(page, "light", theme);
      await page.goto(path);
      const empty = page.locator("[data-work-empty]");
      await hydrated(page.locator("[data-work-filter] a"));
      await hydrated(empty.locator("[data-art-trigger]"));
      await expect(empty).toBeHidden();
      await empty.evaluate((node: HTMLElement) => {
        node.hidden = false;
      });
      await empty.scrollIntoViewIfNeeded();
      await expect(empty).toContainText(words);
      const plate = art(page, "empty-plate");
      await expect(plate).toHaveAttribute("data-art-state", "in");
      const box = await plate.boundingBox();
      expect([
        Math.round(box?.width ?? 0),
        Math.round(box?.height ?? 0),
      ]).toEqual([160, 120]);
      const animations = await animationsOf(page, "empty-plate");
      expect(animations.some((animation) => animation.loops)).toBe(false);
      expect(await axe(page)).toEqual([]);
    });
  }
});

test.describe("the contact form's states", () => {
  const form = (page: Page) =>
    page.locator("form").filter({ has: page.locator('input[name="edition"]') });

  /** A valid request with the honeypot filled, so nothing is ever stored. */
  async function fillAsBot(page: Page) {
    const contact = form(page);
    await hydrated(contact.locator("button[type=submit]"));
    await contact.locator('[name="name"]').fill("Sara Ahmed");
    await contact.locator('[name="email"]').fill("sara@example.com");
    await contact.locator('label:has([name="interest"])').first().click();
    await contact
      .locator('[name="message"]')
      .fill("A new portal and a launch film for our clinic network.");
    await contact.locator('[name="consent"]').check();
    await page
      .locator('input[name="website"]')
      .evaluate((input: HTMLInputElement) => {
        input.value = "https://spam.example";
      });
    await page
      .locator('input[name="startedAt"]')
      .evaluate((input: HTMLInputElement) => {
        input.value = String(Date.now() - 10_000);
      });
  }

  /** Holds the send until the test lets it go, and may rewrite the answer. */
  async function holdSend(
    page: Page,
    rewrite: (body: string) => string = (body) => body,
  ) {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/contact", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await held;
      const response = await route.fetch();
      await route.fulfill({ response, body: rewrite(await response.text()) });
    });
    return () => release();
  }

  for (const [path, label, theme] of [
    ["/en/contact", "Request sent", "dark"],
    ["/ar/contact", "أُرسل الطلب", "light"],
  ] as const) {
    // covers: AC-Y3
    test(`${path} (${theme}): no art when idle, then sending, then sent`, async ({
      page,
    }) => {
      await setUp(page, "still", theme);
      const release = await holdSend(page);
      await page.goto(path);
      for (const name of ["sending", "sent", "failed"]) {
        await expect(art(page, name)).toHaveCount(0);
      }
      await fillAsBot(page);
      await form(page).locator("button[type=submit]").click();
      await expect(art(page, "sending")).toBeVisible();
      // One facet filled and the others waiting, with nothing moving.
      expect(await animationsOf(page, "sending")).toEqual([]);
      const filled = await art(page, "sending")
        .locator("[data-part]")
        .evaluateAll((parts) =>
          parts.map((part) => getComputedStyle(part).opacity === "1"),
        );
      expect(filled).toEqual([true, false, false, false]);

      release();
      await expect(
        page.getByRole("main").getByRole("img", { name: label }),
      ).toBeVisible();
      await expect(page.getByRole("main").locator("h3").first()).toBeFocused();
      await expect(art(page, "sending")).toHaveCount(0);
      expect(await axe(page)).toEqual([]);
    });
  }

  // covers: AC-Y3 (invalid fields keep their messages and show no art)
  test("an invalid send shows no art", async ({ page }) => {
    await setUp(page, "still");
    await page.goto("/en/contact");
    await hydrated(form(page).locator("button[type=submit]"));
    await form(page).locator("button[type=submit]").click();
    await expect(
      page.getByText("Some fields need your attention."),
    ).toBeVisible();
    for (const name of ["sending", "sent", "failed"]) {
      await expect(art(page, name)).toHaveCount(0);
    }
  });

  // covers: AC-Y3
  test("full: the sending facets fill in a loop", async ({ page }) => {
    await setUp(page, "full");
    const release = await holdSend(page);
    await page.goto("/en/contact");
    await fillAsBot(page);
    await form(page).locator("button[type=submit]").click();
    await expect(art(page, "sending")).toHaveAttribute("data-art-state", "in");
    const loops = (await animationsOf(page, "sending")).filter(
      (animation) => animation.loops,
    );
    expect(loops).toHaveLength(3);
    // The send is never let through; the test ends here.
    await page.unrouteAll({ behavior: "ignoreErrors" });
    release();
  });

  // covers: AC-Y3 (the "sent" answer is rewritten, so no lead is needed)
  test("failed: one amber facet beside the alert's own words", async ({
    page,
  }) => {
    await setUp(page, "still");
    const release = await holdSend(page, (body) =>
      body.replace(
        '{"status":"sent"',
        '{"status":"failed","reason":"unavailable"',
      ),
    );
    await page.goto("/en/contact");
    await fillAsBot(page);
    await form(page).locator("button[type=submit]").click();
    release();
    const alert = form(page).getByRole("alert");
    await expect(alert).toContainText("could not be sent right now");
    const failed = alert.locator('[data-art="failed"]');
    await expect(failed).toBeVisible();
    await expect(failed).toHaveAttribute("aria-hidden", "true");
    const fills = await failed
      .locator(".art-fill")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).fill));
    expect(fills.slice(0, 3)).not.toContain(fills[3]);
    expect(await axe(page)).toEqual([]);
  });
});

test.describe("the video loader", () => {
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

  for (const level of ["full", "still"] as const) {
    // covers: AC-Y4
    test(`${level}: waits with the V while the video loads`, async ({
      page,
    }) => {
      await setUp(page, level);
      // The API never answers, so the player stays in its loading state.
      await page.route("https://www.youtube.com/**", () => {});
      await page.goto("/en/design");
      const play = page.getByRole("button", { name: /^Play video/ }).first();
      await hydrated(play);
      await play.scrollIntoViewIfNeeded();
      await play.click();
      await expect(play).toHaveAttribute("aria-busy", "true");
      const waiting = page.locator("[data-video-waiting]");
      await expect(waiting).toBeVisible();
      await expect(waiting).toHaveAttribute("aria-hidden", "true");
      const mark = waiting.locator('[data-art="loader"]');
      const box = await mark.boundingBox();
      expect(Math.round(box?.width ?? 0)).toBe(48);
      const running = await mark.evaluate(
        (svg) => svg.getAnimations({ subtree: true }).length,
      );
      const words = waiting.getByText("Loading the video…");
      if (level === "full") {
        expect(running).toBe(4);
        await expect(words).toBeHidden();
      } else {
        expect(running).toBe(0);
        await expect(words).toBeVisible();
        const opacity = await mark
          .locator('[data-part="facet-0"]')
          .evaluate((el) => getComputedStyle(el).opacity);
        expect(opacity).toBe("0.6");
      }
    });
  }

  // covers: AC-Y4 (a stall while playing, with the stubbed YouTube API)
  test("a stall while playing shows the V, and playing hides it", async ({
    page,
  }) => {
    await setUp(page, "full");
    await page.route("https://www.youtube.com/iframe_api", (route) =>
      route.fulfill({
        contentType: "text/javascript",
        path: "e2e/fixtures/youtube-iframe-api.js",
      }),
    );
    await page.goto("/en/design");
    const play = page.getByRole("button", { name: /^Play video/ }).first();
    await hydrated(play);
    await play.scrollIntoViewIfNeeded();
    await play.click();
    // Exact: the hero clip above has a "Pause background video" button.
    await expect(
      page.getByRole("button", { name: "Pause", exact: true }).first(),
    ).toBeFocused();
    const waiting = page.locator("[data-video-waiting]");
    await expect(waiting).toHaveCount(0);
    const setState = (state: number) =>
      page.evaluate((value) => {
        const stub = window as unknown as {
          __ytLast: { setState: (state: number) => void };
        };
        stub.__ytLast.setState(value);
      }, state);
    await setState(3);
    await expect(waiting).toBeVisible();
    await setState(1);
    await expect(waiting).toHaveCount(0);
  });
});
