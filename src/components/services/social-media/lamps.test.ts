import { describe, expect, it } from "vitest";

import {
  cueLamp,
  flameOf,
  monthCues,
  newLamps,
  stepLamps,
  type Flame,
  type Way,
} from "./lamps";
import { postOn } from "./month-state";
import { dayCount, firstMonths, type Month } from "./plan";

const flames = (month: Month): (Flame | null)[] =>
  Array.from({ length: dayCount }, (_, i) => {
    const post = postOn(month, i + 1);
    return post && flameOf(post);
  });
const [launch, ramadan] = [
  flames(firstMonths.launch),
  flames(firstMonths.ramadan),
];
const none = launch.map(() => null);

/** The lamps after a month came on, some milliseconds later. */
function lampsAfter(
  way: Way,
  pace: "full" | "light" | "still",
  time: number,
  from = none as readonly (Flame | null)[],
) {
  const lamps = newLamps();
  monthCues(from, ramadan, way, pace).forEach((cues, i) =>
    cueLamp(lamps[i]!, cues, 0),
  );
  let isBusy = true;
  for (let now = 0; now <= time; now += 16)
    isBusy = stepLamps(lamps, now, 0.016, pace !== "full");
  return { lamps, isBusy };
}

describe("the lamps of the house", () => {
  // covers: AC-H2
  it.each(["swift", "night", "dawn"] as const)(
    "%s ends with the new month, and then stops drawing",
    (way) => {
      const { lamps, isBusy } = lampsAfter(way, "full", 6000, launch);
      expect(isBusy).toBe(false);
      lamps.forEach((lamp, i) =>
        expect(lamp.glow > 0.01).toBe(ramadan[i] !== null),
      );
    },
  );

  // covers: AC-H2
  it("changes the month in under two and a half seconds", () => {
    expect(lampsAfter("night", "full", 2500, launch).isBusy).toBe(false);
  });

  // covers: AC-H8
  it("is there at once at `still`", () => {
    const { lamps, isBusy } = lampsAfter("night", "still", 0, launch);
    expect(isBusy).toBe(false);
    lamps.forEach((lamp, i) =>
      expect(lamp.glow).toBe(ramadan[i]?.strength ?? 0),
    );
  });
});
