import { describe, expect, it } from "vitest";

import { ratioValue, type MediaRatio } from "@/lib/media/ratio";

import sanityImageLoader from "./image-loader";

// Spec 0007, AC-1.

const base = (w: number, h: number, extra = "") =>
  `https://cdn.sanity.io/images/p1/development/abc-2400x1350.jpg?${extra}w=${w}&h=${h}&fit=crop&auto=format`;

function params(url: string) {
  return new URL(url).searchParams;
}

describe("sanityImageLoader", () => {
  // covers: AC-1
  it("scales the height with the width for every ratio", () => {
    for (const ratio of Object.keys(ratioValue) as MediaRatio[]) {
      const baseHeight = Math.round(2400 / ratioValue[ratio]);
      const out = params(
        sanityImageLoader({ src: base(2400, baseHeight), width: 828 }),
      );
      expect(out.get("w")).toBe("828");
      expect(out.get("h")).toBe(String(Math.round((828 * baseHeight) / 2400)));
    }
  });

  // covers: AC-1
  it("sets quality 75 and auto format, and keeps the crop and fit", () => {
    const out = params(
      sanityImageLoader({
        src: base(2400, 1350, "rect=0,100,2400,1350&"),
        width: 640,
        quality: 90,
      }),
    );
    expect(out.get("q")).toBe("75");
    expect(out.get("auto")).toBe("format");
    expect(out.get("rect")).toBe("0,100,2400,1350");
    expect(out.get("fit")).toBe("crop");
  });

  // covers: AC-1
  it("never asks for more than the base width", () => {
    const out = params(
      sanityImageLoader({ src: base(1200, 675), width: 2560 }),
    );
    expect(out.get("w")).toBe("1200");
    expect(out.get("h")).toBe("675");
  });

  // covers: AC-1
  it("returns any other source unchanged, with nothing appended", () => {
    const thumb = "https://i.ytimg.com/vi/5csiSezmW4w/hqdefault.jpg";
    expect(sanityImageLoader({ src: thumb, width: 640 })).toBe(thumb);
    expect(sanityImageLoader({ src: "/logo.png", width: 640 })).toBe(
      "/logo.png",
    );
  });
});
