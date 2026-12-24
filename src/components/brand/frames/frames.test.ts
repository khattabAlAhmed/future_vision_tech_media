import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { edge } from "@/components/brand/art/geometry";
import { isAllowedAngle } from "@/components/brand/art/kit";
import {
  ProcessStrip,
  stripCenters,
  titleBudget,
} from "@/components/brand/diagrams/process-strip";

import { FacetDivider } from "@/components/ui/facet-divider";
import { Eyebrow } from "@/components/ui/heading";

import { CornerFacets, cornerPoints } from "./corner-facet";
import { cutAngle, facetClip } from "./facet-clip";
import { numberFacetPoints } from "./number-facet";
import { V_EDGE } from "./v-edge";

const angleOf = ([x1, y1]: number[], [x2, y2]: number[]) => {
  const degrees = (Math.atan2(-(y2! - y1!), x2! - x1!) * 180) / Math.PI;
  return ((degrees % 180) + 180) % 180;
};

const pointsOf = (text: string) =>
  text.split(" ").map((pair) => pair.split(",").map(Number));

const edgesAllowed = (points: number[][]) =>
  points.every((point, i) => {
    const next = points[(i + 1) % points.length]!;
    return isAllowedAngle(angleOf(point, next));
  });

describe("the facet frame", () => {
  // covers: AC-S7, AC-S8 (spec 0020.2)
  it.each([
    [4, 3],
    [16, 9],
    [4, 5],
  ])("holds the V's 35.7 degree cut at %i:%i", (width, height) => {
    const { cut, rest } = facetClip(width, height);
    expect(cutAngle(width * 100, height * 100, cut)).toBeCloseTo(edge.a, 1);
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
  // covers: AC-S6 (spec 0020.2)
  it("the number facet runs on the V's angles", () => {
    expect(edgesAllowed(pointsOf(numberFacetPoints))).toBe(true);
  });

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

describe("the process strip", () => {
  // covers: AC-S5 (spec 0020.2)
  it("runs right to left in Arabic without mirroring", () => {
    const ltr = stripCenters(4, false);
    const rtl = stripCenters(4, true);
    expect(ltr[0]).toBeLessThan(ltr[3]!);
    expect(rtl[0]).toBeGreaterThan(rtl[3]!);
    expect(rtl).toEqual(ltr.toReversed());
  });

  // covers: AC-S5 (spec 0020.2)
  it("shows the CMS titles, or only numbers when one is too long", () => {
    const short = renderToStaticMarkup(
      createElement(ProcessStrip, { titles: ["Plan", "Build", "Launch"] }),
    );
    expect(short).toContain(">Plan<");
    expect(short).toContain(">03<");
    const long = renderToStaticMarkup(
      createElement(ProcessStrip, {
        titles: ["Plan", "x".repeat(titleBudget(2) + 1)],
      }),
    );
    expect(long).not.toContain(">Plan<");
    expect(long).toContain(">02<");
  });

  // covers: AC-S5 (spec 0020.2)
  it("draws nothing for one step or more than six", () => {
    for (const count of [1, 7]) {
      const markup = renderToStaticMarkup(
        createElement(ProcessStrip, {
          titles: Array.from({ length: count }, (_, i) => `Step ${i}`),
        }),
      );
      expect(markup).toBe("");
    }
  });
});
