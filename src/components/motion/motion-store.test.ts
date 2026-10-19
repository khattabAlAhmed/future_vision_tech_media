import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The store keeps its listeners and last snapshot at module level, so each
// test loads a fresh copy against a fake page: an <html> element, a cookie
// jar that honors `Max-Age=0`, and the device signals.

interface FakePage {
  attributes: Map<string, string>;
  /** Every string written to `document.cookie`, in order. */
  cookieWrites: string[];
  setCookie: (value: string) => void;
  frames: (() => void)[];
  protocol: string;
  reducedMotion: boolean;
  deviceMemory: number | undefined;
}

function installPage(): FakePage {
  const jar = new Map<string, string>();
  const page: FakePage = {
    attributes: new Map(),
    cookieWrites: [],
    setCookie: (value) => {
      const [pair = "", ...attributes] = value.split(/;\s*/);
      const [name = "", content = ""] = pair.split("=");
      if (attributes.some((attribute) => attribute === "Max-Age=0")) {
        jar.delete(name);
      } else {
        jar.set(name, content);
      }
    },
    frames: [],
    protocol: "http:",
    reducedMotion: false,
    deviceMemory: 8,
  };
  vi.stubGlobal("document", {
    get cookie() {
      return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
    },
    set cookie(value: string) {
      page.cookieWrites.push(value);
      page.setCookie(value);
    },
    documentElement: {
      getAttribute: (name: string) => page.attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) =>
        page.attributes.set(name, value),
    },
  });
  vi.stubGlobal("location", {
    get protocol() {
      return page.protocol;
    },
  });
  vi.stubGlobal("navigator", {
    get deviceMemory() {
      return page.deviceMemory;
    },
    hardwareConcurrency: 8,
  });
  vi.stubGlobal("matchMedia", () => ({ matches: page.reducedMotion }));
  vi.stubGlobal("requestAnimationFrame", (callback: () => void) => {
    page.frames.push(callback);
    return page.frames.length;
  });
  return page;
}

const loadStore = () => import("./motion-store");

let page: FakePage;

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  page = installPage();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Paints the pending frame, then runs the timeout it queued. */
function paintFrame() {
  for (const frame of page.frames.splice(0)) frame();
  vi.runAllTimers();
}

describe("getMotionState", () => {
  // covers: AC-1 (no attribute reads as light), AC-12
  it("reads light and Auto from a page the head script never touched", async () => {
    const { getMotionState } = await loadStore();

    expect(getMotionState()).toEqual({ level: "light", choice: "auto" });
  });

  it("reads an unknown data-motion value as light", async () => {
    page.attributes.set("data-motion", "fast");
    const { getMotionState } = await loadStore();

    expect(getMotionState().level).toBe("light");
  });

  it("reads the level from data-motion and the choice from the cookie", async () => {
    page.attributes.set("data-motion", "still");
    page.setCookie("fv_motion=light");
    const { getMotionState } = await loadStore();

    expect(getMotionState()).toEqual({ level: "still", choice: "light" });
  });

  it("returns the same object while nothing changed, so React does not loop", async () => {
    page.attributes.set("data-motion", "full");
    const { getMotionState } = await loadStore();

    expect(getMotionState()).toBe(getMotionState());
  });

  it("returns a new object once the level changes", async () => {
    page.attributes.set("data-motion", "full");
    const { getMotionState } = await loadStore();
    const before = getMotionState();

    page.attributes.set("data-motion", "light");

    expect(getMotionState()).not.toBe(before);
    expect(getMotionState().level).toBe("light");
  });
});

