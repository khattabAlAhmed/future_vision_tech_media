import { describe, expect, it } from "vitest";

import { turnSheet } from "./pictures";
import {
  emblemBox,
  restGoal,
  restState,
  settledState,
  stageLayers,
  stagePose,
  stageStyles,
  stepStage,
  turnFramePosition,
  type Box,
  type Size,
  type StageParts,
  type StageState,
} from "./pose";

const sizes: Size[] = [
  { width: 320, height: 480 },
  { width: 375, height: 812 },
  { width: 760, height: 480 },
  { width: 768, height: 1024 },
  { width: 1440, height: 832 },
  { width: 2560, height: 1440 },
];
const phone = sizes[1]!;
const desktop = sizes[4]!;

/** Roughly the real page: words on the reading side, the picture opposite. */
const partsIn = ({ width, height }: Size): StageParts => ({
  headline: {
    x: width * 0.52,
    y: height * 0.3,
    width: width * 0.44,
    height: 90,
  },
  intro: { x: width * 0.6, y: height * 0.5, width: width * 0.36, height: 100 },
  picture: { x: width * 0.05, y: 50, width: width * 0.4, height: height * 0.6 },
});
const mirrored = (parts: StageParts, width: number): StageParts => {
  const flip = (box: Box): Box => ({ ...box, x: width - box.x - box.width });
  return {
    headline: flip(parts.headline),
    intro: flip(parts.intro),
    picture: flip(parts.picture),
  };
};
const poseAt = (size: Size, state: StageState, dir: "rtl" | "ltr" = "rtl") =>
  stagePose(size, partsIn(size), dir, state);
const opened = settledState({ ...restGoal, open: 1 });

describe("the whole page", () => {
  // covers: AC-W3 (spec 0023.1)
  it.each(["rtl", "ltr"] as const)("lies flat at 0 in %s", (dir) => {
    for (const size of sizes) {
      const pose = poseAt(size, restState, dir);
      const styles = stageStyles(pose);
      expect(pose.flat).toBe(true);
      expect(pose.emblem.frame).toBe(0);
      expect(styles.rig.transform).toBe("none");
      expect(styles.emblem.transform).toBe("none");
      for (const plate of styles.plates)
        expect(plate).toEqual({ transform: "none", opacity: 1 });
    }
  });

  it("leaves 0 without a jump", () => {
    const { rig, plates } = poseAt(desktop, { ...restState, open: 0.01 });
    expect(rig.scale).toBeCloseTo(1, 2);
    expect(Math.abs(rig.yaw)).toBeLessThan(0.1);
    for (const { z } of plates) expect(Math.abs(z)).toBeLessThan(1);
  });
});

describe("a layer brought forward", () => {
  // covers: AC-W3
  it.each(sizes)("stands where every other one does at $width", (size) => {
    for (const dir of ["rtl", "ltr"] as const) {
      const places = stageLayers.map((layer, index) => {
        const pose = poseAt(
          size,
          settledState({ open: 1, tilt: 0, focus: layer }),
          dir,
        );
        const plate = pose.plates[index]!;
        expect(plate.opacity).toBe(1);
        return { rig: pose.rig, x: plate.x + 0, z: plate.z + 0 };
      });
      for (const place of places) {
        expect(place.x).toBeCloseTo(0);
        expect(place.z).toBeCloseTo(0);
        expect(place.rig).toEqual(places[0]!.rig);
      }
    }
  });

  it("sends the layers in front of it out of the way, and only those", () => {
    const { plates, rods, wires } = poseAt(
      desktop,
      settledState({ open: 1, tilt: 0, focus: "dashboard" }),
    );
    expect(plates.map((plate) => plate.x > desktop.width)).toEqual([
      true,
      true,
      false,
      false,
    ]);
    // The bars would cross the chosen layer.
    for (const bar of [...rods, ...wires]) expect(bar.opacity).toBe(0);
  });
});

describe("the two directions", () => {
  // covers: AC-W3
  it("are mirror pictures of each other", () => {
    const states: StageState[] = [
      opened,
      { open: 0.4, tilt: 0.1, focus: [0, 0, 0, 0] },
      { open: 1, tilt: 0, focus: [0, 0.6, 0.2, 0] },
    ];
    for (const size of [phone, desktop])
      for (const state of states) {
        const parts = partsIn(size);
        const rtl = stagePose(size, parts, "rtl", state);
        const ltr = stagePose(size, mirrored(parts, size.width), "ltr", state);
        const flip = (x: number) => size.width - x;

        expect(ltr.rig.x).toBeCloseTo(-rtl.rig.x);
        expect(ltr.rig.yaw).toBeCloseTo(-rtl.rig.yaw);
        expect(ltr.rig.pitch).toBe(rtl.rig.pitch);
        expect(ltr.rig.scale).toBe(rtl.rig.scale);
        expect(ltr.emblem.yaw).toBeCloseTo(-rtl.emblem.yaw);
        expect(ltr.emblem.frame).toBe(rtl.emblem.frame);
        ltr.plates.forEach((plate, i) => {
          expect(plate.x).toBeCloseTo(-rtl.plates[i]!.x);
          expect(plate.z).toBe(rtl.plates[i]!.z);
        });
        ltr.wires.forEach((wire, i) =>
          expect(wire.x).toBeCloseTo(flip(rtl.wires[i]!.x)),
        );
        // A mirror swaps the left rods with the right ones.
        [1, 0, 3, 2].forEach((other, i) =>
          expect(ltr.rods[i]!.x).toBeCloseTo(flip(rtl.rods[other]!.x)),
        );
      }
  });
});

