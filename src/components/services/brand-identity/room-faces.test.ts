import { describe, expect, it } from "vitest";

import { firstIdentity } from "./glass";
import { roomViews, type Corners } from "./pictures";
import {
  faceNames,
  flatten,
  mirrored,
  places,
  printKey,
  ratiosOf,
  sheet,
} from "./room-faces";

/** What the program on the graphics chip does with the matrix. */
function laid(matrix: readonly number[], x: number, y: number) {
  const row = (i: number) =>
    (matrix[i] ?? NaN) * x +
    (matrix[i + 3] ?? NaN) * y +
    (matrix[i + 6] ?? NaN);
  return { u: row(0) / row(2), v: row(1) / row(2), side: Math.sign(row(2)) };
}
const flat = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

describe.each(["wide", "phone"] as const)(
  "the prints in the %s room",
  (name) => {
    const view = roomViews[name];

    // covers: AC-B3 (spec 0023.6)
    it.each(faceNames)(
      "lie on their face from corner to corner: %s",
      (face) => {
        for (const corners of [view[face], mirrored(view[face])])
          corners.forEach(([x, y], i) => {
            const { u, v, side } = laid(flatten(corners), x, y);
            expect(u).toBeCloseTo(flat[i]?.[0] ?? NaN, 6);
            expect(v).toBeCloseTo(flat[i]?.[1] ?? NaN, 6);
            // The program takes what has the wrong sign for the back of the room.
            expect(side).toBe(1);
          });
      },
    );

    it("keep their reading order when the room is turned round", () => {
      const [[left], [right]] = mirrored(view.sign);
      expect(left).toBeLessThan(right);
      const twice: Corners = mirrored(mirrored(view.sign));
      twice.forEach(([x], i) =>
        expect(x).toBeCloseTo(view.sign[i]?.[0] ?? NaN),
      );
    });

    it("have a true shape", () => {
      for (const ratio of Object.values(ratiosOf(view)))
        expect(ratio).toBeGreaterThan(0.2);
    });
  },
);

describe("the sheet of prints", () => {
  it("has a gap between every two of them", () => {
    const list = Object.values(places);
    for (const [i, one] of list.entries()) {
      expect(one.x + one.width).toBeLessThanOrEqual(sheet.width);
      expect(one.y + one.height).toBeLessThanOrEqual(sheet.height);
      for (const other of list.slice(i + 1)) {
        const across =
          Math.max(one.x, other.x) -
          Math.min(one.x + one.width, other.x + other.width);
        const down =
          Math.max(one.y, other.y) -
          Math.min(one.y + one.height, other.y + other.height);
        expect(Math.max(across, down)).toBeGreaterThanOrEqual(16);
      }
    }
  });

  // covers: AC-B2
  it("draws a face again only when something on it changed", () => {
    const next = { ...firstIdentity, b: "leaf" } as const;
    const changed = faceNames.filter(
      (face) => printKey(face, next) !== printKey(face, firstIdentity),
    );
    // The side of the box is only in the first colour.
    expect(changed).toEqual(["boxFront", "card", "sign"]);
    const shape = { ...firstIdentity, shape: "flower" } as const;
    for (const face of faceNames)
      expect(printKey(face, shape)).not.toBe(printKey(face, firstIdentity));
  });
});