describe("applyLevel", () => {
  // covers: AC-1 (only the head script and MotionRuntime write these)
  it("sets data-motion and data-motion-ready on <html>", async () => {
    const { applyLevel } = await loadStore();

    applyLevel("full");

    expect(page.attributes.get("data-motion")).toBe("full");
    expect(page.attributes.get("data-motion-ready")).toBe("");
  });

  it("tells every subscriber, and stops telling one that unsubscribed", async () => {
    const { applyLevel, subscribeMotion } = await loadStore();
    const kept = vi.fn();
    const dropped = vi.fn();
    subscribeMotion(kept);
    const unsubscribe = subscribeMotion(dropped);

    unsubscribe();
    applyLevel("still");

    expect(kept).toHaveBeenCalledOnce();
    expect(dropped).not.toHaveBeenCalled();
  });
});

describe("resolveNow", () => {
  // covers: AC-10 (signals are read fresh on every call, never cached)
  it("reads the signals again on every call", async () => {
    const { resolveNow } = await loadStore();
    expect(resolveNow("auto")).toBe("full");

    page.deviceMemory = 2;

    expect(resolveNow("auto")).toBe("light");
  });

  it("uses the saved cookie when no choice is passed", async () => {
    page.reducedMotion = true;
    page.setCookie("fv_motion=full");
    const { resolveNow } = await loadStore();

    expect(resolveNow()).toBe("full");
  });
});

describe("setMotionChoice", () => {
  // covers: AC-3 (cookie attributes, Auto deletes it)
  it.each([
    ["light", "fv_motion=light; Max-Age=31536000; Path=/; SameSite=Lax"],
    ["full", "fv_motion=full; Max-Age=31536000; Path=/; SameSite=Lax"],
    ["auto", "fv_motion=; Max-Age=0; Path=/; SameSite=Lax"],
  ] as const)(
    "saves %s for one year on Path=/ with SameSite=Lax over http",
    async (choice, written) => {
      const { setMotionChoice } = await loadStore();

      setMotionChoice(choice);

      expect(page.cookieWrites).toEqual([written]);
    },
  );

  it("adds Secure only over https", async () => {
    page.protocol = "https:";
    const { setMotionChoice } = await loadStore();

    setMotionChoice("full");
    setMotionChoice("auto");

    expect(page.cookieWrites).toEqual([
      "fv_motion=full; Max-Age=31536000; Path=/; SameSite=Lax; Secure",
      "fv_motion=; Max-Age=0; Path=/; SameSite=Lax; Secure",
    ]);
  });

  it("deletes a saved choice when Auto is picked", async () => {
    const { getMotionState, setMotionChoice } = await loadStore();
    setMotionChoice("light");

    setMotionChoice("auto");

    expect(document.cookie).toBe("");
    expect(getMotionState().choice).toBe("auto");
  });

  // covers: AC-4 (applies at once with no reload), AC-11 (the tap stays quick)
  it("shows the new choice at once and changes the level after the next frame", async () => {
    page.attributes.set("data-motion", "full");
    const { getMotionState, setMotionChoice, subscribeMotion } =
      await loadStore();
    const listener = vi.fn();
    subscribeMotion(listener);

    setMotionChoice("light");

    expect(listener).toHaveBeenCalledOnce();
    expect(getMotionState()).toEqual({ level: "full", choice: "light" });

    paintFrame();

    expect(getMotionState()).toEqual({ level: "light", choice: "light" });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  // covers: AC-4 (Full beats reduced motion; Light with reduced motion is still)
  it.each([
    ["full", "full"],
    ["light", "still"],
    ["auto", "still"],
  ] as const)("with reduced motion on, %s gives %s", async (choice, level) => {
    page.reducedMotion = true;
    const { getMotionState, setMotionChoice } = await loadStore();

    setMotionChoice(choice);
    paintFrame();

    expect(getMotionState().level).toBe(level);
  });

  it("resolves Auto from the device signals once the cookie is gone", async () => {
    page.deviceMemory = 4;
    page.setCookie("fv_motion=full");
    const { getMotionState, setMotionChoice } = await loadStore();

    setMotionChoice("auto");
    paintFrame();

    expect(getMotionState()).toEqual({ level: "light", choice: "auto" });
  });
});
