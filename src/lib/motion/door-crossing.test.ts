import { describe, expect, it } from "vitest";

import {
  crossingFor,
  doorFacetMasks,
  doorOfPath,
  slugDoorsOf,
} from "./door-crossing";

const slugDoors = slugDoorsOf({
  built: [{ slug: "web" }],
  seen: [{ slug: "video" }],
});

describe("door crossings (spec 0019, AC-5)", () => {
  it("knows the door of every path without a request", () => {
    expect(doorOfPath("/ar/built", slugDoors)).toBe("built");
    expect(doorOfPath("/sa-en/seen", slugDoors)).toBe("seen");
    expect(doorOfPath("/en/services/web", slugDoors)).toBe("built");
    expect(doorOfPath("/sa/services/video?x=1", slugDoors)).toBe("seen");
    expect(doorOfPath("/en/services/unknown", slugDoors)).toBeNull();
    expect(doorOfPath("/en", slugDoors)).toBeNull();
    expect(doorOfPath("/en/work/built", slugDoors)).toBeNull();
    expect(doorOfPath("/studio/built", slugDoors)).toBeNull();
  });

  it("plays a door's crossing only when entering it from outside", () => {
    expect(crossingFor(null, "built")).toBe("built");
    expect(crossingFor("seen", "built")).toBe("built");
    expect(crossingFor("built", "seen")).toBe("seen");
    expect(crossingFor("seen", "seen")).toBeNull();
    expect(crossingFor("built", "built")).toBeNull();
    expect(crossingFor("built", null)).toBeNull();
    expect(crossingFor(null, null)).toBeNull();
  });

  it("draws one mask per V facet in the logo's viewBox", () => {
    const masks = Object.values(doorFacetMasks());
    expect(masks).toHaveLength(4);
    for (const mask of masks) {
      expect(mask).toMatch(/^url\("data:image\/svg\+xml,%3Csvg/);
      expect(decodeURIComponent(mask)).toContain("<polygon points=");
    }
  });
});
