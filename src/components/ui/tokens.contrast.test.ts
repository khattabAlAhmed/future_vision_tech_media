import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { contrastRatio, resolveTokens, tokenBlocks } from "./resolve-tokens";
import {
  alternateAccent,
  contrastPairs,
  type ContrastPair,
} from "./tokens.contrast";

const accents = { locked: {}, alternate: alternateAccent };

const globalsCss = readFileSync(
  new URL("../../app/(site)/globals.css", import.meta.url),
  "utf8",
);

function failing(css: string, pairs: ContrastPair[]) {
  return Object.entries(accents).flatMap(([accent, overrides]) =>
    pairs
      .map((pair) => {
        const tokens = resolveTokens(css, pair.block, overrides);
        const ratio = contrastRatio(tokens[pair.fg], tokens[pair.bg]);
        return { ...pair, accent, ratio: Number(ratio.toFixed(2)) };
      })
      .filter((pair) => pair.ratio < pair.min),
  );
}

describe("contrastRatio", () => {
  it("measures black on white as 21 and a color on itself as 1", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#5EC6D0", "#5EC6D0")).toBe(1);
  });

  it("matches the ratios in the spec", () => {
    expect(contrastRatio("#F5F3EF", "#0E1F21")).toBeCloseTo(15.32, 1);
    expect(contrastRatio("#8FA3A1", "#0E1F21")).toBeCloseTo(6.41, 1);
    expect(contrastRatio("#5EC6D0", "#F5F3EF")).toBeCloseTo(1.81, 1);
  });
});

describe("resolveTokens on globals.css", () => {
  // covers: AC-3 (spec 0004)
  it("resolves every token in every block", () => {
    for (const block of tokenBlocks) {
      expect(() => resolveTokens(globalsCss, block)).not.toThrow();
    }
  });

  it("is dark first and remaps the light tone and the Seen door", () => {
    expect(resolveTokens(globalsCss, "dark").surface).toBe("#0E1F21");
    expect(resolveTokens(globalsCss, "light").surface).toBe("#F5F3EF");
    expect(resolveTokens(globalsCss, "dark").highlight).toBe("#5EC6D0");
    expect(resolveTokens(globalsCss, "light").highlight).toBe("#1F5C5A");
    expect(resolveTokens(globalsCss, "seen-dark").highlight).toBe("#F2A541");
    expect(
      resolveTokens(globalsCss, "seen-dark", alternateAccent).highlight,
    ).toBe("#FF7A59");
    expect(resolveTokens(globalsCss, "seen-light").highlight).toBe("#0E1F21");
  });

  // covers: AC-1 (spec 0019)
  it("gives a Seen page coral and leaves shared Seen sections amber", () => {
    expect(resolveTokens(globalsCss, "world-seen-dark").accent).toBe("#FF7A59");
    expect(resolveTokens(globalsCss, "world-seen-dark").highlight).toBe(
      "#FF7A59",
    );
    expect(resolveTokens(globalsCss, "world-seen-light").highlight).toBe(
      "#0E1F21",
    );
    expect(resolveTokens(globalsCss, "seen-dark").accent).toBe("#F2A541");
  });

  // covers: AC-I5 (spec 0021.2)
  it("gives icons amber, and coral on a Seen page, darker on paper", () => {
    const accent = (block: Parameters<typeof resolveTokens>[1]) =>
      resolveTokens(globalsCss, block)["icon-accent"];
    expect(accent("dark")).toBe("#F2A541");
    expect(accent("light")).toBe("#B5670B");
    expect(accent("world-seen-dark")).toBe("#FF7A59");
    expect(accent("world-seen-light")).toBe("#C84A2C");
    // Shared pages use Seen sections too, and stay amber.
    expect(accent("seen-dark")).toBe("#F2A541");
    expect(accent("seen-light")).toBe("#B5670B");
  });

  it("uses the stronger shades under prefers-contrast: more", () => {
    expect(resolveTokens(globalsCss, "dark-more")["ink-muted"]).toBe("#B4C3C1");
    expect(resolveTokens(globalsCss, "light-more").line).toBe("#4D5F5E");
  });
});

describe("contrastPairs", () => {
  // covers: AC-4 (spec 0004)
  it("all meet WCAG 2.2 AA on the real globals.css, for both accents", () => {
    expect(resolveTokens(globalsCss, "dark").accent).toBe("#F2A541");
    expect(resolveTokens(globalsCss, "dark", alternateAccent).accent).toBe(
      "#FF7A59",
    );
    expect(failing(globalsCss, contrastPairs)).toEqual([]);
  });

  it("reports a pair that drops below its threshold", () => {
    const weakened = globalsCss.replace(
      "--ink-muted: var(--color-slate-500);",
      "--ink-muted: #5B7371;",
    );
    const failures = failing(weakened, contrastPairs);
    expect(failures.length).toBeGreaterThan(0);
    expect(
      failures.every(
        (pair) => pair.fg === "ink-muted" && pair.block === "dark",
      ),
    ).toBe(true);
  });
});

describe("resolveTokens on fixture CSS", () => {
  const fixture = `
    @theme { --color-a: #111111; --color-b: #EEEEEE; }
    :root { --surface: var(--color-a); --surface-raised: #222222; --ink: var(--color-b);
      --ink-muted: #999999; --line: #777777; --line-subtle: #333333; --link: #00FFFF;
      --focus: #00FFFF; --accent: #FFAA00; --on-accent: #111111; --highlight: #00FFFF;
      --danger: #FF8888; --drawing-line: #00FFFF; --drawing-face: #005555;
      --drawing-label: #00FFFF; --iris-ring: #00FFFF; --letterbox: #000000;
      --art-line: var(--drawing-line); --art-note: #FFAA00;
      --icon-accent: #FFAA00; }
    [data-tone="light"] { --surface: var(--color-b); --ink: var(--color-a); }
    @media (prefers-contrast: more) { :root { --ink-muted: #CCCCCC; } }
  `;

  it("follows var() into @theme and applies blocks in order", () => {
    expect(resolveTokens(fixture, "dark").surface).toBe("#111111");
    expect(resolveTokens(fixture, "light").surface).toBe("#EEEEEE");
    expect(resolveTokens(fixture, "dark")["ink-muted"]).toBe("#999999");
    expect(resolveTokens(fixture, "dark-more")["ink-muted"]).toBe("#CCCCCC");
  });

  it("throws when a token has no hex value", () => {
    const broken = fixture.replace("--danger: #FF8888;", "");
    expect(() => resolveTokens(broken, "dark")).toThrow(/--danger/);
  });
});
