import { describe, expect, it } from "vitest";

import {
  clockText,
  dayFrom,
  daysFrom,
  dayText,
  hasOpenTime,
  isOpen,
  openingTimes,
  phoneClock,
  slotAt,
  weekdayText,
} from "./slots";

/** Thursday, 31 December 2026, quarter past two in the afternoon. */
const now = new Date(2026, 11, 31, 14, 15).getTime();
const today = dayFrom(now, 0);
const near = { today: "Today", tomorrow: "Tomorrow" };

describe("the days and times", () => {
  // covers: AC-M2 (spec 0023.3)
  it("start today and cross into the next month and year", () => {
    const days = daysFrom(now).map((day) => new Date(day));
    expect(days).toHaveLength(6);
    expect(days.map((day) => day.getDate())).toEqual([31, 1, 2, 3, 4, 5]);
    expect(days[1]?.getFullYear()).toBe(2027);
    expect(days.every((day) => day.getHours() === 0)).toBe(true);
  });

  // covers: AC-M2
  it("close a time that has passed, and one already booked", () => {
    const open = (time: number, taken: number[] = []) =>
      isOpen(slotAt(today, time), now, taken);
    expect(openingTimes.filter((time) => open(time))).toEqual([16, 17.5]);
    expect(open(16, [slotAt(today, 16)])).toBe(false);
    expect(open(16, [slotAt(dayFrom(now, 1), 16)])).toBe(true);
    expect(isOpen(now, now, [])).toBe(false);
  });

  // covers: AC-M2
  it("close a day once none of its times is left", () => {
    const evening = slotAt(today, 18);
    expect(hasOpenTime(today, now, [])).toBe(true);
    expect(hasOpenTime(today, evening, [])).toBe(false);
    const taken = [16, 17.5].map((time) => slotAt(today, time));
    expect(hasOpenTime(today, now, taken)).toBe(false);
    expect(hasOpenTime(dayFrom(now, 1), now, taken)).toBe(true);
  });
});

describe("how they are written", () => {
  // covers: AC-M2
  it("uses the Gregorian calendar and Latin digits in both languages", () => {
    const half = slotAt(today, 10.5);
    expect(clockText("en", half)).toMatch(/^10:30\sAM$/);
    expect(clockText("ar", half)).toMatch(/^10:30\s/);
    const later = slotAt(dayFrom(now, 3), 9);
    expect(dayText("en", later, now, near)).toBe("Sunday, January 3");
    expect(dayText("ar", later, now, near)).toMatch(/3.*يناير/);
    expect(dayText("en", later, now, near, "short")).toBe("January 3");
    expect(weekdayText("en", later)).toBe("Sun");
  });

  it("names today and tomorrow", () => {
    expect(dayText("en", slotAt(today, 16), now, near)).toBe("Today");
    const next = slotAt(dayFrom(now, 1), 9);
    expect(dayText("en", next, now, near)).toBe("Tomorrow");
  });

  it("shows only digits on the phone's own clock", () => {
    expect(phoneClock(now)).toBe("2:15");
  });
});
