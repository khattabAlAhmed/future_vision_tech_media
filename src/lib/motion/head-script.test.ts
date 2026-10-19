import { describe, expect, it } from "vitest";

import { motionHeadScript } from "./head-script";
import { resolveLevel, type LevelInput } from "./level";

interface FakePage {
  attributes: Record<string, string>;
}

// Runs the script text against a fake window, the way the browser would.
function runHeadScript(
  input: LevelInput,
  cookie: string,
  options: { throws?: boolean } = {},
): FakePage {
  const attributes: Record<string, string> = {};
  const document = {
    cookie,
    documentElement: {
      setAttribute: (name: string, value: string) => {
        attributes[name] = value;
      },
    },
  };
  const navigator = {
    connection:
      input.saveData === undefined &&
      input.effectiveType === undefined &&
      input.downlink === undefined
        ? undefined
        : {
            saveData: input.saveData,
            effectiveType: input.effectiveType,
            downlink: input.downlink,
          },
    deviceMemory: input.deviceMemory,
    hardwareConcurrency: input.hardwareConcurrency,
  };
  const matchMedia = () => {
    if (options.throws) throw new Error("no matchMedia");
    return { matches: input.reducedMotion };
  };
  new Function("document", "navigator", "matchMedia", motionHeadScript)(
    document,
    navigator,
    matchMedia,
  );
  return { attributes };
}

describe("motionHeadScript", () => {
  // covers: AC-1 (at most 1.5 KB)
  it("is at most 1.5 KB", () => {
    expect(new TextEncoder().encode(motionHeadScript).length).toBeLessThan(
      1536,
    );
  });

  // covers: AC-2 (same rules as resolveLevel, one copy)
  it.each<[string, LevelInput, string]>([
    ["auto, strong", { choice: "auto", reducedMotion: false }, ""],
    [
      "auto, weak memory",
      { choice: "auto", reducedMotion: false, deviceMemory: 2 },
      "",
    ],
    [
      "auto, slow network",
      { choice: "auto", reducedMotion: false, effectiveType: "3g" },
      "",
    ],
    ["auto, reduced motion", { choice: "auto", reducedMotion: true }, ""],
    [
      "full, reduced motion",
      { choice: "full", reducedMotion: true },
      "fv_motion=full",
    ],
    [
      "light, reduced motion",
      { choice: "light", reducedMotion: true },
      "fv_motion=light",
    ],
    [
      "light, strong",
      { choice: "light", reducedMotion: false, hardwareConcurrency: 16 },
      "x=1; fv_motion=light",
    ],
  ])("gives the same level as resolveLevel for %s", (_, input, cookie) => {
    const { attributes } = runHeadScript(input, cookie);
    expect(attributes["data-motion"]).toBe(resolveLevel(input));
    expect(attributes["data-motion-ready"]).toBe("");
  });

  // covers: AC-1 (on any throw: light, and still ready)
  it("falls back to light and still marks the page ready", () => {
    const { attributes } = runHeadScript(
      { choice: "auto", reducedMotion: false },
      "",
      { throws: true },
    );
    expect(attributes).toEqual({
      "data-motion": "light",
      "data-motion-ready": "",
    });
  });
});
