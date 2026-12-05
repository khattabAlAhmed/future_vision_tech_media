import { readFileSync, statSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseYouTubeId } from "@/lib/media/youtube";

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
  // Ten from spec 0002, the two redirects from spec 0006 (AC-14), the
  // Saudi only service and the renamed service redirect from spec 0008, and
  // a visible sector, a media case study and a hidden one from spec 0013.
  it("holds the seventeen documents the verify steps expect", () => {
    expect(docs).toHaveLength(17);
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(17);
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
      {
        from: "/services/test-old-web",
        exact: false,
        to: "/services/test-web-development",
        permanent: true,
      },
    ]);
  });

  // Sanity hides ids with a dot from anonymous reads, and the site reads
  // published content without a token, so no seed id has a dot.
  it("gives every document an id the public site can read", () => {
    for (const doc of docs) expect(doc._id).not.toContain(".");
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

// Spec 0007, AC-18: real assets for the blur, the no warning case and the clip.
describe("seed media", () => {
  const raw = readFileSync(new URL("./seed.ndjson", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as Record<string, unknown>);
  const settings = raw.find((doc) => doc._id === "siteSettings") as {
    heroClip?: {
      mp4?: { _sanityAsset?: string };
      poster?: { image?: { _sanityAsset?: string }; decorative?: boolean };
    };
    showreel?: { url?: string; title?: { ar?: string; en?: string } };
  };
  const bytes = (name: string) =>
    statSync(new URL(`./assets/${name}`, import.meta.url)).size;

  // covers: AC-18
  it("commits a small silent clip and a wide image", () => {
    expect(bytes("placeholder-clip.mp4")).toBeLessThan(150 * 1024);
    expect(bytes("placeholder-wide.jpg")).toBeLessThan(300 * 1024);
  });

  // covers: AC-18
  it("sets the hero clip with the wide image as a decorative poster", () => {
    expect(settings.heroClip?.mp4?._sanityAsset).toBe(
      "file@file://./assets/placeholder-clip.mp4",
    );
    expect(settings.heroClip?.poster?.image?._sanityAsset).toBe(
      "image@file://./assets/placeholder-wide.jpg",
    );
    expect(settings.heroClip?.poster?.decorative).toBe(true);
  });

  // covers: AC-18
  it("uses the wide image as the portal work cover", () => {
    const portal = raw.find((doc) => doc._id === "seed-work-portal");
    expect(JSON.stringify(portal)).toContain("placeholder-wide.jpg");
  });

  // covers: AC-18
  it("sets a showreel with a readable URL and test titles", () => {
    expect(parseYouTubeId(settings.showreel?.url)).not.toBeNull();
    expect(settings.showreel?.title?.en).toMatch(/^\[Test\]/);
    expect(settings.showreel?.title?.ar).toMatch(/^\[تجربة\]/);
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
