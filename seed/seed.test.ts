import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { loadSeed } from "./load-seed";

// Spec 0002, AC-18. The seed is the fixed test set `/check verify` runs against.

function refsIn(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(refsIn);
  if (typeof value !== "object" || value === null) return [];
  const own =
    "_ref" in value && typeof value._ref === "string" ? [value._ref] : [];
  return [...own, ...Object.values(value).flatMap(refsIn)];
}

describe("seed set", () => {
  const docs = loadSeed();

  // covers: AC-18
  it("holds the ten documents verify.md expects", () => {
    expect(docs).toHaveLength(10);
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(10);
  });

  // covers: AC-18
  it("links only to documents that are in the seed", () => {
    const ids = new Set(docs.map((doc) => doc._id));
    const broken = docs
      .flatMap((doc) => refsIn(doc))
      .filter((ref) => !ref.startsWith("image-") && !ids.has(ref));
    expect(broken).toEqual([]);
  });

  it("keeps site settings on its fixed id", () => {
    const settings = docs.filter((doc) => doc._type === "siteSettings");
    expect(settings.map((doc) => doc._id)).toEqual(["siteSettings"]);
  });

  it("marks every listed item as test content in both languages", () => {
    const titled = docs.filter((doc) => doc._type !== "siteSettings");
    for (const doc of titled) {
      const text = JSON.stringify(doc);
      expect(text).toContain("[Test]");
      expect(text).toContain("[تجربة]");
    }
  });
});

describe("seed script", () => {
  const pkg = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  ) as { scripts: Record<string, string> };

  // covers: AC-18
  it("always targets the development dataset, written as a literal", () => {
    const seed = pkg.scripts.seed ?? "";
    expect(seed).toContain("--dataset development");
    expect(seed).not.toMatch(/\$|%/);
    expect(seed).not.toMatch(/production/);
  });
});
