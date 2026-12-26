import type { Locale } from "@/lib/i18n/editions";

// The days and times the sample app offers (spec 0023.3, AC-M2), always from
// a given moment, so nothing here reads a clock. A day is the moment it
// starts, and a slot is the moment of the appointment, in the visitor's zone.

/** In hours: 10.5 is half past ten. */
export const openingTimes = [9, 10.5, 12, 14, 16, 17.5] as const;
export const daysOffered = 6;

/** The day that starts `offset` days after the one `now` is in. */
export const dayFrom = (now: number, offset: number): number => {
  const date = new Date(now);
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + offset,
  ).getTime();
};

export const daysFrom = (now: number): number[] =>
  Array.from({ length: daysOffered }, (_, offset) => dayFrom(now, offset));

/** By the calendar and not by adding hours, for days that change the clock. */
export const slotAt = (day: number, time: number): number =>
  new Date(day).setHours(Math.floor(time), (time % 1) * 60);

export const isOpen = (
  slot: number,
  now: number,
  taken: readonly number[],
): boolean => slot > now && !taken.includes(slot);

export const hasOpenTime = (
  day: number,
  now: number,
  taken: readonly number[],
): boolean =>
  openingTimes.some((time) => isOpen(slotAt(day, time), now, taken));

/** Gregorian months and Latin digits in both languages, as on the whole site. */
const calendar: Record<Locale, string> = {
  ar: "ar-u-nu-latn-ca-gregory",
  en: "en-u-ca-gregory",
};

const write = (
  locale: Locale,
  at: number | Date,
  options: Intl.DateTimeFormatOptions,
) => new Intl.DateTimeFormat(calendar[locale], options).format(at);

const hourAndMinute = {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
} as const;

export const clockText = (locale: Locale, at: number | Date): string =>
  write(locale, at, hourAndMinute);

/** The time in the corner of the phone: digits only, as phones write it. */
export const phoneClock = (at: number): string =>
  clockText("en", at).replace(/[^\d:]/g, "");

export interface NearDays {
  today: string;
  tomorrow: string;
}

/** Today and tomorrow by name, any other day by its date. */
export const dayText = (
  locale: Locale,
  at: number,
  now: number,
  near: NearDays,
  length: "full" | "short" = "full",
): string => {
  const day = dayFrom(at, 0);
  if (day === dayFrom(now, 0)) return near.today;
  if (day === dayFrom(now, 1)) return near.tomorrow;
  return write(locale, at, {
    weekday: length === "full" ? "long" : undefined,
    day: "numeric",
    month: "long",
  });
};

/** Arabic has no short form of a weekday that people use. */
export const weekdayText = (locale: Locale, at: number): string =>
  write(locale, at, { weekday: locale === "ar" ? "long" : "short" });