describe("every size", () => {
  const numbersIn = (value: unknown): number[] =>
    typeof value === "number"
      ? [value]
      : typeof value === "object" && value !== null
        ? Object.values(value).flatMap(numbersIn)
        : [];

  // covers: AC-W15
  it("gives real numbers from 320 by 480 to 2560 by 1440", () => {
    const wrong: string[] = [];
    for (let width = 320; width <= 2560; width += 320)
      for (let height = 480; height <= 1440; height += 240)
        for (const dir of ["rtl", "ltr"] as const)
          for (const open of [0, 0.001, 0.5, 1])
            for (const focus of [null, ...stageLayers]) {
              const state = {
                ...settledState({ open, tilt: 0, focus }),
                tilt: 0.15,
              };
              const pose = poseAt({ width, height }, state, dir);
              const { scale } = pose.rig;
              const good =
                numbersIn(pose).every(Number.isFinite) &&
                scale > 0 &&
                scale <= 1 &&
                pose.emblem.frame < turnSheet.frames &&
                !/NaN|Infinity|\de-/.test(JSON.stringify(stageStyles(pose)));
              if (!good)
                wrong.push(`${width}x${height} ${dir} ${open} ${focus}`);
            }
    expect(wrong).toEqual([]);
  });

  it("keeps the opened page inside the stage", () => {
    for (const size of [phone, desktop])
      expect(poseAt(size, opened).rig.scale).toBeLessThan(0.52);
  });
});

describe("the V", () => {
  it("stands over the middle of the picture", () => {
    const picture = { x: 100, y: 40, width: 500, height: 600 };
    const box = emblemBox(picture);
    expect(box.width).toBe(box.height);
    expect(box.x + box.width / 2).toBeCloseTo(350);
    expect(box.y + box.height / 2).toBeCloseTo(340);
  });

  // covers: AC-W4
  it("turns through the whole sheet, one frame after another", () => {
    const frames = Array.from(
      { length: 201 },
      (_, i) => poseAt(desktop, { ...restState, open: i / 200 }).emblem.frame,
    );
    expect(frames[0]).toBe(0);
    expect(frames.at(-1)).toBe(turnSheet.frames - 1);
    expect(new Set(frames).size).toBe(turnSheet.frames);
    expect(frames).toEqual(frames.toSorted((a, b) => a - b));
  });

  it("finds a frame in the sheet", () => {
    expect(turnFramePosition(0)).toBe("0% 0%");
    expect(turnFramePosition(5)).toBe("100% 0%");
    expect(turnFramePosition(6)).toBe("0% 33.333%");
    expect(turnFramePosition(21)).toBe("60% 100%");
  });
});

describe("the way there", () => {
  const goal = { open: 1, tilt: 0.1, focus: "design" } as const;
  const run = (elapsed: number) => {
    let state = restState;
    for (let time = elapsed; time < 10_000; time += elapsed) {
      const step = stepStage(state, goal, elapsed);
      ({ state } = step);
      if (step.done) return { state, time };
    }
    throw new Error("It never arrived");
  };

  it("arrives exactly and then stops", () => {
    expect(run(16.7).state).toEqual({
      open: 1,
      tilt: 0.1,
      focus: [0, 1, 0, 0],
    });
  });

  it("takes as long on a slow screen as on a fast one", () => {
    const fast = run(8.35).time;
    const slow = run(33.4).time;
    expect(Math.abs(fast - slow)).toBeLessThan(70);
  });

  it("does not leap after a long pause", () => {
    expect(stepStage(restState, goal, 60_000).state.open).toBeLessThan(0.6);
  });

  it("follows the pointer only while the page is open", () => {
    const closing = { open: 0, tilt: 0.1, focus: null };
    const { state } = stepStage({ ...opened, tilt: 0.1 }, closing, 16.7);
    expect(state.tilt).toBeLessThan(0.1);
    expect(settledState(goal).tilt).toBe(0);
  });
});
