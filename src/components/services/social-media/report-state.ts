import {
  firstMonths,
  kinds,
  nextDays,
  results,
  type Measure,
  type Month,
  type Post,
} from "./plan.ts";

// What the report shows of the launch month (spec 0023.8, AC-H12). The results
// belong to the posts, so they follow a post to another day.

export const resultOf = (measure: Measure, post: Post): number =>
  results[measure][post.id] ?? 0;

/** How bright a window burns for its result. Weak results stay well apart. */
export const strengthOf = (measure: Measure, post: Post): number =>
  0.045 + 1.5 * resultOf(measure, post) ** 1.7;

/** The posts with the best and the lowest result, wherever they are now. */
export function markedIn(month: Month, measure: Measure) {
  const [first, ...rest] = month.toSorted(
    (a, b) => resultOf(measure, b) - resultOf(measure, a),
  );
  const best = first?.day ?? 1;
  return { best, lowest: rest.at(-1)?.day ?? best };
}

export type Level = 0 | 1 | 2;
export const levelOf = (result: number): Level =>
  result < 0.35 ? 0 : result < 0.7 ? 1 : 2;

const { launch } = firstMonths;
const picturesOf = Object.fromEntries(
  kinds.map((kind) => [
    kind,
    launch.filter((post) => post.kind === kind).map((post) => post.picture),
  ]),
);

/** The next month. Each window borrows a picture of its kind from the launch. */
export const nextMonth: Month = nextDays.map(([day, kind, format], id) => {
  const lent = picturesOf[kind] ?? [];
  return {
    id,
    day,
    kind,
    format,
    picture: lent[id % lent.length] ?? "box",
    hour: 20,
    isFixed: false,
  };
});
