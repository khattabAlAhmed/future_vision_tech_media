// What the page works out from two colours (spec 0023.6, AC-B4). Pure, and
// free of the page: the room's engine and the script that draws its still
// pictures read it too.

/** A colour as one number, `0xRRGGBB`. */
export type Paint = number;
/** Red, green and blue, from 0 to 1. */
export type Rgb = readonly [number, number, number];

export const rgbOf = (paint: Paint): Rgb => [
  (paint >> 16) / 255,
  ((paint >> 8) & 255) / 255,
  (paint & 255) / 255,
];

/** The same colour as CSS and a canvas write it. */
export const cssOf = (paint: Paint): string =>
  `#${paint.toString(16).padStart(6, "0")}`;

const toLight = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

/** The amounts of light behind the three numbers. */
export function lightOf(paint: Paint): Rgb {
  const [r, g, b] = rgbOf(paint);
  return [toLight(r), toLight(g), toLight(b)];
}

function brightness(paint: Paint): number {
  const [r, g, b] = lightOf(paint);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast of two colours: from 1, the same, to 21. */
export function contrast(first: Paint, second: Paint): number {
  const [x, y] = [brightness(first), brightness(second)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Two decimals would look exact. Cut, not rounded, so 4.49 is never "4.5". */
export const shownContrast = (value: number) => Math.floor(value * 10) / 10;

/** The two colours a name may have on a ground: the box's cream, or ink. */
export const cream: Paint = 0xf4e7cf;
export const dark: Paint = 0x0e1f21;

/** The one of the two that reads better on this ground. */
export const nameOn = (ground: Paint): Paint =>
  contrast(cream, ground) >= contrast(dark, ground) ? cream : dark;

/** A colour as OKLab, where equal steps look equally large. */
function labOf(paint: Paint): Rgb {
  const [r, g, b] = lightOf(paint);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** How far apart two colours look: 0 is the same. */
export function distance(first: Paint, second: Paint): number {
  const [a, b] = [labOf(first), labOf(second)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Between two colours, by a share from 0 to 1. */
export function between(first: Paint, second: Paint, share: number): Paint {
  const [a, b] = [rgbOf(first), rgbOf(second)];
  const at = (i: 0 | 1 | 2) => Math.round((a[i] + (b[i] - a[i]) * share) * 255);
  return (at(0) << 16) | (at(1) << 8) | at(2);
}
