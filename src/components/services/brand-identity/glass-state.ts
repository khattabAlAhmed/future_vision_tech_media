import { contrast, distance, nameOn, shownContrast, type Paint } from "./color";
import {
  clearFrom,
  firstIdentity,
  glassColors,
  groups,
  suggestions,
  tooNear,
  type GlassName,
  type Glasses,
  type Group,
  type Identity,
} from "./glass";
import type { WindowName } from "./pictures";

// What the visitor did to the window (spec 0023.6, AC-B2), as one reducer that
// the room, the band of pattern and the files share. Nothing is stored or sent.

/** What the sentence under the window speaks about. */
export type Told =
  | { kind: "start" }
  | { kind: "color"; group: Group; glass: GlassName }
  | { kind: "shape"; shape: WindowName }
  | { kind: "set" };

export interface GlassState {
  identity: Identity;
  /** The colour that the next piece of glass goes to. */
  group: Group;
  /** The last suggestion, or -1 before the first one. */
  suggested: number;
  told: Told;
}

export type GlassAction =
  | { type: "group"; group: Group }
  /** To the colour that is chosen, or to the one it was dropped on. */
  | { type: "glass"; glass: GlassName; group?: Group }
  | { type: "shape"; shape: WindowName }
  | { type: "suggest" }
  | { type: "reset" };

export const firstGlass: GlassState = {
  identity: firstIdentity,
  group: "a",
  suggested: -1,
  told: { kind: "start" },
};

const isSame = (first: Glasses, second: Glasses) =>
  groups.every((group) => first[group] === second[group]);

/** A glass that another colour already uses changes places with this one. */
function placeGlass(
  identity: Identity,
  group: Group,
  glass: GlassName,
): Identity {
  const other = groups.find((each) => identity[each] === glass);
  return {
    ...identity,
    ...(other ? { [other]: identity[group] } : {}),
    [group]: glass,
  };
}

/** The next suggestion that would change something. */
function nextSuggestion({ identity, suggested }: GlassState): number {
  const next = (suggested + 1) % suggestions.length;
  const set = suggestions[next];
  return set && isSame(set, identity) ? (next + 1) % suggestions.length : next;
}

export function glassReducer(
  state: GlassState,
  action: GlassAction,
): GlassState {
  const { identity } = state;
  switch (action.type) {
    case "group":
      return { ...state, group: action.group };
    case "glass": {
      const { glass, group = state.group } = action;
      if (identity[group] === glass) return { ...state, group };
      return {
        ...state,
        group,
        identity: placeGlass(identity, group, glass),
        told: { kind: "color", group, glass },
      };
    }
    case "shape": {
      const { shape } = action;
      if (shape === identity.shape) return state;
      return {
        ...state,
        identity: { ...identity, shape },
        told: { kind: "shape", shape },
      };
    }
    case "suggest": {
      const suggested = nextSuggestion(state);
      return {
        ...state,
        suggested,
        identity: { ...identity, ...suggestions[suggested] },
        told: { kind: "set" },
      };
    }
    case "reset":
      return firstGlass;
  }
}

/** The two glasses that look most alike, when they are too close. */
export function closePair(
  glasses: Glasses,
): readonly [GlassName, GlassName] | null {
  const { a, b, c } = glasses;
  const pairs: readonly (readonly [GlassName, GlassName])[] = [
    [a, b],
    [b, c],
    [a, c],
  ];
  const near = pairs
    .map((pair) => ({
      pair,
      far: distance(glassColors[pair[0]], glassColors[pair[1]]),
    }))
    .filter(({ far }) => far < tooNear)
    .toSorted((first, second) => first.far - second.far);
  return near[0]?.pair ?? null;
}

/** How clear the name is on the sign: its contrast, as shown (AC-B4). */
export function checkName(glass: GlassName): {
  ratio: string;
  isClear: boolean;
} {
  const ground: Paint = glassColors[glass];
  const shown = shownContrast(contrast(ground, nameOn(ground)));
  return { ratio: shown.toFixed(1), isClear: shown >= clearFrom };
}
