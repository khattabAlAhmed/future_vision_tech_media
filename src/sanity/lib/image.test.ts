import { describe, expect, it, vi } from "vitest";

import { ratioValue, type MediaRatio } from "@/lib/media/ratio";

import { maxImageWidth, sanityImageSrc } from "./image";

vi.mock("@/sanity/env", () => ({
  projectId: "p1",
  dataset: "development",
  offlineApiHost: undefined,
}));

// Spec 0007, AC-2.

const image = (ref: string) => ({
  asset: { _ref: ref },
  hotspot: null,
  crop: null,
});

function size(url: string | null) {
  const query = new URL(url ?? "").searchParams;
  return { w: Number(query.get("w")), h: Number(query.get("h")) };
}

describe("sanityImageSrc", () => {
  // covers: AC-2
  it("crops to the ratio at the asset's own width", () => {
    for (const ratio of Object.keys(ratioValue) as MediaRatio[]) {
      const src = sanityImageSrc(image("image-abc-1800x1200-jpg"), ratio);
      expect(size(src)).toEqual({
        w: 1800,
        h: Math.round(1800 / ratioValue[ratio]),
      });
      expect(src).toContain("fit=crop");
      expect(src).toContain("auto=format");
    }
  });

  // covers: AC-2
  it("caps the width at 2560 and never exceeds the asset", () => {
    expect(
      size(sanityImageSrc(image("image-abc-4000x3000-jpg"), "4/3")).w,
    ).toBe(maxImageWidth);
    expect(
      size(sanityImageSrc(image("image-abc-1200x900-png"), "16/9")).w,
    ).toBe(1200);
  });

  // covers: AC-2
  it("gives null with no asset or an unreadable asset id", () => {
    expect(sanityImageSrc(null, "16/9")).toBeNull();
    expect(sanityImageSrc({ asset: null }, "16/9")).toBeNull();
    expect(sanityImageSrc(image("image-placeholder"), "16/9")).toBeNull();
  });
});
