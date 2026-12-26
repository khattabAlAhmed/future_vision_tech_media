import { pictureIn, type Box, type Point } from "../shared/pictures.ts";

// The page's pictures (spec 0023.3, AC-M13): where each file is, how large and
// how heavy it may be, and where the parts the page works with lie. `npm run
// art:apps` makes the files from this list, and pictures.test.ts holds them
// to it.

const picture = pictureIn("apps");

const garage = (name: string) => ({
  small: picture(`garage-${name}-720`, 720, 540),
  large: picture(`garage-${name}-1440`, 1440, 1080),
});

/**
 * The service center: lit in each theme, and with the light out. Its edges
 * fade into the page's own ground. The dark ones were drawn on ink 950.
 */
export const garagePictures = {
  light: garage("light"),
  dark: garage("dark"),
  off: garage("off"),
} as const;

/** The same places in all of them, from 0 to 1 of the picture. */
export const garagePlaces = {
  /** All that is solid in it. */
  box: [0.0797, 0.0795, 0.8773, 0.9414] as Box,
  /** The lamp the wire ends at. */
  lamp: [0.4426, 0.0922] as Point,
  door: [0.2877, 0.4563, 0.6567, 0.7958] as Box,
  /** How far down the ground lies. */
  ground: 0.8956,
} as const;

/** The phone the sample app runs in, cut out, with an empty screen. */
export const phonePicture = {
  ...picture("phone", 900, 1800),
  body: [0.0495, 0.0315, 0.9505, 0.9685] as Box,
  screen: [0.0883, 0.0509, 0.9117, 0.9491] as Box,
  /** The corners of its body, as a share of the picture's width. */
  radius: 0.0901,
} as const;

export const partNames = ["oil", "tire", "battery"] as const;
export type PartName = (typeof partNames)[number];

/** What each of the sample's services works on. Drawn on the sample's pale coral tile. */
export const partPictures = {
  oil: picture("oil", 420, 420),
  tire: picture("tire", 420, 420),
  battery: picture("battery", 420, 420),
} as const;

/** The most each file may weigh, in bytes. */
export const pictureBudgets = {
  garageSmall: 45 * 1024,
  garageLarge: 90 * 1024,
  phone: 50 * 1024,
  part: 16 * 1024,
} as const;
