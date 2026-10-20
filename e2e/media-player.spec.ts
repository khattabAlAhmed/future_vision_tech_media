import { join } from "node:path";

import { expect, test, type Locator, type Page } from "@playwright/test";

const isProd = () => test.info().config.metadata.prod === true;

test.beforeEach(() => {
  test.skip(isProd(), "The preview page is a 404 on Production.");
});

// Spec 0007, AC-7 to AC-13 and AC-21: the custom YouTube player on the
// design preview page, run against a stubbed IFrame API
// (e2e/fixtures/youtube-iframe-api.js), so no test here touches YouTube.
// The seed's showreel is shown twice: inline and in dialog mode.

const stubPath = join(
  process.cwd(),
  "e2e",
  "fixtures",
  "youtube-iframe-api.js",
);
const youtubeHosts =
  /(^|\.)(youtube\.com|youtube-nocookie\.com|googlevideo\.com)$/;

interface Stub {
  duration?: number;
  readyDelay?: number;
  neverReady?: boolean;
  errorCode?: number;
  autoplayBlocked?: boolean;
  captions?: "ok" | "throw" | "silent";
  captionsPreloaded?: boolean;
  captionsShown?: boolean | string;
  trackValue?: "object" | "undefined";
  reportBeforeReady?: boolean;
  dropOnUnload?: boolean;
  tracks?: { languageCode: string }[];
}

/** The fixture's window.__ytControl, acting on the newest stub player. */
interface Control {
  report(): void;
  addModule(): void;
  showTrack(code: string | null): void;
  end(): void;
}

interface Call {
  name: string;
  args: unknown;
}

/** Serves the stub for the API script and records every YouTube request. */
async function useStub(page: Page, stub: Stub = {}) {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (youtubeHosts.test(new URL(request.url()).hostname)) {
      requests.push(request.url());
    }
  });
  await page.addInitScript((value: Stub) => {
    (window as unknown as { __ytStub: Stub }).__ytStub = value;
  }, stub);
  await page.route("https://www.youtube.com/iframe_api", (route) =>
    route.fulfill({ path: stubPath, contentType: "text/javascript" }),
  );
  return requests;
}

const calls = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __ytCalls?: Call[] }).__ytCalls ?? [],
  );

const callNames = async (page: Page) =>
  (await calls(page)).map((call) => call.name);

const control = (
  page: Page,
  method: keyof Control,
  arg: string | null = null,
) =>
  page.evaluate(
    ([name, value]) => {
      const stub = (window as unknown as { __ytControl: Control }).__ytControl;
      if (name === "showTrack") stub.showTrack(value);
      else stub[name]();
    },
    [method, arg] as const,
  );

const inline = (page: Page) => page.locator("#media-showreel-inline");
const dialogPlayer = (page: Page) => page.locator("#media-showreel-dialog");

const text = {
  en: {
    play: "Play video: [Test] Studio showreel",
    pause: "Pause",
    mute: "Mute",
    unmute: "Unmute",
    seek: "Video position",
    volume: "Volume",
    captionsOn: "Turn on captions",
    captionsOff: "Turn off captions",
    fullscreen: "Full screen",
    unavailable: "This video can't play here right now.",
    youtube: "Watch on YouTube",
    close: "Close video",
  },
  ar: {
    play: "تشغيل الفيديو: [تجربة] فيلم الاستوديو",
    pause: "إيقاف مؤقت",
    seek: "موضع الفيديو",
  },
};

// React wires the click handlers on hydration, so a press before then is
// lost. React sets its props key on the node when it hydrates.
async function hydrated(locator: Locator) {
  await expect
    .poll(() =>
      locator.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactProps")),
      ),
    )
    .toBe(true);
}

/** Opens the preview page once both players can take a press. */
async function openPreview(page: Page, edition: "en" | "ar" = "en") {
  await page.goto(`/${edition}/design`);
  for (const id of ["#media-showreel-inline", "#media-showreel-dialog"]) {
    await hydrated(page.locator(`${id} button`).first());
  }
}

