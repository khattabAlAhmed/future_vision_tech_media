import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { hasStuds, needleAngles, studPlace } from "./dial-face";
import { swingOn } from "./dial-engine";
import { keyAngle, nearestRole, pointAngle } from "./key";
import { roles } from "./machine-state";
import { dialPictures } from "./pictures";

describe.each([false, true])("the key, from the right: %s", (isRtl) => {
  // covers: AC-C4 (spec 0023.5)
  it("points at each role, and a turn ends at the nearest one", () => {
    for (const role of roles) {
      const angle = keyAngle(role, isRtl);
      for (const by of [-20, 0, 20])
        expect(nearestRole(angle + by, isRtl)).toBe(role);
    }
    // The first role is where a line of text begins.
    expect(Math.sign(keyAngle(0, isRtl))).toBe(isRtl ? 1 : -1);
  });
});

// covers: AC-C4
it("turns the key only as far as the lock lets it", () => {
  const lock = { left: 100, top: 100, width: 60, height: 60 };
  expect(pointAngle(lock, 130, 90)).toBe(0);
  expect(pointAngle(lock, 170, 90)).toBeCloseTo(45);
  expect(pointAngle(lock, 90, 90)).toBeCloseTo(-45);
  expect(pointAngle(lock, 400, 200)).toBe(64);
  expect(pointAngle(lock, 0, 200)).toBe(-64);
});

describe("the dial", () => {
  // covers: AC-C10
  it("has a stud for each of six stages, and an arc for more", () => {
    expect(hasStuds(6)).toBe(true);
    expect(hasStuds(7)).toBe(false);
    for (const stages of [1, 2, 6, 7, 12]) {
      const angles = needleAngles(stages);
      expect(angles).toHaveLength(stages);
      expect(angles).toEqual(angles.toSorted((a, b) => a - b));
      for (const angle of angles) expect(Math.abs(angle)).toBeLessThan(120);
    }
    expect(needleAngles(12).at(-1)).toBe(needleAngles(6).at(-1));
  });

  // covers: AC-C11
  it("keeps the 44 pixel targets of its studs apart on a phone", () => {
    const css = readFileSync(
      new URL("./sections.css", import.meta.url),
      "utf8",
    );
    const inCss = (pattern: RegExp) => Number(pattern.exec(css)?.[1]);
    const dial = inCss(/\.cs-dial \{\s*inline-size: (\d+)px/);
    const target = inCss(/--size: (44)px;\s*--push/);
    const push = inCss(/--size: 44px;\s*--push: (\d+)px/);
    const middles = dialPictures.dial.studs.map((stud) => {
      const { out } = studPlace(stud);
      return [
        stud[0] * dial + out["--x"] * push,
        stud[1] * dial + out["--y"] * push,
      ] as const;
    });
    middles.slice(1).forEach(([x, y], i) => {
      const [before] = [middles[i] ?? [0, 0]];
      expect(Math.hypot(x - before[0], y - before[1])).toBeGreaterThan(target);
    });
  });

  // covers: AC-C10
  it("swings to its goal and comes to rest there", () => {
    let now = { angle: -100, speed: 0 };
    let frames = 0;
    while (now.angle !== 100 || now.speed !== 0) {
      now = swingOn(now, 100, 1 / 60);
      frames += 1;
      if (frames > 240) break;
    }
    expect(now).toEqual({ angle: 100, speed: 0 });
    expect(frames).toBeLessThan(120);
    // After a pause of any length it goes on from where it was.
    expect(swingOn({ angle: 0, speed: 0 }, 90, 60).angle).toBeLessThan(90);
  });
});
