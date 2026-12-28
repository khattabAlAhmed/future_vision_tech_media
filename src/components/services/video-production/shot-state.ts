import { kelvin, lightNameOf, type LightName } from "./light.ts";
import { lampStops, type LensName } from "./pictures.ts";

// The shot the visitor directs (spec 0023.7, AC-V2 and AC-V5): where the lamp
// stands, how warm it is, the lens, the look, the shots that are kept and what
// the line under the frame says. Pure.

export const lookNames = ["natural", "gold", "cold", "mono"] as const;
export type LookName = (typeof lookNames)[number];

export const placeNames = ["back", "corner", "side", "front"] as const;
export type PlaceName = (typeof placeNames)[number];

export const lampRange = {
  min: lampStops[0],
  max: lampStops[lampStops.length - 1] ?? 0,
} as const;

/** What one kept shot remembers. */
export interface Shot {
  /** 0 is straight behind the glass, minus is the left of the picture. */
  deg: number;
  kelvin: number;
  lens: LensName;
  look: LookName;
}

/** Ordinary on purpose: the visitor makes it better. */
export const firstShot: Shot = {
  deg: -105,
  kelvin: 4300,
  lens: 50,
  look: "natural",
};

export const mostTakes = 3;

export interface Take {
  /** Its own number, so its picture stays with it when another is deleted. */
  id: number;
  shot: Shot;
}

/** What the line under the frame says. */
export type Said =
  "start" | PlaceName | LightName | "lens" | "look" | "taken" | "full";

export interface Directed {
  shot: Shot;
  takes: readonly Take[];
  said: Said;
  /** The visitor has used a control, so the hint has done its work. */
  isTouched: boolean;
  nextId: number;
}

export type ShotAction =
  | { type: "lamp"; deg: number }
  | { type: "kelvin"; kelvin: number }
  | { type: "lens"; lens: LensName }
  | { type: "look"; look: LookName }
  | { type: "take" }
  | { type: "again"; id: number }
  | { type: "drop"; id: number }
  | { type: "restart" };

export const newShot: Directed = {
  shot: firstShot,
  takes: [],
  said: "start",
  isTouched: false,
  nextId: 1,
};

const within = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** The name of the lamp's place. */
export function placeOf(deg: number): PlaceName {
  const away = Math.abs(deg);
  return away < 18
    ? "back"
    : away < 62
      ? "corner"
      : away < 122
        ? "side"
        : "front";
}

export function shotReducer(state: Directed, action: ShotAction): Directed {
  const { shot, takes } = state;
  const change = (part: Partial<Shot>, said: Said): Directed => ({
    ...state,
    shot: { ...shot, ...part },
    said,
    isTouched: true,
  });
  switch (action.type) {
    case "lamp": {
      const deg = within(action.deg, lampRange.min, lampRange.max);
      return change({ deg }, placeOf(deg));
    }
    case "kelvin": {
      const warmth = within(action.kelvin, kelvin.min, kelvin.max);
      return change({ kelvin: warmth }, lightNameOf(warmth));
    }
    case "lens":
      return change({ lens: action.lens }, "lens");
    case "look":
      return change({ look: action.look }, "look");
    case "take":
      return takes.length >= mostTakes
        ? change({}, "full")
        : {
            ...change({}, "taken"),
            takes: [...takes, { id: state.nextId, shot }],
            nextId: state.nextId + 1,
          };
    case "again": {
      const take = takes.find(({ id }) => id === action.id);
      return take ? change(take.shot, placeOf(take.shot.deg)) : state;
    }
    case "drop":
      return {
        ...change({}, placeOf(shot.deg)),
        takes: takes.filter(({ id }) => id !== action.id),
      };
    case "restart":
      return newShot;
  }
}
