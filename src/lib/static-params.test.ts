import { describe, expect, it } from "vitest";

import { slugPattern } from "@/sanity/schemaTypes/shared/fields";

import { noneSlug, slugParams } from "./static-params";

describe("slugParams", () => {
  // covers: AC-3 (spec 0008)
  it("lists every slug, in order", () => {
    expect(slugParams(["web", "video"])).toEqual([
      { slug: "web" },
      { slug: "video" },
    ]);
  });

  // covers: AC-3 (spec 0008)
  it("is never empty: no slug gives the sentinel", () => {
    expect(slugParams([])).toEqual([{ slug: "_none" }]);
    expect(slugParams([null, ""])).toEqual([{ slug: "_none" }]);
  });

  // covers: AC-3 (spec 0008)
  it("uses a sentinel the slug rule never allows", () => {
    expect(slugPattern.test(noneSlug)).toBe(false);
  });
});
