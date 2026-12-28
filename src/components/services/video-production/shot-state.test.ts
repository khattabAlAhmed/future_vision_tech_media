import { describe, expect, it } from "vitest";

import { kelvin } from "./light";
import { isOnRail, roundPlan, unwind } from "./plan-hand";
import { planPictures } from "./pictures";
import {
  lampRange,
  mostTakes,
  newShot,
  placeOf,
  shotReducer,
  type Directed,
  type ShotAction,
} from "./shot-state";

const after = (...actions: ShotAction[]): Directed =>
  actions.reduce(shotReducer, newShot);

describe("the shot", () => {
  // covers: AC-V2 (spec 0023.7)
  it("says what the last change did", () => {
    expect(newShot.said).toBe("start");
    const said = (action: ShotAction) => after(action).said;
    expect(said({ type: "lamp", deg: 0 })).toBe("back");
    expect(said({ type: "lamp", deg: -40 })).toBe("corner");
    expect(said({ type: "lamp", deg: 90 })).toBe("side");
    expect(said({ type: "lamp", deg: 140 })).toBe("front");
    expect(said({ type: "kelvin", kelvin: 3000 })).toBe("warm");
    expect(said({ type: "kelvin", kelvin: 6000 })).toBe("cool");
    expect(said({ type: "lens", lens: 100 })).toBe("lens");
    expect(said({ type: "look", look: "mono" })).toBe("look");
    expect(said({ type: "take" })).toBe("taken");
  });

  // covers: AC-V2
  it("keeps the lamp on its rail and the warmth on its slider", () => {
    expect(after({ type: "lamp", deg: -900 }).shot.deg).toBe(lampRange.min);
    expect(after({ type: "lamp", deg: 900 }).shot.deg).toBe(lampRange.max);
    expect(after({ type: "kelvin", kelvin: 9 }).shot.kelvin).toBe(kelvin.min);
    expect(after({ type: "kelvin", kelvin: 9e9 }).shot.kelvin).toBe(kelvin.max);
  });

  // covers: AC-V2
  it("has the same place name on both sides of the glass", () => {
    for (let deg = 0; deg <= lampRange.max; deg++)
      expect(placeOf(-deg)).toBe(placeOf(deg));
  });
});

describe("the shots that are kept", () => {
  const three = after(
    { type: "take" },
    { type: "lamp", deg: 12.5 },
    { type: "kelvin", kelvin: 3150 },
    { type: "lens", lens: 100 },
    { type: "look", look: "gold" },
    { type: "take" },
    { type: "lamp", deg: 140 },
    { type: "take" },
  );
  const [first, second, third] = three.takes;

  // covers: AC-V5
  it("come back exactly as they were", () => {
    expect(second?.shot).toEqual({
      deg: 12.5,
      kelvin: 3150,
      lens: 100,
      look: "gold",
    });
    const back = shotReducer(three, { type: "again", id: second?.id ?? 0 });
    expect(back.shot).toEqual(second?.shot);
    expect(back.said).toBe("back");
    expect(back.takes).toEqual(three.takes);
  });

  // covers: AC-V5
  it("are never more than three, and a fourth is refused with a sentence", () => {
    expect(three.takes).toHaveLength(mostTakes);
    const four = shotReducer(three, { type: "take" });
    expect(four.takes).toBe(three.takes);
    expect(four.said).toBe("full");
  });

  // covers: AC-V5
  it("stay as they were when another is deleted, and none shares a number", () => {
    const two = shotReducer(three, { type: "drop", id: second?.id ?? 0 });
    expect(two.takes).toEqual([first, third]);
    expect(two.shot).toEqual(three.shot);
    const again = shotReducer(two, { type: "take" });
    expect(new Set(again.takes.map(({ id }) => id)).size).toBe(3);
    expect(shotReducer(two, { type: "again", id: second?.id ?? 0 })).toBe(two);
  });

  it("are gone when the page opens again", () => {
    expect(shotReducer(three, { type: "restart" })).toEqual(newShot);
  });
});

describe("a hand on the plan", () => {
  const [x, y] = planPictures.plan.center;
  const { rail } = planPictures.plan;

  // covers: AC-V2
  it("knows its direction, and the rail from the table", () => {
    expect(roundPlan(x, y - rail)).toEqual({ deg: 0, far: rail });
    expect(roundPlan(x + rail, y).deg).toBeCloseTo(90);
    expect(roundPlan(x - rail, y).deg).toBeCloseTo(-90);
    expect(isOnRail(rail)).toBe(true);
    expect(isOnRail(0.05)).toBe(false);
  });

  // covers: AC-V2
  it("goes past the open end without a jump to the other side", () => {
    expect(unwind(-179, 145)).toBe(181);
    expect(unwind(179, -145)).toBe(-181);
    expect(unwind(20, 10)).toBe(20);
    expect(after({ type: "lamp", deg: unwind(-179, 145) }).shot.deg).toBe(145);
  });
});
