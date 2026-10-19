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
  // Ten from spec 0002, plus the two redirects from spec 0006 (AC-14).
  it("holds the twelve documents the verify steps expect", () => {
    expect(docs).toHaveLength(12);
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(12);
  });

  // covers: AC-18
  it("links only to documents that are in the seed", () => {
    const ids = new Set(docs.map((doc) => doc._id));
    const broken = docs
      .flatMap((doc) => refsIn(doc))
      .filter((ref) => !ref.startsWith("image-") && !ids.has(ref));
    expect(broken).toEqual([]);
  });

  // covers: AC-14 (spec 0006)
  it("seeds one redirect after the language and one exact old address", () => {
    const redirects = docs
      .filter((doc) => doc._type === "redirect")
      .map(({ from, exact, to, permanent }) => ({
        from,
        exact,
        to,
        permanent,
      }));
    expect(redirects).toEqual([
      { from: "/old-home", exact: false, to: "/", permanent: true },
      { from: "/about-us", exact: true, to: "/ar", permanent: true },
    ]);
  });

  // Sanity hides ids with a dot from anonymous reads, and the site reads
  // published content without a token, so a redirect id has no dot.
  it("gives the redirects ids the public site can read", () => {
    const ids = docs
      .filter((doc) => doc._type === "redirect")
      .map((doc) => doc._id);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id).not.toContain(".");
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
