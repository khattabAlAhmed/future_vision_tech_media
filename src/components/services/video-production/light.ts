import { lampStops } from "./pictures.ts";

// The numbers of the light (spec 0023.7, AC-V3 and AC-V4), pure. Used by the
// browser and, through the engine, by scripts/art/film-stills.mjs, so the
// imports here carry their `.ts`.

/** Light as three amounts, red, green and blue, with a brightness of 1. */
export type Rgb = readonly [number, number, number];

/** What the slider offers, in kelvin, and where the words for it change. */
export const kelvin = {
  min: 2700,
  max: 6500,
  step: 50,
  /** Under this the light is warm, and over `cool` it is cool. */
  warm: 3600,
  cool: 5200,
} as const;

/** The camera is balanced for this one, so it looks neutral. */
export const neutral = 4300;

export const lightNames = ["warm", "mid", "cool"] as const;
export type LightName = (typeof lightNames)[number];

export const lightNameOf = (warmth: number): LightName =>
  warmth < kelvin.warm ? "warm" : warmth > kelvin.cool ? "cool" : "mid";

/** How bright a light looks to the eye. */
const brightness = ([red, green, blue]: Rgb) =>
  0.2126 * red + 0.7152 * green + 0.0722 * blue;

/** The light of a hot body, from its place on the Planck line. */
function glowOf(warmth: number): Rgb {
  const t = 1000 / warmth;
  const x =
    warmth < 4000
      ? -0.2661239 * t ** 3 - 0.234358 * t ** 2 + 0.8776956 * t + 0.17991
      : -3.0258469 * t ** 3 + 2.1070379 * t ** 2 + 0.2226347 * t + 0.24039;
  const y =
    warmth < 4000
      ? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867
      : 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
  const X = x / y;
  const Z = (1 - x - y) / y;
  return [
    3.2406 * X - 1.5372 - 0.4986 * Z,
    -0.9689 * X + 1.8758 + 0.0415 * Z,
    0.0557 * X - 0.204 + 1.057 * Z,
  ];
}

/** The colour of a warmth as the camera sees it. */
export function lightOf(warmth: number): Rgb {
  const [r, g, b] = glowOf(warmth);
  const [r0, g0, b0] = glowOf(neutral);
  const seen: Rgb = [r / r0, g / g0, b / b0];
  const bright = brightness(seen);
  return [seen[0] / bright, seen[1] / bright, seen[2] / bright];
}

/** The same for the styles: "255 214 170". The strongest part is full. */
export function screenColor(light: Rgb): string {
  const most = Math.max(...light);
  return light
    .map((part) => Math.round(255 * (part / most) ** (1 / 2.2)))
    .join(" ");
}

/** The slider's track, from warm to cool. */
export const warmthTrack: string = Array.from({ length: 9 }, (_, i) => {
  const warmth = kelvin.min + ((kelvin.max - kelvin.min) * i) / 8;
  return `rgb(${screenColor(lightOf(warmth))})`;
}).join();

/**
 * The lamp stands between two of the places it was drawn at: the first of
 * them, and the share of the second. The first has the rest.
 */
export function betweenStops(deg: number): [stop: number, share: number] {
  const last = lampStops.length - 2;
  const after = lampStops.findIndex((stop) => deg <= stop);
  const stop = after < 0 ? last : Math.min(Math.max(after - 1, 0), last);
  const from = lampStops[stop] ?? 0;
  const to = lampStops[stop + 1] ?? from + 1;
  return [stop, Math.min(1, Math.max(0, (deg - from) / (to - from)))];
}

/** How much of the steam shows: all of it from behind, nothing from in front. */
export const steamAt = (deg: number): number =>
  Math.abs(deg) < 105 ? Math.cos((deg * Math.PI) / 210) ** 2.4 : 0;
