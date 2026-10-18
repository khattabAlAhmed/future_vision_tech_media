import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// Spec 0004: the token rules that live in source, not in a rendered page.

const globalsCss = readFileSync(
  new URL("../../app/(site)/globals.css", import.meta.url),
  "utf8",
);

const componentsDir = fileURLToPath(new URL("..", import.meta.url));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : [];
  });
}

// Primitive families from @theme (`--color-ink-950` gives `ink`).
const families = [
  ...new Set(
    [...globalsCss.matchAll(/--color-([a-z]+)-\d+:/g)].map((match) => match[1]),
  ),
];
const primitiveUtility = new RegExp(
  // Not after `-`, so a CSS variable name such as --color-coral-400 is fine.
  `(?<![\\w-])[a-z]+(?:-[a-z]+)*-(?:${families.join("|")})-\\d{2,3}\\b`,
);
const hexColor = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3}(?:[0-9a-fA-F]{2})?)?\b/;

describe("components use semantic tokens only", () => {
  const files = sourceFiles(componentsDir);

  it("finds the component sources and the primitive families", () => {
    expect(files.length).toBeGreaterThan(20);
    expect(families).toEqual(expect.arrayContaining(["ink", "amber", "coral"]));
  });

  // covers: AC-2
  it("has no hex color in any component", () => {
    const offenders = files.filter((file) =>
      hexColor.test(readFileSync(file, "utf8")),
    );
    expect(offenders).toEqual([]);
  });

  // covers: AC-2
  it("has no primitive color utility such as bg-ink-950 in any component", () => {
    const offenders = files.flatMap((file) => {
      const match = readFileSync(file, "utf8").match(primitiveUtility);
      return match ? [`${file}: ${match[0]}`] : [];
    });
    expect(offenders).toEqual([]);
  });

  it("the primitive pattern catches the utilities it is meant to", () => {
    expect(primitiveUtility.test('className="bg-ink-950"')).toBe(true);
    expect(primitiveUtility.test("hover:text-amber-400")).toBe(true);
    expect(primitiveUtility.test("bg-surface text-ink")).toBe(false);
    expect(primitiveUtility.test("var(--color-coral-400)")).toBe(false);
  });
});

describe("globals.css", () => {
  // covers: AC-2
  it("resets Tailwind's colors, fonts, sizes, radii and shadows in @theme", () => {
    for (const namespace of ["color", "font", "text", "radius", "shadow"]) {
      expect(globalsCss).toContain(`--${namespace}-*: initial;`);
    }
  });

  // covers: AC-2, AC-3
  it("is dark first with no prefers-color-scheme block", () => {
    expect(globalsCss).not.toMatch(/prefers-color-scheme/);
    expect(globalsCss).toMatch(/\[data-tone="light"\]/);
    expect(globalsCss).toMatch(/prefers-contrast:\s*more/);
  });

  // covers: AC-2, AC-5
  it("starts every font stack with a brand font, never system-ui", () => {
    const stacks = [
      ...globalsCss.matchAll(/--font-(?:display|sans)-stack:\s*([^;]+);/g),
    ].map((match) => match[1]?.trim() ?? "");
    expect(stacks.length).toBeGreaterThanOrEqual(4);
    for (const stack of stacks) expect(stack).toMatch(/^var\(--font-/);
  });

  // covers: AC-14
  it("locks the accent to amber with no data-accent switch", () => {
    expect(globalsCss).toMatch(/--accent:\s*var\(--color-amber-400\);/);
    expect(globalsCss).not.toMatch(/\[data-accent/);
    expect(globalsCss).toMatch(/--color-coral-400:/);
  });
});
