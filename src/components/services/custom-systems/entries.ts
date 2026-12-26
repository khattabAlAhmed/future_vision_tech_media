import type { FieldName } from "./machine-state";
import { samples } from "./samples";

// What the screens hold after a number of entries (spec 0023.5, AC-C3). Pure.

const halfDay = 12 * 60;

/**
 * An entry that comes again: its clock time goes on by half an hour and its
 * order number by one. Everything else stays as it is.
 */
export const later = (text: string, times: number): string =>
  text
    .replace(/(\d{1,2}):(\d\d)/, (_, hour: string, minute: string) => {
      const at = (Number(hour) * 60 + Number(minute) + times * 30) % halfDay;
      return `${Math.floor(at / 60) || 12}:${String(at % 60).padStart(2, "0")}`;
    })
    .replace(
      /((?:طلب|order) )(\d+)/i,
      (_, order: string, number: string) => `${order}${Number(number) + times}`,
    );

export interface Listed<Row> {
  /** The same for a row that stays, so React keeps its element. */
  key: string;
  /** Its place among all rows, seen or not. */
  place: number;
  row: Row;
}

/** The rows with the new ones under them. One that comes again moves down. */
export function withEntries<Row extends readonly string[]>(
  rows: readonly Row[],
  add: Row,
  entries: number,
): Listed<Row>[] {
  const all = rows.map((row) => ({ key: row.join(), row }));
  for (let times = 0; times < entries; times++) {
    const row = add.map((text) => later(text, times)) as unknown as Row;
    const key = row.join();
    const old = all.findIndex((one) => one.key === key);
    if (old >= 0) all.splice(old, 1);
    all.push({ key, row });
  }
  return all.map((one, place) => ({ ...one, place }));
}

export interface Tube {
  left: number;
  /** From 0 to 1. */
  level: number;
  isLow: boolean;
  /** Left out on a small screen, which has room for the two that matter. */
  isSpare: boolean;
}

/** What is left of each thing. An entry takes from the first one only. */
export function stockAfter(field: FieldName, entries: number): Tube[] {
  const { stock, uses } = samples[field];
  const others = stock.slice(1).map(({ left, of }) => left / of);
  const lowest = 1 + others.indexOf(Math.min(...others));
  return stock.map(({ left, of }, i) => {
    const now = i === 0 ? Math.max(0, left - entries * uses) : left;
    const level = now / of;
    return {
      left: now,
      level,
      isLow: level <= 0.34,
      isSpare: i !== 0 && i !== lowest,
    };
  });
}

/** The last seven days, each beside the highest one. Entries are today's. */
export function weekAfter(field: FieldName, entries: number) {
  const { week } = samples[field];
  const counts = week.map((count, day) =>
    day === week.length - 1 ? count + entries : count,
  );
  const top = Math.max(...counts) * 1.04;
  return counts.map((count) => ({ count, level: count / top }));
}

/** The wheels of a counter, from the left. */
export const wheelsOf = (value: number, least = 1): number[] =>
  [...String(value).padStart(least, "0")].map(Number);
