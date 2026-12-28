import { describe, expect, it } from "vitest";

import {
  countOf,
  dayBeside,
  inOrder,
  monthOf,
  monthReducer,
  movePost,
  newMonth,
  openPost,
  postOn,
  type MonthAction,
  type MonthState,
} from "./month-state";
import { dayCount, firstMonths, goals, kinds } from "./plan";

const after = (...actions: MonthAction[]): MonthState =>
  actions.reduce(monthReducer, newMonth);
const { launch } = firstMonths;
const lit = inOrder(launch).map(({ day }) => day);
const dark = Array.from({ length: dayCount }, (_, i) => i + 1).filter(
  (day) => !lit.includes(day),
);
const isFixed = (day: number) => postOn(launch, day)?.isFixed ?? false;

describe("the three months", () => {
  // covers: AC-H2
  it.each(goals)("%s has 15 posts on 15 days of its own", (goal) => {
    const days = firstMonths[goal].map(({ day }) => day);
    expect(new Set(days).size).toBe(15);
    expect(Math.min(...days)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...days)).toBeLessThanOrEqual(dayCount);
  });

  // covers: AC-H3
  it.each(goals)("%s has every kind, and the counts add up", (goal) => {
    const counts = kinds.map((kind) => countOf(firstMonths[goal], kind));
    expect(Math.min(...counts)).toBeGreaterThan(0);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(15);
  });

  it("has a post that is tied to its date in every month", () => {
    for (const goal of goals)
      expect(firstMonths[goal].some((post) => post.isFixed)).toBe(true);
  });
});

describe("moving a post", () => {
  const [free = 0, other = 0] = lit.filter((day) => !isFixed(day));
  const fixed = lit.find(isFixed) ?? 0;
  const [empty = 0] = dark;

  // covers: AC-H6
  it("goes to an empty day", () => {
    const { month, result } = movePost(launch, free, empty);
    expect(result).toBe("moved");
    expect(postOn(month, empty)?.id).toBe(postOn(launch, free)?.id);
    expect(postOn(month, free)).toBeNull();
    expect(month).toHaveLength(15);
  });

  // covers: AC-H6
  it("exchanges with the post that is there", () => {
    const { month, result } = movePost(launch, free, other);
    expect(result).toBe("swapped");
    expect(postOn(month, other)?.id).toBe(postOn(launch, free)?.id);
    expect(postOn(month, free)?.id).toBe(postOn(launch, other)?.id);
  });

  // covers: AC-H6
  it("never moves a post that is tied to its date, in either direction", () => {
    for (const [from, to] of [
      [fixed, empty],
      [free, fixed],
    ] as const) {
      const { month, result } = movePost(launch, from, to);
      expect(result).toBe("fixed");
      expect(month).toBe(launch);
    }
  });

  // covers: AC-H6
  it("does nothing past the ends of the month or from a dark window", () => {
    expect(movePost(launch, free, 0).result).toBeNull();
    expect(movePost(launch, free, dayCount + 1).result).toBeNull();
    expect(movePost(launch, empty, free).result).toBeNull();
  });

  // covers: AC-H6
  it("tells a refusal again when it is asked again", () => {
    const once = after({ type: "refuse", day: fixed });
    const twice = monthReducer(once, { type: "refuse", day: fixed });
    expect(twice.said).toEqual({ line: "fixed", day: fixed });
    expect(twice.said).not.toBe(once.said);
  });
});

describe("the stage", () => {
  const [day = 0] = lit;
  const [empty = 0] = dark;

  // covers: AC-H5
  it("opens a lit window, and only looks nearer at a dark one", () => {
    expect(openPost(after({ type: "press", day }))?.day).toBe(day);
    const peeked = after({ type: "press", day: empty });
    expect(peeked.near).toBe(empty);
    expect(openPost(peeked)).toBeNull();
    expect(peeked.said).toEqual({ line: "rest", day: empty });
  });

  // covers: AC-H5
  it("goes from post to post in the order of the days, and round the ends", () => {
    const last = lit.at(-1) ?? 0;
    expect(dayBeside(launch, day, 1)).toBe(lit[1]);
    expect(dayBeside(launch, last, 1)).toBe(day);
    expect(dayBeside(launch, day, -1)).toBe(last);
  });

  // covers: AC-H6
  it("keeps the window of a post open while it changes its day", () => {
    const [free = 0] = lit.filter(
      (each) => !isFixed(each) && dark.includes(each + 1),
    );
    const state = after(
      { type: "press", day: free },
      { type: "shift", way: 1 },
    );
    expect(state.near).toBe(free + 1);
    expect(openPost(state)?.id).toBe(postOn(launch, free)?.id);
    expect(state.said).toEqual({ line: "moved", from: free, to: free + 1 });
  });

  // covers: AC-H2, AC-H6
  it("keeps what was moved in each month while another one is shown", () => {
    const [free = 0] = lit.filter((each) => !isFixed(each));
    const moved = after({ type: "move", from: free, to: empty });
    const away = monthReducer(moved, { type: "goal", goal: "ramadan" });
    expect(monthOf(away)).toBe(firstMonths.ramadan);
    const back = monthReducer(away, { type: "goal", goal: "launch" });
    expect(monthOf(back)).toBe(monthOf(moved));
  });

  // covers: AC-H3
  it("lights one kind alone, and all of them at a second press", () => {
    const one = after({ type: "kind", kind: "event" });
    expect(one.kind).toBe("event");
    expect(monthReducer(one, { type: "kind", kind: "event" }).kind).toBeNull();
    expect(monthReducer(one, { type: "goal", goal: "nation" }).kind).toBeNull();
  });

  // covers: AC-H15
  it("has one tab stop, and it follows the visitor", () => {
    expect(newMonth.tabStop).toBe(1);
    expect(after({ type: "stop", day: 7 }).tabStop).toBe(7);
    expect(after({ type: "press", day: empty }).tabStop).toBe(empty);
  });

  it("starts again for a new visit", () => {
    expect(
      after({ type: "goal", goal: "nation" }, { type: "restart" }),
    ).toEqual(newMonth);
  });
});
