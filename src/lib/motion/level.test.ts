import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MOTION_COOKIE,
  readChoice,
  readSignals,
  resolveLevel,
  type LevelInput,
  type MotionChoice,
} from "./level";

const strong = { reducedMotion: false } as const;

describe("resolveLevel", () => {
  // covers: AC-2, AC-4 (every row of the State transitions table)
  it.each<[MotionChoice, string, Omit<LevelInput, "choice">, string]>([
    ["auto", "reduced motion", { reducedMotion: true }, "still"],
    ["auto", "a weak signal", { ...strong, deviceMemory: 2 }, "light"],
    ["auto", "no weak signal", strong, "full"],
    ["light", "reduced motion", { reducedMotion: true }, "still"],
    ["light", "a weak signal", { ...strong, saveData: true }, "light"],
    ["light", "no weak signal", strong, "light"],
    ["full", "reduced motion", { reducedMotion: true }, "full"],
    ["full", "a weak signal", { ...strong, effectiveType: "2g" }, "full"],
    ["full", "no weak signal", strong, "full"],
  ])("%s with %s gives the right level", (choice, _, input, level) => {
    expect(resolveLevel({ choice, ...input })).toBe(level);
  });

  // covers: AC-2 (each weak signal and its threshold)
  it.each<[string, Omit<LevelInput, "choice" | "reducedMotion">, string]>([
    ["data saver", { saveData: true }, "light"],
    ["data saver off", { saveData: false }, "full"],
    ["slow 2G", { effectiveType: "slow-2g" }, "light"],
    ["2G", { effectiveType: "2g" }, "light"],
    ["3G", { effectiveType: "3g" }, "light"],
    ["4G", { effectiveType: "4g" }, "full"],
    ["a slow downlink", { downlink: 1.4 }, "light"],
    ["a 1.5 Mbps downlink", { downlink: 1.5 }, "full"],
    ["a downlink of 0 (no estimate yet)", { downlink: 0 }, "full"],
    ["4 GB of memory", { deviceMemory: 4 }, "light"],
    ["8 GB of memory", { deviceMemory: 8 }, "full"],
    ["4 cores", { hardwareConcurrency: 4 }, "light"],
    ["8 cores", { hardwareConcurrency: 8 }, "full"],
    ["no signals at all", {}, "full"],
  ])("on Auto, %s gives the right level", (_, signals, level) => {
    expect(resolveLevel({ choice: "auto", ...strong, ...signals })).toBe(level);
  });
});

describe("readChoice", () => {
  // covers: AC-3 (the cookie holds light or full; absent means Auto)
  it.each([
    ["", "auto"],
    ["fv_motion=light", "light"],
    ["fv_motion=full", "full"],
    ["a=1; fv_motion=full; b=2", "full"],
    ["fv_motion=still", "auto"],
    ["fv_motion=", "auto"],
    ["other_fv_motion=full", "auto"],
  ])("reads %j as %s", (cookie, choice) => {
    expect(readChoice(cookie)).toBe(choice);
  });

  it("reads the cookie named by MOTION_COOKIE", () => {
    expect(readChoice(`${MOTION_COOKIE}=light`)).toBe("light");
  });
});

describe("readSignals", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const stubDevice = (navigatorValue: object, reducedMotion = false) => {
    vi.stubGlobal("navigator", navigatorValue);
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" && reducedMotion,
    }));
  };

  // covers: AC-2 (every signal the rules read)
  it("reads every signal from navigator and the reduced motion query", () => {
    stubDevice(
      {
        connection: { saveData: true, effectiveType: "3g", downlink: 1.2 },
        deviceMemory: 4,
        hardwareConcurrency: 2,
      },
      true,
    );

    expect(readSignals("light")).toEqual({
      choice: "light",
      reducedMotion: true,
      saveData: true,
      effectiveType: "3g",
      downlink: 1.2,
      deviceMemory: 4,
      hardwareConcurrency: 2,
    });
  });

  // covers: AC-2 (Firefox and Safari have no navigator.connection or deviceMemory)
  it("leaves unreported signals undefined, so they count as not weak", () => {
    stubDevice({ hardwareConcurrency: 8 });

    const signals = readSignals("auto");

    expect(signals).toMatchObject({
      saveData: undefined,
      effectiveType: undefined,
      downlink: undefined,
      deviceMemory: undefined,
    });
    expect(resolveLevel(signals)).toBe("full");
  });

  // covers: AC-10 (read fresh on every call, never cached)
  it("reads the device again on every call", () => {
    stubDevice({ deviceMemory: 8, hardwareConcurrency: 8 });
    expect(resolveLevel(readSignals("auto"))).toBe("full");

    stubDevice({ deviceMemory: 2, hardwareConcurrency: 8 });

    expect(resolveLevel(readSignals("auto"))).toBe("light");
  });
});
