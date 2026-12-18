import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  bezierPoints,
  doorCssVariables,
  motionCssVariables,
  motionTokens,
} from "./tokens";

// Spec 0005, AC-13: tokens.ts and the CSS variables in globals.css hold the
// same motion values. Easings are compared with spaces removed.

const globalsCss = readFileSync(
  new URL("../../app/(site)/globals.css", import.meta.url),
  "utf8",
);

const normalize = (value: string) => value.replace(/\s/g, "");

function cssValue(name: string): string | undefined {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(globalsCss);
  return match?.[1];
}

describe("motion tokens", () => {
  // covers: AC-13
  it.each(Object.entries(motionCssVariables))(
    "%s in globals.css matches tokens.ts",
    (name, value) => {
      const css = cssValue(name);
      expect(css, `${name} is missing from globals.css`).toBeDefined();
      expect(normalize(css ?? "")).toBe(normalize(value));
    },
  );

  it("has a CSS variable for every token but the Lenis lerp", () => {
    const declared = [
      ...globalsCss.matchAll(/(--motion-(?!dir)[a-z-]+):/g),
    ].map((match) => match[1]);
    expect(new Set(declared)).toEqual(new Set(Object.keys(motionCssVariables)));
  });

  it("keeps durations in milliseconds", () => {
    expect(motionTokens.duration).toEqual({
      fast: 200,
      page: 320,
      reveal: 700,
      headline: 900,
    });
  });

  // covers: AC-2 (spec 0019)
  it.each(["built", "seen"] as const)(
    "the %s door's --door-* variables match tokens.ts",
    (door) => {
      const block = [
        ...globalsCss.matchAll(/\[data-door="(\w+)"\]\s*\{([^}]*)\}/g),
      ].find((match) => match[1] === door && match[2]?.includes("--door-"));
      expect(block, `no --door-* block for ${door}`).toBeDefined();
      const body = block?.[2] ?? "";
      const declared = Object.fromEntries(
        [...body.matchAll(/(--door-[a-z-]+):\s*([^;]+);/g)].map((m) => [
          m[1],
          normalize(m[2] ?? ""),
        ]),
      );
      const expected = Object.fromEntries(
        Object.entries(doorCssVariables(door)).map(([k, v]) => [
          k,
          normalize(v),
        ]),
      );
      expect(declared).toEqual(expected);
    },
  );

  // covers: AC-5 (spec 0019)
  it.each(["built", "seen"] as const)(
    "the %s door crossing repeats the door's tokens",
    (door) => {
      const block = new RegExp(
        `::view-transition-new\\(\\.fv-door-${door}\\)\\s*\\{([^}]*)\\}`,
      ).exec(globalsCss);
      expect(block, `no crossing block for ${door}`).not.toBeNull();
      const declared = Object.fromEntries(
        [
          ...(block?.[1] ?? "").matchAll(
            /(--door-(?:duration|ease|stagger)[a-z-]*):\s*([^;]+);/g,
          ),
        ].map((m) => [m[1], normalize(m[2] ?? "")]),
      );
      const expected = Object.fromEntries(
        Object.entries(doorCssVariables(door)).map(([k, v]) => [
          k,
          normalize(v),
        ]),
      );
      expect(declared).toEqual(expected);
    },
  );

  it("keeps Built quicker than Seen", () => {
    const { built, seen } = motionTokens.door;
    expect(built.duration.base).toBe(320);
    expect(seen.duration.draw).toBe(2400);
    expect(built.duration.draw).toBeLessThan(seen.duration.draw);
  });

  it("reads the four numbers of an easing for GSAP", () => {
    expect(bezierPoints(motionTokens.ease.out)).toBe("0.22,1,0.36,1");
    expect(bezierPoints("cubic-bezier( 0.65, 0, 0.35, 1 )")).toBe(
      "0.65,0,0.35,1",
    );
    expect(() => bezierPoints("ease-out")).toThrow(/cubic-bezier/);
  });
});