async function startInline(page: Page) {
  await inline(page).scrollIntoViewIfNeeded();
  await inline(page).getByRole("button", { name: text.en.play }).click();
  await expect(
    inline(page).getByRole("button", { name: text.en.pause }),
  ).toBeFocused({ timeout: 5_000 });
}

test.describe("before play", () => {
  // covers: AC-7
  test("nothing loads from YouTube until play is pressed", async ({ page }) => {
    const requests = await useStub(page);
    await openPreview(page);
    await inline(page).scrollIntoViewIfNeeded();
    await page.waitForLoadState("load");
    await page.waitForTimeout(500);
    expect(requests).toEqual([]);

    const player = inline(page);
    await expect(
      player.getByRole("button", { name: text.en.play }),
    ).toBeVisible();
    await expect(player.locator("img")).toHaveAttribute("alt", "");
    await expect(player.locator("img")).toHaveAttribute(
      "src",
      /^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\/hqdefault\.jpg$/,
    );
    await expect(player.getByText("[Test] Studio showreel")).toBeVisible();
    await expect(player.locator("bdi")).toHaveText("2:45");
  });

  // covers: AC-7, AC-21
  test("the title, duration and a YouTube link are in the HTML", async ({
    page,
  }) => {
    const html = await (await page.request.get("/en/design")).text();
    expect(html).toContain("[Test] Studio showreel");
    expect(html).toContain("Length 2:45");
    expect(html).toMatch(
      /<noscript><a href="https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}"/,
    );
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // covers: AC-21
  test("each video offers a working link to YouTube", async ({ page }) => {
    await page.goto("/en/design");
    for (const player of [inline(page), dialogPlayer(page)]) {
      const link = player.getByRole("link", { name: text.en.youtube });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute(
        "href",
        /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/,
      );
    }
  });
});

test.describe("inline playback", () => {
  // covers: AC-8
  test("play shows the busy state, loads the API once and moves focus", async ({
    page,
  }) => {
    const requests = await useStub(page, { readyDelay: 800 });
    await openPreview(page);
    await inline(page).scrollIntoViewIfNeeded();
    const play = inline(page).getByRole("button", { name: text.en.play });
    await play.click();
    await expect(play).toHaveAttribute("aria-busy", "true");
    await expect(play).toHaveAttribute("aria-disabled", "true");
    await expect(inline(page).locator("[aria-live=polite]")).toHaveText(
      "Loading the video…",
    );
    await expect(
      inline(page).getByRole("button", { name: text.en.pause }),
    ).toBeFocused({ timeout: 5_000 });

    const created = (await calls(page)).find((call) => call.name === "new");
    expect(created?.args).toMatchObject({
      host: "https://www.youtube-nocookie.com",
      playerVars: {
        controls: 0,
        disablekb: 1,
        playsinline: 1,
        rel: 0,
        iv_load_policy: 3,
        fs: 0,
        hl: "en",
        cc_lang_pref: "en",
        origin: "http://localhost:3000",
      },
    });
    const iframe = inline(page).locator("iframe");
    await expect(iframe).toHaveAttribute("tabindex", "-1");
    await expect(iframe).toHaveAttribute("title", "[Test] Studio showreel");

    // A second player on the page reuses the same API script.
    await dialogPlayer(page)
      .getByRole("button", { name: text.en.play })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __ytPlayers: number }).__ytPlayers,
        ),
      )
      .toBe(2);
    expect(requests.filter((url) => url.endsWith("/iframe_api"))).toHaveLength(
      1,
    );
  });

  // covers: AC-8
  test("the controls drive the player", async ({ page, isMobile }) => {
    await useStub(page);
    await openPreview(page);
    await startInline(page);
    const player = inline(page);

    await player.getByRole("button", { name: text.en.pause }).click();
    await expect(
      player.getByRole("button", { name: text.en.play }),
    ).toBeVisible();
    await player.getByRole("button", { name: text.en.play }).click();

    const seek = player.getByRole("slider", { name: text.en.seek });
    await seek.focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(
        async () =>
          (await calls(page)).filter((call) => call.name === "seekTo").length,
      )
      .toBeGreaterThan(0);
    const [seconds] = (await calls(page))
      .filter((call) => call.name === "seekTo")
      .at(-1)?.args as [number, boolean];
    expect(seconds).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeLessThan(8);
    await expect(seek).toHaveAttribute("aria-valuetext", /^\d+:\d\d of 2:45$/);

    await player.getByRole("button", { name: text.en.mute }).click();
    await expect(
      player.getByRole("button", { name: text.en.unmute }),
    ).toBeVisible();
    const volume = player.getByRole("slider", { name: text.en.volume });
    if (isMobile) {
      // A coarse pointer means a phone, where the volume is the device's own.
      await expect(volume).toHaveCount(0);
    } else {
      await volume.focus();
      // Muted shows 0, so raising the volume also unmutes.
      await page.keyboard.press("ArrowRight");
      expect(await callNames(page)).toEqual(
        expect.arrayContaining(["mute", "setVolume", "unMute"]),
      );
    }

    const fullscreen = player.getByRole("button", { name: text.en.fullscreen });
    await fullscreen.click();
    await expect(fullscreen).toHaveAttribute("aria-pressed", "true");
    await page.evaluate(() => document.exitFullscreen());
    await expect(fullscreen).toHaveAttribute("aria-pressed", "false");

    for (const control of await player.getByRole("button").all()) {
      const box = await control.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(24);
      expect(box?.height).toBeGreaterThanOrEqual(24);
    }
  });

  // covers: AC-8
  test("a live stream (duration 0) hides the seek slider and times", async ({
    page,
  }) => {
    await useStub(page, { duration: 0 });
    await openPreview(page);
    await startInline(page);
    await expect(
      inline(page).getByRole("slider", { name: text.en.seek }),
    ).toHaveCount(0);
  });

  // covers: AC-12
  test("starting a second player pauses the first", async ({ page }) => {
    await useStub(page);
    await openPreview(page);
    await startInline(page);
    await dialogPlayer(page)
      .getByRole("button", { name: text.en.play })
      .click();
    await expect(
      page.getByRole("dialog").getByRole("button", { name: text.en.pause }),
    ).toBeVisible({ timeout: 5_000 });
    expect(await callNames(page)).toContain("pauseVideo");
  });

  // covers: AC-12
  test("navigating away destroys the player", async ({ page }) => {
    await useStub(page);
    await openPreview(page);
    await startInline(page);
    await page.locator('main a[href="/en"]').first().click();
    await expect(page).toHaveURL(/\/en$/);
    await expect.poll(() => callNames(page)).toContain("destroy");
  });

  // covers: AC-10
  test("shortcuts work only with focus inside the player", async ({ page }) => {
    await useStub(page);
    await openPreview(page);
    await startInline(page);
    const player = inline(page);

    await page.keyboard.press("k");
    await expect(
      player.getByRole("button", { name: text.en.play }),
    ).toBeVisible();
    await page.keyboard.press("k");
    await expect(
      player.getByRole("button", { name: text.en.pause }),
    ).toBeVisible();
    await page.keyboard.press("m");
    await expect(
      player.getByRole("button", { name: text.en.unmute }),
    ).toBeVisible();

    // A click on the video pauses it and puts focus on the player, where
    // Space plays and pauses and the arrows seek.
    const box = await player.locator("iframe").boundingBox();
    await page.mouse.click(
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (box?.y ?? 0) + (box?.height ?? 0) / 2,
    );
    await expect(
      player.getByRole("button", { name: text.en.play }),
    ).toBeVisible();
    await page.keyboard.press("Space");
    await expect(
      player.getByRole("button", { name: text.en.pause }),
    ).toBeVisible();
    await page.keyboard.press("ArrowRight");
    expect(await callNames(page)).toContain("seekTo");

    // Outside the player, the keys are the page's again.
    await page.locator("#media-title").click();
    const before = (await calls(page)).length;
    await page.keyboard.press("k");
    await page.keyboard.press("m");
    expect((await calls(page)).length).toBe(before);
  });
});

