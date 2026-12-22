import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { locales } from "@/lib/i18n/editions";

import {
  SHARE_ART_VERSION,
  isShareKind,
  shareArtPath,
  shareKinds,
} from "./share-art";

// Spec 0020.4, AC-Y7: the art share images and their route.
vi.mock("server-only", () => ({}));
vi.mock("@/lib/i18n/current", () => ({ getEdition: vi.fn() }));
const getSiteSettings = vi.fn();
vi.mock("@/sanity/lib/site-settings", () => ({ getSiteSettings }));

process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = "proj";
process.env.NEXT_PUBLIC_SANITY_DATASET = "development";
process.env.NEXT_PUBLIC_SANITY_API_VERSION = "2026-10-01";
process.env.NEXT_PUBLIC_SANITY_STUDIO_URL = "/studio";

const { shareDrawing } = await import("./share-drawing");
const { GET } = await import("@/app/api/share/[kind]/route");

const brands = {
  ar: "فيوتشر فيجن | تقنية وإعلام",
  en: "Future Vision | Tech & Media",
};
// Satori loads its own layout engine from a data: URI; anything else would be
// a font fetched from Google.
const realFetch = globalThis.fetch;
const outside = vi.fn();
const guardedFetch: typeof fetch = (input, init) => {
  if (!String(input).startsWith("data:")) outside(String(input));
  return realFetch(input, init);
};

const get = (kind: string, query: string) =>
  GET(new NextRequest(`http://localhost:3000/api/share/${kind}${query}`), {
    params: Promise.resolve({ kind }),
  });

beforeEach(() => {
  getSiteSettings.mockImplementation((locale: keyof typeof brands) =>
    Promise.resolve({ brandShort: brands[locale] }),
  );
  vi.stubGlobal("fetch", guardedFetch);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("shareArtPath", () => {
  // covers: AC-Y7
  it("names the kind, the language and the version", () => {
    expect(shareArtPath("built", "ar")).toBe(
      `/api/share/built?l=ar&v=${SHARE_ART_VERSION}`,
    );
    expect(Number.isInteger(SHARE_ART_VERSION)).toBe(true);
  });

  it("knows only its three kinds", () => {
    expect(shareKinds).toEqual(["default", "built", "seen"]);
    for (const value of ["Built", "toString", "", null]) {
      expect(isShareKind(value)).toBe(false);
    }
  });
});

describe("GET /api/share/[kind]", () => {
  // covers: AC-Y7
  it.each([
    ["nope", "?l=ar"],
    ["__proto__", "?l=ar"],
    ["built", "?l=fr"],
    ["built", "?l=AR"],
    ["built", ""],
  ])("answers 404 for %s%s, before any read", async (kind, query) => {
    expect((await get(kind, query)).status).toBe(404);
    expect(getSiteSettings).not.toHaveBeenCalled();
  });

  // covers: AC-Y7
  it.each(shareKinds.flatMap((kind) => locales.map((l) => [kind, l] as const)))(
    "draws %s in %s as a 1200 by 630 PNG cached for a year",
    async (kind, locale) => {
      const response = await get(kind, `?l=${locale}&v=1`);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
      expect(response.headers.get("cache-control")).toBe(
        "public, max-age=31536000, immutable",
      );
      const png = Buffer.from(await response.arrayBuffer());
      expect(png.toString("latin1", 1, 4)).toBe("PNG");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
      // Every glyph is in the committed fonts: nothing is fetched.
      expect(outside).not.toHaveBeenCalled();
    },
    30_000,
  );

  it("never caches a failure", async () => {
    getSiteSettings.mockResolvedValue(null);
    const response = await get("built", "?l=ar");
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});

describe("shareDrawing", () => {
  // covers: AC-Y7, AC-11 (spec 0020): no text, so no figure, in the art
  it.each(shareKinds)("%s is art only, never mirrored", (kind) => {
    for (const dir of ["rtl", "ltr"] as const) {
      const svg = shareDrawing(kind, dir);
      expect(svg).not.toContain("<text");
      expect(svg).not.toMatch(/scale\(-/);
    }
  });
});
