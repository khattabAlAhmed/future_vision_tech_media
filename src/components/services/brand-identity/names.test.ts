import { describe, expect, it } from "vitest";

import { board, sharedCircle, startOf } from "./letters-engine";
import { circle, nameIn, printThickness, thickness } from "./names";

const locales = ["ar", "en"] as const;
const steps = Array.from(
  { length: 19 },
  (_, i) => thickness.min + ((thickness.max - thickness.min) * i) / 18,
);

describe.each([...steps, printThickness])("the two names at %s", (stroke) => {
  const [ar, en] = [nameIn.ar(stroke), nameIn.en(stroke)];

  // covers: AC-B7 (spec 0023.6)
  it("share one circle, two times in each word", () => {
    const { r } = circle;
    for (const { circles, shared, lines } of [ar, en]) {
      expect(circles).toHaveLength(2);
      const nearest = Math.min(...circles.map((x) => Math.abs(x - shared)));
      expect(nearest).toBeCloseTo(0, 9);
      // Each is drawn with the same two arcs, standing on the baseline.
      expect(lines.match(/A\.5 \.5 0 1 1/g)).toHaveLength(4);
    }
    expect(circle.y + r).toBe(0);
  });

  // covers: AC-B7
  it("have one height and stand on one baseline", () => {
    expect(ar.tallTo).toBe(en.tallTo);
    // The lam goes on along the line, and the l ends flat on its lower edge.
    expect(ar.tallFrom).toBe(0);
    expect(en.tallFrom).toBeCloseTo(stroke / 2, 3);
    expect(ar.stroke).toBe(en.stroke);
  });

  // covers: AC-B7
  it("fit on their part of the board", () => {
    for (const locale of locales) {
      const name = nameIn[locale](stroke);
      const left = startOf(locale, stroke) + name.left;
      expect(left).toBeGreaterThan(0);
      expect(left + name.width).toBeLessThan(board[locale]);
      expect(name.tallTo).toBeGreaterThan(board.top);
      const { x, y } = sharedCircle(locale, stroke);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(board[locale]);
      expect(y).toBe(circle.y);
    }
  });
});
