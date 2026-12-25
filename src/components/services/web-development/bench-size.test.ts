import { describe, expect, it } from "vitest";

import { placeOf, sizeAt, widthAt, type Bench } from "./bench-size";
import { sampleSizes } from "./sample-parts";

// Inside the page's column at 1440, 1024, 768 and 600, then two phones.
const benches: Bench[] = [
  { full: 1328, isNarrow: false },
  { full: 950, isNarrow: false },
  { full: 700, isNarrow: false },
  { full: 541, isNarrow: false },
  { full: 390, isNarrow: true },
  { full: 360, isNarrow: true },
];

describe.each(benches)("on a bench of $full pixels", (bench) => {
  // covers: AC-W7 (spec 0023.1)
  it("each button's place gives the size that the button names", () => {
    for (const size of sampleSizes) {
      const place = placeOf(size, bench);
      expect(place).toBeGreaterThanOrEqual(0);
      expect(place).toBeLessThanOrEqual(1);
      expect(sizeAt(place, bench)).toBe(size);
    }
    expect(widthAt(placeOf("tablet", bench), bench)).toBeCloseTo(740);
  });

  it("grows all the way, from the phone to the computer", () => {
    const steps = Array.from({ length: 101 }, (_, step) => step / 100);
    const widths = steps.map((step) => widthAt(step, bench));
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect([...new Set(steps.map((step) => sizeAt(step, bench)))]).toEqual([
      ...sampleSizes,
    ]);
  });
});

it("stands on a phone at the phone's own width", () => {
  expect(widthAt(0, { full: 390, isNarrow: true })).toBe(390);
});
