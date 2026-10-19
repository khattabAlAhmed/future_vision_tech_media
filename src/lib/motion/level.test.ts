import { describe, expect, it } from "vitest";

import {
  MOTION_COOKIE,
  readChoice,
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