test.describe("right to left", () => {
  // covers: AC-8, AC-10
  test("in /ar the left arrow seeks forward and the fill grows from the right", async ({
    page,
  }) => {
    await useStub(page);
    await openPreview(page, "ar");
    const player = inline(page);
    await player.scrollIntoViewIfNeeded();
    await player.getByRole("button", { name: text.ar.play }).click();
    await expect(
      player.getByRole("button", { name: text.ar.pause }),
    ).toBeFocused({ timeout: 5_000 });
    await player.getByRole("button", { name: text.ar.pause }).click();

    const seek = player.getByRole("slider", { name: text.ar.seek });
    await seek.focus();
    await page.keyboard.press("ArrowLeft");
    const [forward] = (await calls(page))
      .filter((call) => call.name === "seekTo")
      .at(-1)?.args as [number];
    expect(forward).toBeGreaterThanOrEqual(5);
    await page.keyboard.press("ArrowRight");
    const [back] = (await calls(page))
      .filter((call) => call.name === "seekTo")
      .at(-1)?.args as [number];
    expect(back).toBeLessThan(forward);

    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    const track = player.locator(".bg-highlight").first();
    const trackBox = await player.locator(".bg-line").first().boundingBox();
    const fillBox = await track.boundingBox();
    // The fill starts at the inline start, which is the right edge in RTL.
    expect(Math.round((fillBox?.x ?? 0) + (fillBox?.width ?? 0))).toBe(
      Math.round((trackBox?.x ?? 0) + (trackBox?.width ?? 0)),
    );
  });
});

