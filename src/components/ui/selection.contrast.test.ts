import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { mixHex } from "@/lib/brand/colors";

import { contrastRatio, resolveTokens } from "./resolve-tokens";

// Selected text (spec 0020.4, AC-Y8): full ink over the tint, on the page
// ground and on a raised surface, at 4.5:1 or better in both themes.
const css = readFileSync(
  new URL("../../app/(site)/globals.css", import.meta.url),
  "utf8",
);
const tints = [
  ...css.matchAll(
    /--selection:\s*color-mix\(\s*in srgb,\s*var\(--color-([\w-]+)\) (\d+)%,\s*transparent\s*\)/g,
  ),
].map(([, name = "", percent]) => ({
  name,
  hex: new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`).exec(css)?.[1] ?? "",
  amount: Number(percent) / 100,
}));

describe("::selection", () => {
  // covers: AC-Y8 (spec 0020.4)
  it("is set once, turquoise at 35% on dark and teal at 20% on light", () => {
    expect(css.match(/::selection\s*\{/g)).toHaveLength(1);
    expect(tints.map(({ name, amount }) => [name, amount])).toEqual([
      ["turquoise-400", 0.35],
      ["teal-700", 0.2],
    ]);
  });

  // covers: AC-Y8 (spec 0020.4)
  it.each(["dark", "light"] as const)("keeps %s text readable", (block) => {
    const tint = tints[block === "dark" ? 0 : 1]!;
    const tokens = resolveTokens(css, block);
    for (const ground of [tokens.surface, tokens["surface-raised"]]) {
      const under = mixHex(ground, tint.hex, tint.amount);
      expect(contrastRatio(tokens.ink, under)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
