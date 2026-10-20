// Video times (spec 0007). Always Latin digits, in both languages; the UI
// puts them in a left to right isolate.

/** `m:ss` or `h:mm:ss`, for example `2:45` or `1:02:45` (AC-6). */
export const durationPattern = /^(?:\d+:[0-5]\d|[0-5]?\d):[0-5]\d$/;

/** Seconds from a `m:ss` or `h:mm:ss` duration, or null when it doesn't match. */
export function parseDuration(text: unknown): number | null {
  if (typeof text !== "string" || !durationPattern.test(text)) return null;
  return text
    .split(":")
    .map(Number)
    .reduce((total, part) => total * 60 + part, 0);
}

const twoDigits = (value: number) => String(value).padStart(2, "0");

/** `m:ss` under an hour, `h:mm:ss` from an hour up. Bad input reads as 0. */
export function formatTime(seconds: number): string {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = whole % 60;
  return hours > 0
    ? `${hours}:${twoDigits(minutes)}:${twoDigits(rest)}`
    : `${minutes}:${twoDigits(rest)}`;
}
