import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FacetDivider } from "@/components/ui/facet-divider";
import { Eyebrow } from "@/components/ui/heading";

import { CornerFacets, cornerPoints } from "./corner-facet";
import { cutAngle, facetClip } from "./facet-clip";
import { V_EDGE, vEdgeAngles } from "./v-edge";

describe("the facet frame", () => {
  // covers: AC-S7, AC-S8 (spec 0020.2)
  it.each([
    [4, 3],
    [16, 9],
    [4, 5],
  ])("holds the V's 35.7 degree cut at %i:%i", (width, height) => {
    const { cut, rest } = facetClip(width, height);
    expect(cutAngle(width * 100, height * 100, cut)).toBeCloseTo(V_EDGE, 1);
    expect(rest.split(",")).toHaveLength(cut.split(",").length);
  });

  // covers: AC-S8 (spec 0020.2)
  it("never cuts more than its corners", () => {
    const { cut } = facetClip(16, 9, 0.05);
    const numbers = [...cut.matchAll(/([\d.]+)%/g)].map((m) => Number(m[1]));
    expect(numbers.every((n) => n <= 10 || n >= 90)).toBe(true);
  });
});

describe("the small facets", () => {
  // covers: AC-I9 (spec 0021.2)
  it("folds one corner per door along the V's edge, lit and in shade", () => {
    const markup = renderToStaticMarkup(
      createElement(CornerFacets, { sides: ["built", "seen"] }),
    );
    expect(markup).toContain("corner-facet-built");
    expect(markup).toContain("corner-facet-seen");
    expect(markup).not.toMatch(/stroke/);
    expect(markup.match(/corner-facet-lit/g)).toHaveLength(2);
    for (const side of ["built", "seen"] as const) {
      const [corner, end, start] = cornerPoints(side, "shade");
      const [, flap] = cornerPoints(side, "lit");
      const slope = Math.abs((end![1] - start![1]) / (end![0] - start![0]));
      expect((Math.atan(slope) * 180) / Math.PI).toBeCloseTo(V_EDGE, 0);
      // The flap is the corner itself, turned over: as far from both ends.
      for (const tip of [start!, end!]) {
        const far = (p: readonly number[]) =>
          Math.hypot(p[0]! - tip[0], p[1]! - tip[1]);
        expect(far(flap!)).toBeCloseTo(far(corner!), 0);
      }
    }
  });

  // covers: AC-I9 (spec 0021.2)
  it("steps the divider over a solid facet at the V's edge", () => {
    const markup = renderToStaticMarkup(createElement(FacetDivider));
    expect(markup).not.toMatch(/stroke/);
    const [, height, x] = /d="M0 (\d+)L([\d.]+) 0/.exec(markup) ?? [];
    expect((Math.atan2(Number(height), Number(x)) * 180) / Math.PI).toBeCloseTo(
      V_EDGE,
      1,
    );
    expect(markup.match(/<path /g)).toHaveLength(2);
    expect(V_EDGE).toBeCloseTo(35.7, 1);
  });

  // covers: AC-I9 (spec 0021.2)
  it("sets the same solid facet beside an eyebrow, hidden from readers", () => {
    const markup = renderToStaticMarkup(
      createElement(Eyebrow, null, "Request a quote"),
    );
    expect(markup).not.toMatch(/stroke|rotate/);
    expect(markup.match(/<path /g)).toHaveLength(2);
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain("rtl:-scale-x-100");
  });
});

describe("the V's edges", () => {
  // The logo's own angles: every cut and fold on the site follows the first.
  it("are the ones the logo has", () => {
    expect(vEdgeAngles.map((angle) => Number(angle.toFixed(1)))).toEqual([
      35.7, 42.9, 39.5,
    ]);
  });
});
