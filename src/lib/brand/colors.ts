// The brand colours as literal hex, for the few places CSS variables cannot
// reach (spec 0020.4, AC-Y6, AC-Y7): app icons, the web manifest and the
// generated share images. `colors.test.ts` fails if one differs from its
// primitive in globals.css, which stays the source.

/** Each colour, keyed by its primitive (`ink-950` is `--color-ink-950`). */
export const brandHex = {
  "ink-950": "#0e1f21",
  "ink-900": "#16302f",
  "slate-300": "#b4c3c1",
  "paper-50": "#f5f3ef",
  "teal-700": "#1f5c5a",
  "turquoise-400": "#5ec6d0",
  "amber-400": "#f2a541",
  "coral-400": "#ff7a59",
} as const;

export type BrandColor = keyof typeof brandHex;

/** `amount` (0 to 1) of `b` mixed into `a`, as hex: the sRGB `color-mix()`. */
export function mixHex(a: string, b: string, amount: number): string {
  const channels = (hex: string) =>
    [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  const other = channels(b);
  const mixed = channels(a).map((value, i) =>
    Math.round(value + ((other[i] ?? value) - value) * amount),
  );
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}
