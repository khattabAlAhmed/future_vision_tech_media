import type { Length, Place, PrintName, Tone } from "./plan";

// One post until it is approved (spec 0023.8, AC-H10), as one pure reducer.

export interface PostState {
  tone: Tone;
  length: Length;
  picture: PrintName;
  place: Place;
  /** Waiting for the first yes, approved, or changed after it. */
  seal: "wait" | "done" | "again";
  /** A story took the full text away, and gives it back when it goes. */
  isShortened: boolean;
}

export const newPost: PostState = {
  tone: "formal",
  length: "full",
  picture: "box",
  place: "feed",
  seal: "wait",
  isShortened: false,
};

export type PostChange =
  | { tone: Tone }
  | { length: Length }
  | { picture: PrintName }
  | { place: Place };

export type PostAction =
  | { type: "change"; change: PostChange }
  | { type: "approve" }
  | { type: "undo" }
  | { type: "restart" };

/** A story takes little text, so it starts with the short one. */
function atPlace(state: PostState, place: Place): Partial<PostState> {
  if (place === "story" && state.length === "full")
    return { place, length: "short", isShortened: true };
  if (state.place === "story" && state.isShortened)
    return { place, length: "full", isShortened: false };
  return { place };
}

export function postReducer(state: PostState, action: PostAction): PostState {
  if (action.type === "approve") return { ...state, seal: "done" };
  if (action.type === "undo") return { ...state, seal: "wait" };
  if (action.type === "restart") return newPost;
  const { change } = action;
  return {
    ...state,
    ...("place" in change ? atPlace(state, change.place) : change),
    // The visitor's own choice of a length stays.
    ...("length" in change && { isShortened: false }),
    seal: state.seal === "done" ? "again" : state.seal,
  };
}

/** The words two texts share, in order, as pairs of places in them. */
export function sharedWords(
  from: readonly string[],
  to: readonly string[],
): readonly (readonly [number, number])[] {
  // most[i][j]: how many words `from` after i and `to` after j share at most.
  const most = Array.from({ length: from.length + 1 }, () =>
    new Array<number>(to.length + 1).fill(0),
  );
  const at = (i: number, j: number) => most[i]?.[j] ?? 0;
  for (let i = from.length - 1; i >= 0; i--)
    for (let j = to.length - 1; j >= 0; j--)
      most[i]![j] =
        from[i] === to[j]
          ? at(i + 1, j + 1) + 1
          : Math.max(at(i + 1, j), at(i, j + 1));
  const pairs: [number, number][] = [];
  let [i, j] = [0, 0];
  while (i < from.length && j < to.length) {
    if (from[i] === to[j]) pairs.push([i++, j++]);
    else if (at(i + 1, j) >= at(i, j + 1)) i++;
    else j++;
  }
  return pairs;
}
