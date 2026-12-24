// The words the two worlds are written in (spec 0022): everything is a list
// of boxes. Units: a tower house is about 0.6 wide. x is right, y is up, z is
// toward the viewer. Pure data, no drawing.

export const material = {
  tile: 0,
  brick: 1,
  gypsum: 2,
  mud: 3,
  rock: 4,
  stone: 5,
  leaf: 6,
  water: 7,
  trunk: 8,
  gate: 9,
  glass: 10,
  carved: 11,
  coral: 12,
  wood: 13,
  light: 14,
  quartz: 15,
  najd: 16,
} as const;

export type Material = (typeof material)[keyof typeof material];

/**
 * What a click does. Nothing ever breaks: things light up, lift, grow, sway
 * or turn (AC-6). The numbers are the `kind` in the shader's reaction.
 */
export const reaction = {
  wave: 1,
  grow: 2,
  sway: 3,
  sea: 4,
  keys: 5,
  turn: 6,
  carve: 7,
} as const;

export type Reaction = (typeof reaction)[keyof typeof reaction];

/** Seconds a reaction takes, from rest to rest. */
export const reactionSeconds = 2.4;

export type WorldName = "yemen" | "saudi";

export type LandmarkKey =
  | "sanaa"
  | "shibam"
  | "hajar"
  | "marib"
  | "aden"
  | "socotra"
  | "riyadh"
  | "asir"
  | "alula"
  | "diriyah"
  | "jeddah"
  | "ahsa";

export interface Place {
  key: LandmarkKey;
  react: Reaction;
  x: number;
  z: number;
  /** The level of the ground it stands on. */
  base: number;
  /** Flattens the ground under it, and is the reach of a pick. */
  r: number;
  /** How tall it is. */
  h: number;
  /** Ground tiles near it that stay dry although the sea is there. */
  isDry?: (dx: number, dz: number) => boolean;
  /** Where its wave of light starts, from its middle. */
  ringAt?: readonly [number, number];
}

export interface Turn {
  yaw?: number;
  tilt?: number;
  /** 0 to 1: how much narrower the top is than the foot. */
  taper?: number;
}

export interface HouseStyle {
  floor?: number;
  material?: Material;
  yaw?: number;
  /** How much narrower each floor is than the one under it. */
  lean?: number;
  whiteTop?: boolean;
  room?: boolean;
}

/** What a world file builds with. */
export interface Kit {
  places: readonly Place[];
  /** Everything put after this belongs to that place. */
  start: (index: number) => Place;
  /** One box: its middle, its half sizes and what it is made of. */
  put: (
    x: number,
    y: number,
    z: number,
    hx: number,
    hy: number,
    hz: number,
    made: Material,
    turn?: Turn,
  ) => void;
  /** A tower house: floors with a white line between them. */
  house: (
    x: number,
    y: number,
    z: number,
    width: number,
    depth: number,
    floors: number,
    style?: HouseStyle,
  ) => void;
  /** Eight sides from two boxes: towers and minarets. */
  round: (
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    made: Material,
    taper?: number,
  ) => void;
}

/** The same "random" number every time for the same two numbers. */
export function seeded(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
