import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  boardOf,
  edgesOf,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { BuiltEmblem, emblemLabels, shapes } from "./built-emblem";

// The Built emblem's labels (spec 0020.2, AC-S1) sit on clear ground: no
// line, facet, ring or other label runs through one. The grid is the paper.

interface Box {
  name: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// Plex Mono at 17 units: every character is 0.6em wide.
const CHARACTER = 10.2;

const boxes: Box[] = emblemLabels().map(({ text, x, y, anchor }) => {
  const width = text.length * CHARACTER;
  const left =
    anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
  return { name: text, left, right: left + width, top: y - 13, bottom: y + 4 };
});

const inside = (box: Box, [x, y]: ArtPoint, gap = 0) =>
  x > box.left - gap &&
  x < box.right + gap &&
  y > box.top - gap &&
  y < box.bottom + gap;

/** Points along every stroke a shape draws, at most one unit apart. */
function strokePoints(shape: ArtShape): ArtPoint[] {
  const straight = shape.polys.flatMap(edgesOf).flatMap(([a, b]) => {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
    return Array.from({ length: steps + 1 }, (_, i): ArtPoint => [
      a[0] + ((b[0] - a[0]) * i) / steps,
      a[1] + ((b[1] - a[1]) * i) / steps,
    ]);
  });
  const round = [
    ...(shape.circles ?? []).map((c) => ({ ...c, from: 0, to: 360 })),
    ...(shape.arcs ?? []),
  ].flatMap(({ cx, cy, r, from, to }) => {
    const steps = Math.ceil(((to - from) / 180) * Math.PI * r);
    return Array.from({ length: steps + 1 }, (_, i): ArtPoint => {
      const t = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
      return [cx + r * Math.cos(t), cy - r * Math.sin(t)];
    });
  });
  return [...straight, ...round];
}

/** Whether a point is on a filled triangle. */
function onFacet(shape: ArtShape, [x, y]: ArtPoint): boolean {
  const [a, b, c] = shape.polys[0]?.points ?? [];
  if (shape.kind !== "facet" || !a || !b || !c) return false;
  const side = (p: ArtPoint, q: ArtPoint) =>
    (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) > 0;
  return side(a, b) === side(b, c) && side(b, c) === side(c, a);
}

const drawn = shapes().filter((shape) => shape.part !== "grid");

describe("the Built emblem's labels", () => {
  // covers: AC-S1 (spec 0020.2)
  it.each(boxes.map((box) => [box.name, box] as const))(
    "%s has clear ground around it, inside the board",
    (_, box) => {
      const { width, height } = boardOf("hero");
      expect(box.left).toBeGreaterThanOrEqual(8);
      expect(box.right).toBeLessThanOrEqual(width - 8);
      expect(box.top).toBeGreaterThanOrEqual(8);
      expect(box.bottom).toBeLessThanOrEqual(height - 8);

      const corners: ArtPoint[] = [
        [box.left, box.top],
        [box.right, box.top],
        [box.left, box.bottom],
        [box.right, box.bottom],
      ];
      const crossing = drawn
        .filter(
          (shape) =>
            strokePoints(shape).some((point) => inside(box, point, 2)) ||
            corners.some((point) => onFacet(shape, point)),
        )
        .map((shape) => shape.part ?? shape.kind);
      expect(crossing).toEqual([]);

      const touching = boxes.filter(
        (other) =>
          other !== box &&
          other.left < box.right + 6 &&
          other.right > box.left - 6 &&
          other.top < box.bottom + 4 &&
          other.bottom > box.top - 4,
      );
      expect(touching.map((other) => other.name)).toEqual([]);
    },
  );

  it("hides the leaders with the labels, and leaves them out without text", () => {
    const leaders = (html: string) =>
      html.match(/data-part="label-leader"/g)?.length ?? 0;
    const html = renderToStaticMarkup(createElement(BuiltEmblem));
    expect(leaders(html)).toBe(4);
    expect(html).toMatch(/<g class="art-label"><g[^>]*label-leader/);
    expect(
      leaders(
        renderToStaticMarkup(createElement(BuiltEmblem, { small: true })),
      ),
    ).toBe(0);
    expect(
      shapes({ leaders: false }).some((s) => s.part === "label-leader"),
    ).toBe(false);
  });
});
