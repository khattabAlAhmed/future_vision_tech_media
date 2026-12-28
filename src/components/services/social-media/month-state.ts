import {
  dayCount,
  firstMonths,
  type Goal,
  type Kind,
  type Month,
  type Post,
} from "./plan.ts";

// What the visitor did with the month (spec 0023.8, AC-H2 to AC-H7), as one
// pure reducer. The stage and the report read the same state.

export const postOn = (month: Month, day: number): Post | null =>
  month.find((post) => post.day === day) ?? null;

export const inOrder = (month: Month): Month =>
  month.toSorted((a, b) => a.day - b.day);

export const countOf = (month: Month, kind: Kind): number =>
  month.filter((post) => post.kind === kind).length;

/** The day of the post before or after this one. Past the end it begins again. */
export function dayBeside(month: Month, day: number, way: 1 | -1): number {
  const days = inOrder(month).map((post) => post.day);
  return days.at((days.indexOf(day) + way) % days.length) ?? day;
}

/** What came of a move. Null when there was nothing to move, or nowhere to go. */
export type Moved = "moved" | "swapped" | "fixed" | null;

/** The post of one day on another. Two posts change places. */
export function movePost(
  month: Month,
  from: number,
  to: number,
): { month: Month; result: Moved } {
  const post = postOn(month, from);
  const other = postOn(month, to);
  if (!post || from === to || to < 1 || to > dayCount)
    return { month, result: null };
  if (post.isFixed || other?.isFixed) return { month, result: "fixed" };
  return {
    month: month.map((each) => {
      if (each === post) return { ...each, day: to };
      return each === other ? { ...each, day: from } : each;
    }),
    result: other ? "swapped" : "moved",
  };
}

/** What the line at the foot of the stage says. */
export type Said =
  | { line: "start" | "kind" | Goal }
  | { line: "rest" | "fixed"; day: number }
  | { line: "moved" | "swapped"; from: number; to: number };

export interface MonthState {
  goal: Goal;
  /** Each goal keeps what the visitor moved in it. */
  months: Readonly<Record<Goal, Month>>;
  /** The kind that stays lit alone, or all of them. */
  kind: Kind | null;
  /** The window in front: open on its post, or a dark one a little nearer. */
  near: number | null;
  /** The one window that Tab reaches. */
  tabStop: number;
  said: Said;
}

export const newMonth: MonthState = {
  goal: "launch",
  months: firstMonths,
  kind: null,
  near: null,
  tabStop: 1,
  said: { line: "start" },
};

export type MonthAction =
  | { type: "goal"; goal: Goal }
  | { type: "kind"; kind: Kind }
  | { type: "press" | "stop" | "refuse"; day: number }
  | { type: "step" | "shift"; way: 1 | -1 }
  | { type: "move"; from: number; to: number }
  | { type: "close" | "restart" };

export const monthOf = ({ goal, months }: MonthState): Month => months[goal];

/** The post in the open window. */
export const openPost = (state: MonthState): Post | null =>
  state.near === null ? null : postOn(monthOf(state), state.near);

function press(state: MonthState, day: number): MonthState {
  const isLit = postOn(monthOf(state), day) !== null;
  const keepsLine = state.said.line === "kind";
  return {
    ...state,
    near: day,
    tabStop: day,
    said: isLit
      ? keepsLine
        ? state.said
        : { line: state.goal }
      : { line: "rest", day },
  };
}

function move(state: MonthState, from: number, to: number): MonthState {
  const { month, result } = movePost(monthOf(state), from, to);
  if (!result) return state;
  if (result === "fixed") return { ...state, said: { line: "fixed", day: to } };
  return {
    ...state,
    months: { ...state.months, [state.goal]: month },
    // An open window goes with its post.
    near: state.near === from ? to : null,
    tabStop: to,
    said: { line: result, from, to },
  };
}

export function monthReducer(
  state: MonthState,
  action: MonthAction,
): MonthState {
  switch (action.type) {
    case "goal":
      if (action.goal === state.goal) return state;
      return {
        ...state,
        goal: action.goal,
        kind: null,
        near: null,
        said: { line: action.goal },
      };
    case "kind": {
      const kind = state.kind === action.kind ? null : action.kind;
      return { ...state, kind, said: { line: kind ? "kind" : state.goal } };
    }
    case "press":
      return press(state, action.day);
    case "step":
      return state.near === null
        ? state
        : press(state, dayBeside(monthOf(state), state.near, action.way));
    case "shift":
      return state.near === null
        ? state
        : move(state, state.near, state.near + action.way);
    case "move":
      return move(state, action.from, action.to);
    case "refuse":
      return { ...state, said: { line: "fixed", day: action.day } };
    case "stop":
      return { ...state, tabStop: action.day };
    case "close":
      return state.near === null ? state : { ...state, near: null };
    case "restart":
      return newMonth;
  }
}