test.describe("captions", () => {
  const button = (scope: Locator) =>
    scope.getByRole("button", { name: /^Turn (on|off) captions$/ });
  const captionsCalls = async (page: Page, name: string) =>
    (await calls(page)).filter((call) => call.name === name);

  function recordMediaErrors(page: Page) {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && message.text().includes("[media]")) {
        errors.push(message.text());
      }
    });
    return errors;
  }

  // covers: AC-9
  test("shows once YouTube reports, then turns on and off on press", async ({
    page,
  }) => {
    await useStub(page);
    await openPreview(page);
    await startInline(page);
    const on = inline(page).getByRole("button", { name: text.en.captionsOn });
    await expect(on).toHaveAttribute("aria-pressed", "false");
    expect(await captionsCalls(page, "loadModule")).toHaveLength(0);

    await on.click();
    const off = inline(page).getByRole("button", { name: text.en.captionsOff });
    await expect(off).toHaveAttribute("aria-pressed", "true");
    expect(await captionsCalls(page, "loadModule")).toHaveLength(1);
    expect((await captionsCalls(page, "setOption")).map((c) => c.args)).toEqual(
      [["captions", "track", { languageCode: "en" }]],
    );

    await off.click();
    await expect(on).toHaveAttribute("aria-pressed", "false");
    expect(await captionsCalls(page, "unloadModule")).toHaveLength(1);
  });

  // covers: AC-9
  test("uses the first track when none is in the page language", async ({
    page,
  }) => {
    await useStub(page, {
      tracks: [{ languageCode: "fr" }, { languageCode: "de" }],
    });
    await openPreview(page);
    await startInline(page);
    await inline(page)
      .getByRole("button", { name: text.en.captionsOn })
      .click();
    await expect(
      inline(page).getByRole("button", { name: text.en.captionsOff }),
    ).toBeVisible();
    expect((await captionsCalls(page, "setOption")).at(-1)?.args).toEqual([
      "captions",
      "track",
      { languageCode: "fr" },
    ]);
  });

  // covers: AC-9
  test("starts pressed when YouTube already shows the page language", async ({
    page,
  }) => {
    await useStub(page, { captionsShown: "en" });
    await openPreview(page);
    await startInline(page);
    await expect(
      inline(page).getByRole("button", { name: text.en.captionsOff }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(await captionsCalls(page, "setOption")).toHaveLength(0);
  });

  // covers: AC-9
  test("switches a track shown in another language to the page language", async ({
    page,
  }) => {
    await useStub(page, {
      captionsShown: "ar-SA",
      tracks: [{ languageCode: "ar-SA" }, { languageCode: "en-US" }],
    });
    await openPreview(page);
    await startInline(page);
    await expect(
      inline(page).getByRole("button", { name: text.en.captionsOff }),
    ).toHaveAttribute("aria-pressed", "true");
    expect((await captionsCalls(page, "setOption")).map((c) => c.args)).toEqual(
      [["captions", "track", { languageCode: "en-US" }]],
    );
  });

  for (const [label, stub] of [
    ["YouTube never reports the module", { captionsPreloaded: false }],
    ["the tracklist is empty", { tracks: [] }],
  ] satisfies [string, Stub][]) {
    // covers: AC-9
    test(`no button, error or link when ${label}`, async ({ page }) => {
      const errors = recordMediaErrors(page);
      await useStub(page, stub);
      await openPreview(page);
      await startInline(page);
      // Give a late report time to arrive.
      await page.waitForTimeout(500);
      await expect(button(inline(page))).toHaveCount(0);
      await expect(
        inline(page).getByRole("link", { name: text.en.youtube }),
      ).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  // covers: AC-9
  test("falls back to a YouTube link when a captions call throws", async ({
    page,
  }) => {
    const errors = recordMediaErrors(page);
    await useStub(page, { captions: "throw" });
    await openPreview(page);
    await startInline(page);
    await inline(page)
      .getByRole("button", { name: text.en.captionsOn })
      .click();
    await expect(
      inline(page).getByRole("link", { name: text.en.youtube }),
    ).toBeVisible();
    await expect(button(inline(page))).toHaveCount(0);
    expect(errors.some((error) => error.includes("[media] Captions"))).toBe(
      true,
    );
  });

  // covers: AC-9
  test("falls back when a press to turn on gets no report within 3 s", async ({
    page,
  }) => {
    const errors = recordMediaErrors(page);
    await page.clock.install();
    // Shown at start, then dropped on unload, so the next press must wait
    // for a report that never comes.
    await useStub(page, {
      captionsShown: "en",
      dropOnUnload: true,
      captions: "silent",
    });
    await openPreview(page);
    await startInline(page);
    await inline(page)
      .getByRole("button", { name: text.en.captionsOff })
      .click();
    const on = inline(page).getByRole("button", { name: text.en.captionsOn });
    await expect(on).toHaveAttribute("aria-pressed", "false");
    await on.click();
    // Presses are ignored while one is pending.
    await on.click();
    expect(await captionsCalls(page, "loadModule")).toHaveLength(1);
    await page.clock.fastForward(3_500);
    await expect(
      inline(page).getByRole("link", { name: text.en.youtube }),
    ).toBeVisible();
    await expect(button(inline(page))).toHaveCount(0);
    expect(errors.some((error) => error.includes("[media] Captions"))).toBe(
      true,
    );
  });

  // covers: AC-9
  test("a repeated report changes nothing", async ({ page }) => {
    await useStub(page);
    await openPreview(page);
    await startInline(page);
    await inline(page)
      .getByRole("button", { name: text.en.captionsOn })
      .click();
    const off = inline(page).getByRole("button", { name: text.en.captionsOff });
    await expect(off).toBeVisible();
    const before = (await captionsCalls(page, "setOption")).length;
    await control(page, "report");
    await control(page, "report");
    await expect(off).toHaveAttribute("aria-pressed", "true");
    expect(await captionsCalls(page, "setOption")).toHaveLength(before);
  });

  // covers: AC-9
  test("a report fired before onReady still shows the button", async ({
    page,
  }) => {
    await useStub(page, { reportBeforeReady: true });
    await openPreview(page);
    await startInline(page);
    await expect(
      inline(page).getByRole("button", { name: text.en.captionsOn }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  // covers: AC-9
  test("a track that reads undefined starts unpressed", async ({ page }) => {
    await useStub(page, { trackValue: "undefined" });
    await openPreview(page);
    await startInline(page);
    await expect(
      inline(page).getByRole("button", { name: text.en.captionsOn }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  // covers: AC-9
  test("the button stays when YouTube drops the module on unload", async ({
    page,
  }) => {
    await useStub(page, { captionsShown: "en", dropOnUnload: true });
    await openPreview(page);
    await startInline(page);
    await inline(page)
      .getByRole("button", { name: text.en.captionsOff })
      .click();
    // Let the report without the module arrive.
    await page.waitForTimeout(300);
    const on = inline(page).getByRole("button", { name: text.en.captionsOn });
    await expect(on).toHaveAttribute("aria-pressed", "false");
    // A later press waits for the new report, then turns captions on.
    await on.click();
    await expect(
      inline(page).getByRole("button", { name: text.en.captionsOff }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  // covers: AC-9
  test("a viewer track change re-syncs without a second switch", async ({
    page,
  }) => {
    await useStub(page, { captionsShown: "en" });
    await openPreview(page);
    await startInline(page);
    const toggle = button(inline(page));
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await control(page, "showTrack", "ar");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await control(page, "showTrack", null);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(await captionsCalls(page, "setOption")).toHaveLength(0);
  });

  // covers: AC-9
  test("the state is kept when the video ends and plays again", async ({
    page,
  }) => {
    await useStub(page);
    await openPreview(page);
    await startInline(page);
    await inline(page)
      .getByRole("button", { name: text.en.captionsOn })
      .click();
    const off = inline(page).getByRole("button", { name: text.en.captionsOff });
    await expect(off).toBeVisible();
    await control(page, "end");
    await inline(page).getByRole("button", { name: text.en.play }).click();
    await expect(
      inline(page).getByRole("button", { name: text.en.pause }),
    ).toBeVisible();
    await expect(off).toHaveAttribute("aria-pressed", "true");
  });

  // covers: AC-9
  test("a reopened dialog waits for its own report", async ({ page }) => {
    await useStub(page);
    await openPreview(page);
    const play = dialogPlayer(page).getByRole("button", { name: text.en.play });
    await play.scrollIntoViewIfNeeded();
    await play.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: text.en.captionsOn }).click();
    await expect(
      dialog.getByRole("button", { name: text.en.captionsOff }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    // The next player models a video whose report has not come yet.
    await page.evaluate(() => {
      (
        window as unknown as { __ytStub: { captionsPreloaded: boolean } }
      ).__ytStub.captionsPreloaded = false;
    });
    await play.click();
    await expect(
      dialog.getByRole("button", { name: text.en.pause }),
    ).toBeVisible({ timeout: 5_000 });
    await expect(button(dialog)).toHaveCount(0);
    await control(page, "addModule");
    await expect(
      dialog.getByRole("button", { name: text.en.captionsOn }),
    ).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("dialog mode", () => {
  // covers: AC-11
  test("opens titled, ignores an outside click, closes on Escape and returns focus", async ({
    page,
  }) => {
    await useStub(page);
    await openPreview(page);
    const play = dialogPlayer(page).getByRole("button", { name: text.en.play });
    await play.scrollIntoViewIfNeeded();
    await play.click();
    const dialog = page.getByRole("dialog", { name: "[Test] Studio showreel" });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: text.en.pause }),
    ).toBeFocused({ timeout: 5_000 });

    await page.mouse.click(4, 4);
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    expect(await callNames(page)).toContain("destroy");
    await expect(play).toBeFocused();
  });

  // covers: AC-11
  test("in fullscreen, Escape leaves the dialog open", async ({ page }) => {
    await useStub(page);
    await openPreview(page);
    await dialogPlayer(page)
      .getByRole("button", { name: text.en.play })
      .click();
    const dialog = page.getByRole("dialog");
    const fullscreen = dialog.getByRole("button", { name: text.en.fullscreen });
    await fullscreen.click();
    await expect(fullscreen).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await page.evaluate(() =>
      document.fullscreenElement ? document.exitFullscreen() : undefined,
    );
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: text.en.fullscreen }),
    ).toHaveAttribute("aria-pressed", "false");
    await dialog.getByRole("button", { name: text.en.fullscreen }).focus();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  // covers: AC-11
  test("the close button destroys the player too", async ({ page }) => {
    await useStub(page);
    await openPreview(page);
    await dialogPlayer(page)
      .getByRole("button", { name: text.en.play })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: text.en.close })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await callNames(page)).toContain("destroy");
  });

  // covers: AC-11
  test("when autoplay is blocked, the play button shows again inline and in the dialog", async ({
    page,
  }) => {
    await useStub(page, { autoplayBlocked: true });
    await openPreview(page);
    await inline(page).scrollIntoViewIfNeeded();
    // The big button on the video; the bar's play control shares its name.
    const play = inline(page)
      .getByRole("button", { name: text.en.play })
      .first();
    await play.click();
    await expect(play).not.toHaveAttribute("aria-busy", "true", {
      timeout: 5_000,
    });
    await expect(play).toBeVisible();
    await play.click();
    await expect(
      inline(page).getByRole("button", { name: text.en.pause }),
    ).toBeVisible();

    await dialogPlayer(page)
      .getByRole("button", { name: text.en.play })
      .click();
    const inDialog = page
      .getByRole("dialog")
      .getByRole("button", { name: text.en.play })
      .first();
    await expect(inDialog).toBeVisible();
    await expect(inDialog).not.toHaveAttribute("aria-busy", "true", {
      timeout: 5_000,
    });
  });
});

test.describe("failure", () => {
  async function expectUnavailable(page: Page, errors: string[]) {
    const player = inline(page);
    await expect(player.getByText(text.en.unavailable)).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      player.getByRole("link", { name: text.en.youtube }),
    ).toHaveAttribute(
      "href",
      /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/,
    );
    await expect(
      player.getByRole("button", { name: text.en.play }),
    ).toHaveCount(0);
    await expect(player.locator("img")).toBeVisible();
    expect(
      errors.some((error) =>
        error.includes("[media] The video could not play"),
      ),
    ).toBe(true);
  }

  function recordErrors(page: Page) {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    return errors;
  }

  // covers: AC-13, AC-8
  test("the API script fails to load, and a later press retries", async ({
    page,
  }) => {
    const errors = recordErrors(page);
    let aborted = 0;
    await page.route("https://www.youtube.com/iframe_api", (route) => {
      if (aborted === 0) {
        aborted += 1;
        return route.abort();
      }
      return route.fulfill({ path: stubPath, contentType: "text/javascript" });
    });
    await openPreview(page);
    await inline(page).scrollIntoViewIfNeeded();
    await inline(page).getByRole("button", { name: text.en.play }).click();
    await expectUnavailable(page, errors);

    await dialogPlayer(page)
      .getByRole("button", { name: text.en.play })
      .click();
    await expect(
      page.getByRole("dialog").getByRole("button", { name: text.en.pause }),
    ).toBeVisible({ timeout: 5_000 });
  });

  // covers: AC-13
  test("onReady never fires within 10 s", async ({ page }) => {
    const errors = recordErrors(page);
    await page.clock.install();
    await useStub(page, { neverReady: true });
    await openPreview(page);
    await inline(page).scrollIntoViewIfNeeded();
    await inline(page).getByRole("button", { name: text.en.play }).click();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { __ytPlayers?: number }).__ytPlayers ?? 0,
        ),
      )
      .toBe(1);
    await page.clock.fastForward(10_500);
    await expectUnavailable(page, errors);
  });

  // covers: AC-13
  test("the player reports an error", async ({ page }) => {
    const errors = recordErrors(page);
    await useStub(page, { errorCode: 150 });
    await openPreview(page);
    await inline(page).scrollIntoViewIfNeeded();
    await inline(page).getByRole("button", { name: text.en.play }).click();
    await expectUnavailable(page, errors);
    expect(errors.some((error) => error.includes("150"))).toBe(true);
  });
});
