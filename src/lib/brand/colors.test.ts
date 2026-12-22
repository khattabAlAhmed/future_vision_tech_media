import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { themeColors } from "@/lib/theme/theme";

import { brandHex, mixHex } from "./colors";

const css = readFileSync(
  new URL("../../app/(site)/globals.css", import.meta.url),
  "utf8",
);

describe("the literal brand colours", () => {
  // covers: AC-Y6, AC-Y7 (spec 0020.4)
  it.each(Object.entries(brandHex))(
    "%s equals its primitive in globals.css",
    (name, hex) => {
      const value = new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`, "i");
      expect(value.exec(css)?.[1]?.toLowerCase()).toBe(hex);
    },
  );

  it("agrees with the browser chrome colours", () => {
    expect(themeColors.dark.toLowerCase()).toBe(brandHex["ink-950"]);
    expect(themeColors.light.toLowerCase()).toBe(brandHex["paper-50"]);
  });

  it("mixes like color-mix() in sRGB", () => {
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixHex("#0e1f21", "#5ec6d0", 0)).toBe("#0e1f21");
  });
});
