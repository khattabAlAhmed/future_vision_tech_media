import { NextRequest } from "next/server";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { locales } from "@/lib/i18n/editions";

import {
  SHARE_ART_VERSION,
  isShareKind,
  shareArtPath,
  shareKinds,
} from "./share-art";

// Spec 0020.4, AC-Y7, and spec 0021.1, AC-R14: the art share images.
vi.mock("server-only", () => ({}));
vi.mock("@/lib/i18n/current", () => ({ getEdition: vi.fn() }));
const getSiteSettings = vi.fn();
vi.mock("@/sanity/lib/site-settings", () => ({ getSiteSettings }));

process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = "proj";
process.env.NEXT_PUBLIC_SANITY_DATASET = "development";
process.env.NEXT_PUBLIC_SANITY_API_VERSION = "2026-10-01";
process.env.NEXT_PUBLIC_SANITY_STUDIO_URL = "/studio";

const { shareEmblemPath, shareMark, sharePicture } =
  await import("./share-drawing");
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
    "draws %s in %s as a light 1200 by 630 image cached for a year",
    async (kind, locale) => {
      const response = await get(kind, `?l=${locale}&v=1`);
      expect(response.status).toBe(200);
      const format = kind === "default" ? "png" : "jpeg";
      expect(response.headers.get("content-type")).toBe(`image/${format}`);
      expect(response.headers.get("cache-control")).toBe(
        "public, max-age=31536000, immutable",
      );
      const file = Buffer.from(await response.arrayBuffer());
      const meta = await sharp(file).metadata();
      expect([meta.format, meta.width, meta.height]).toEqual([
        format,
        1200,
        630,
      ]);
      // WhatsApp drops heavy previews.
      expect(file.length).toBeLessThan(300_000);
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

describe("the picture on each share image", () => {
  // covers: AC-R14 (spec 0021.1), AC-11 (spec 0020): no text, so no figure
  it("is the plain mark by default, never mirrored", () => {
    for (const dir of ["rtl", "ltr"] as const) {
      expect(shareMark(dir)).not.toContain("<text");
      expect(shareMark(dir)).not.toMatch(/scale\(-/);
    }
  });

  // covers: AC-R14 (spec 0021.1)
  it.each(["built", "seen"] as const)(
    "is the rendered emblem for %s, on the side away from the words",
    async (kind) => {
      for (const [dir, side] of [
        ["ltr", 1],
        ["rtl", -1],
      ] as const) {
        const path = shareEmblemPath(kind, dir);
        expect(path).toContain(`${kind}-emblem-share-${dir}.jpg`);
        const { data, info } = await sharp(path)
          .resize(60, 32, { fit: "fill" })
          .greyscale()
          .raw()
          .toBuffer({ resolveWithObject: true });
        // Where the light is, from -1 (left edge) to 1 (right edge).
        let sum = 0;
        let weight = 0;
        data.forEach((value, i) => {
          const light = Math.max(0, value - 40);
          sum += light * (((i % info.width) / (info.width - 1)) * 2 - 1);
          weight += light;
        });
        expect((sum / weight) * side).toBeGreaterThan(0.2);
        expect(await sharePicture(kind, dir)).toMatch(
          /^data:image\/jpeg;base64,/,
        );
      }
    },
  );
});
