import { thickness } from "./names";

// What the visitor did to the two names (spec 0023.6, AC-B7), as one reducer.
// Where the English word stands while it moves is letters-engine.ts's work.

/** What the two words share, in the order of the list. */
export const facts = ["circle", "height", "baseline", "dots"] as const;
export type Fact = (typeof facts)[number];

export interface LettersState {
  thickness: number;
  /** The English word is written in a ready made font. */
  isReady: boolean;
  /** The English word lies over the Arabic one. */
  isLaid: boolean;
  fact: Fact | null;
}

export type LettersAction =
  | { type: "thickness"; thickness: number }
  | { type: "write"; isReady: boolean }
  | { type: "lay"; isLaid: boolean }
  | { type: "fact"; fact: Fact }
  | { type: "reset" };

export const firstLetters: LettersState = {
  thickness: thickness.start,
  isReady: false,
  isLaid: false,
  fact: null,
};

export function lettersReducer(
  state: LettersState,
  action: LettersAction,
): LettersState {
  switch (action.type) {
    case "thickness":
      return {
        ...state,
        thickness: Math.min(
          thickness.max,
          Math.max(thickness.min, action.thickness),
        ),
      };
    // A ready made font has no circle to lay on the waw, so the two exclude
    // each other: the last one asked for wins.
    case "write":
      return {
        ...state,
        isReady: action.isReady,
        isLaid: state.isLaid && !action.isReady,
      };
    case "lay":
      return {
        ...state,
        isLaid: action.isLaid,
        isReady: state.isReady && !action.isLaid,
      };
    case "fact":
      return {
        ...state,
        fact: state.fact === action.fact ? null : action.fact,
      };
    case "reset":
      return firstLetters;
  }
}

/** Which sentence says what the two words show now. */
export type Reading = "together" | "ready" | "matched";
export const readingOf = ({ isLaid, isReady }: LettersState): Reading =>
  isLaid ? "matched" : isReady ? "ready" : "together";
