import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Spec 0007, AC-8. A hand made `window` and `document` (no DOM library): the
// loader appends one script and resolves when YouTube calls back.

interface FakeScript {
  src: string;
  async: boolean;
  onerror: (() => void) | null;
  remove: () => void;
}

function setup() {
  const scripts: FakeScript[] = [];
  const win: Record<string, unknown> = {};
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", {
    createElement: () => {
      const script: FakeScript = {
        src: "",
        async: false,
        onerror: null,
        remove: () => scripts.splice(scripts.indexOf(script), 1),
      };
      return script;
    },
    head: { append: (script: FakeScript) => scripts.push(script) },
  });
  return { scripts, win };
}

class FakePlayer {}

describe("loadYouTubeApi", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  // covers: AC-8
  it("appends the API script once for every caller", async () => {
    const { scripts, win } = setup();
    const { loadYouTubeApi, youTubeApiUrl } = await import("./youtube-api");
    const first = loadYouTubeApi();
    const second = loadYouTubeApi();
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.src).toBe(youTubeApiUrl);

    win.YT = { Player: FakePlayer };
    (win.onYouTubeIframeAPIReady as () => void)();
    await expect(first).resolves.toMatchObject({ Player: FakePlayer });
    await expect(second).resolves.toMatchObject({ Player: FakePlayer });
    await expect(loadYouTubeApi()).resolves.toMatchObject({
      Player: FakePlayer,
    });
    expect(scripts).toHaveLength(1);
  });

  // covers: AC-8, AC-13
  it("rejects when the script fails, and a later call tries again", async () => {
    const { scripts } = setup();
    const { loadYouTubeApi } = await import("./youtube-api");
    const first = loadYouTubeApi();
    scripts[0]?.onerror?.();
    await expect(first).rejects.toThrow(/failed to load/);
    expect(scripts).toHaveLength(0);

    void loadYouTubeApi().catch(() => {});
    expect(scripts).toHaveLength(1);
  });

  it("keeps an earlier ready callback working", async () => {
    const { win } = setup();
    const earlier = vi.fn();
    win.onYouTubeIframeAPIReady = earlier;
    const { loadYouTubeApi } = await import("./youtube-api");
    const ready = loadYouTubeApi();
    win.YT = { Player: FakePlayer };
    (win.onYouTubeIframeAPIReady as () => void)();
    await ready;
    expect(earlier).toHaveBeenCalledOnce();
  });
});

describe("isIos", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)", "iPhone", 5, true],
    ["iPad as a Mac", "Mozilla/5.0 (Macintosh)", "MacIntel", 5, true],
    ["a Mac", "Mozilla/5.0 (Macintosh)", "MacIntel", 0, false],
    ["Android", "Mozilla/5.0 (Linux; Android 14)", "Linux armv8l", 5, false],
  ])("%s", async (_name, userAgent, platform, maxTouchPoints, expected) => {
    vi.stubGlobal("navigator", { userAgent, platform, maxTouchPoints });
    const { isIos } = await import("./youtube-api");
    expect(isIos()).toBe(expected);
  });
});
