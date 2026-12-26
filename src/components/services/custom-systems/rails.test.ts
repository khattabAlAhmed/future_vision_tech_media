import { describe, expect, it } from "vitest";

import type { Box, Point } from "../shared/pictures";
import { bayOrder, partNames } from "./machine-state";
import { machinePictures } from "./pictures";
import { lengthOf, waysTo } from "./rails";

const button: Point = [0.14, 0.85];
const slack = 0.003;

const cases = (["wide", "tall"] as const).flatMap((size) =>
  [false, true].map((isRtl) => ({ size, isRtl })),
);

describe.each(cases)("the light on the $size machine", ({ size, isRtl }) => {
  const machine = machinePictures[size];
  const high = machine.avif.height / machine.avif.width;
  const map = {
    machine,
    button: (isRtl ? [1 - button[0], button[1]] : button) as Point,
    isRtl,
  };
  const start: Point = [map.button[0], map.button[1] * high];
  const boxes = [...machine.bays, machine.strip].map(
    ([left, top, right, bottom]): Box => [
      isRtl ? 1 - right : left,
      top * high,
      isRtl ? 1 - left : right,
      bottom * high,
    ],
  );
  const isIn = ([left, top, right, bottom]: Box, [x, y]: Point) =>
    x > left - slack &&
    x < right + slack &&
    y > top - slack &&
    y < bottom + slack;
  const rails = machine.rails.map(([a, b]): Box => {
    const [x0, x1] = [a[0], b[0]].toSorted((one, two) => one - two);
    const [y0, y1] = [a[1], b[1]].toSorted((one, two) => one - two);
    return [x0 ?? 0, (y0 ?? 0) * high, x1 ?? 0, (y1 ?? 0) * high];
  });

  // covers: AC-C3 (spec 0023.5)
  it("goes to each part in turn and stays on the rails", () => {
    for (let bits = 1; bits < 2 ** partNames.length; bits++) {
      const parts = partNames.filter((_, i) => bits & (1 << i));
      const stops = parts.map((part) => bayOrder.indexOf(part));
      const ways = waysTo(stops, map);
      expect(ways).toHaveLength(parts.length);
      ways.forEach((way, i) => {
        const [first, last] = [way[0], way.at(-1)];
        const box = boxes[stops[i] ?? 0];
        expect(first).toEqual(i === 0 ? start : ways[i - 1]?.at(-1));
        expect(box && last && isIn(box, last)).toBe(true);
        way.slice(1).forEach((to, leg) => {
          // From the button it goes straight to the nearest rail.
          if (i === 0 && leg === 0) return;
          const from = way[leg] ?? to;
          const between = [0.25, 0.5, 0.75].map((t): Point => [
            from[0] + (to[0] - from[0]) * t,
            from[1] + (to[1] - from[1]) * t,
          ]);
          for (const point of between)
            expect([...rails, ...boxes].some((area) => isIn(area, point))).toBe(
              true,
            );
        });
      });
    }
  });

  // covers: AC-C3
  it("takes the short way", () => {
    const [toNext] = waysTo([0, 1], map).slice(1);
    expect(lengthOf(toNext ?? [])).toBeLessThan(0.65);
    expect(waysTo([], map)).toEqual([]);
  });
});
