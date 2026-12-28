import { postNames, type BoxName, type PostName } from "./pictures.ts";

// The month of the example as data (spec 0023.8). The words of its posts and
// messages stand in words.ts in the same order. All of it is invented.

/** The house: thirty windows, five across, from the reader's start. */
export const dayCount = 30;
export const columns = 5;

export const goals = ["launch", "ramadan", "nation"] as const;
export type Goal = (typeof goals)[number];

/** In the order of `lights` in pictures.ts: each kind is a colour of light. */
export const kinds = ["product", "making", "useful", "event"] as const;
export type Kind = (typeof kinds)[number];

export type Format = "image" | "video" | "set" | "story";

export interface Post {
  /** Its place in words.ts and in the results. It keeps it on any day. */
  id: number;
  day: number;
  kind: Kind;
  picture: PostName;
  format: Format;
  /** When it is published, from 0 to 23. */
  hour: number;
  /** Tied to a date, so it cannot move. */
  isFixed: boolean;
}
export type Month = readonly Post[];

type Row = readonly [number, Kind, PostName, Format, number, "fixed"?];
const monthOf = (rows: readonly Row[]): Month =>
  rows.map(([day, kind, picture, format, hour, fixed], id) => ({
    id,
    day,
    kind,
    picture,
    format,
    hour,
    isFixed: fixed === "fixed",
  }));

export const firstMonths: Readonly<Record<Goal, Month>> = {
  launch: monthOf([
    [1, "making", "almonds", "video", 20],
    [3, "useful", "jar", "image", 20],
    [5, "making", "pot", "video", 20],
    [7, "product", "tray", "image", 16],
    [9, "useful", "scale", "image", 20],
    [10, "making", "cut", "set", 20],
    [11, "event", "gifts", "story", 21],
    [12, "event", "box", "video", 20, "fixed"],
    [13, "product", "cut", "set", 20],
    [15, "useful", "tea", "image", 17],
    [18, "product", "box", "image", 20],
    [20, "making", "pot", "story", 8],
    [23, "useful", "jar", "image", 20],
    [26, "product", "tray", "image", 16],
    [29, "useful", "almonds", "set", 20],
  ]),
  ramadan: monthOf([
    [1, "event", "lantern", "image", 17, "fixed"],
    [2, "product", "tray", "set", 16],
    [4, "making", "pot", "video", 15],
    [6, "useful", "coffee", "image", 22],
    [8, "product", "box", "image", 22],
    [10, "useful", "jar", "image", 22],
    [13, "making", "almonds", "video", 15],
    [15, "product", "tea", "image", 22],
    [17, "useful", "scale", "story", 22],
    [19, "product", "cut", "set", 22],
    [21, "event", "gifts", "set", 22, "fixed"],
    [23, "making", "box", "video", 22],
    [25, "product", "gifts", "image", 22],
    [27, "useful", "coffee", "story", 22],
    [29, "event", "table", "image", 16, "fixed"],
  ]),
  nation: monthOf([
    [2, "product", "tray", "image", 16],
    [4, "making", "pot", "video", 20],
    [6, "useful", "scale", "image", 20],
    [8, "product", "box", "set", 20],
    [10, "making", "almonds", "video", 20],
    [13, "useful", "coffee", "image", 17],
    [15, "product", "cut", "image", 20],
    [17, "event", "gifts", "set", 20],
    [19, "making", "gifts", "video", 20],
    [21, "product", "table", "image", 10],
    [22, "event", "box", "story", 21, "fixed"],
    [23, "event", "table", "image", 9, "fixed"],
    [25, "product", "tea", "image", 17],
    [27, "useful", "jar", "image", 20],
    [30, "making", "tray", "set", 20],
  ]),
};

/** The post that is changed until it is approved. */
export const tones = ["formal", "simple", "local"] as const;
export type Tone = (typeof tones)[number];
export const lengths = ["full", "short"] as const;
export type Length = (typeof lengths)[number];
export const printNames = ["box", "cut", "tray"] as const;
export type PrintName = (typeof printNames)[number];
export const places = ["feed", "story", "x", "linkedin"] as const;
export type Place = (typeof places)[number];

/** Which letter box each message goes into. */
export const messageBoxes: readonly BoxName[] = [
  "us",
  "you",
  "us",
  "hide",
  "you",
  "us",
];

export const measures = ["reach", "saves", "chats"] as const;
export type Measure = (typeof measures)[number];

/** How well each post of the launch month did, 0 to 1. */
export const results: Readonly<Record<Measure, readonly number[]>> = {
  reach: [
    0.8, 0.22, 0.72, 0.42, 0.3, 0.5, 0.48, 1, 0.55, 0.34, 0.24, 0.4, 0.36, 0.38,
    0.32,
  ],
  saves: [
    0.28, 0.7, 0.3, 0.26, 0.62, 0.82, 0.12, 0.4, 0.44, 0.86, 0.3, 0.1, 1, 0.24,
    0.66,
  ],
  chats: [
    0.14, 0.2, 0.18, 0.46, 0.56, 0.16, 0.34, 0.9, 0.84, 0.28, 0.6, 0.19, 0.36,
    1, 0.3,
  ],
};

/**
 * The month after the report, changed by what it found: day and kind. It has no
 * pictures of its own yet, so report-state.ts lends it some.
 */
export const nextDays: readonly (readonly [number, Kind, Format])[] = [
  [2, "making", "video"],
  [4, "useful", "set"],
  [6, "product", "image"],
  [8, "making", "video"],
  [10, "product", "set"],
  [12, "useful", "image"],
  [14, "product", "video"],
  [16, "making", "video"],
  [18, "useful", "set"],
  [20, "product", "image"],
  [22, "event", "video"],
  [24, "useful", "image"],
  [26, "product", "image"],
  [28, "making", "video"],
  [30, "useful", "set"],
];

/** The place of a post's small picture in the row of thumbs. */
export const thumbOf = (picture: PostName): number =>
  postNames.indexOf(picture);
