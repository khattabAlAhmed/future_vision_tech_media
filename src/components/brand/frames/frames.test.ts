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

import { CornerFacets } from "./corner-facet";
import { cutAngle, facetClip } from "./facet-clip";
import { numberFacetPoints } from "./number-facet";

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

  // covers: AC-S8 (spec 0020.2)
  it("draws one corner facet per door, on the V's angles", () => {
    const markup = renderToStaticMarkup(
      createElement(CornerFacets, { sides: ["built", "seen"] }),
    );
    expect(markup).toContain("corner-facet-built");
    expect(markup).toContain("corner-facet-seen");
    for (const [, points] of markup.matchAll(/points="([^"]+)"/g)) {
      expect(edgesAllowed(pointsOf(points!))).toBe(true);
    }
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
