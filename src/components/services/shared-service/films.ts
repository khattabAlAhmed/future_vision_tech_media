import type { ServiceGlyph } from "@/lib/brand/glyph-names";

import type { Box } from "../shared/pictures";

// Which pieces have a film of themselves being made (spec 0023.9), by the
// service's `glyph`. `npm run art:stages -- <glyph>` draws the files into
// public/art/stages/<glyph>/, and one entry here puts the film on the page.
// `films.test.ts` holds the files to it. A piece without an entry shows its
// finished picture.

export type StageTheme = "dark" | "light";

export interface StageFilm {
  /** The size of a frame. A phone's own frames are half of it. */
  width: number;
  height: number;
  /** The frames where the film itself rests, from the empty base to the end. */
  rests: readonly number[];
  /** How many frames the loop at the end has; none for a piece that stands. */
  run: number;
  /** A Seen piece stands in a dark room in both themes, so it has one. */
  themes: readonly StageTheme[];
  /** The piece itself inside its picture: left, top, width and height. */
  box: Box;
  /** What the finished picture shows. */
  alt: { ar: string; en: string };
}

const sixRests = [0, 8, 16, 24, 32, 40] as const;

export const stageFilms: Readonly<Partial<Record<ServiceGlyph, StageFilm>>> = {
  design: {
    width: 960,
    height: 720,
    rests: sixRests,
    run: 0,
    themes: ["dark", "light"],
    box: [0.12, 0.08, 0.71, 0.87],
    alt: {
      ar: "لوح رسم عليه فرجار نحاسي وزهرة هندسية من ست بتلات.",
      en: "A drawing board with a brass compass and a geometric rose of six petals.",
    },
  },
  motion: {
    width: 960,
    height: 720,
    rests: sixRests,
    run: 8,
    themes: ["dark"],
    box: [0.144, 0.143, 0.72, 0.782],
    alt: {
      ar: "أسطوانة من ألواح زجاجية ملونة، على كل لوح رسم في وضع مختلف، وتظهر الحركة عند تشغيلها.",
      en: "A drum of coloured glass panes, each with a drawing in a different position. When it runs, the drawing moves.",
    },
  },
};

/** Where the files of a piece lie. */
export const filmFolder = (glyph: string): string => `/art/stages/${glyph}`;

/** The finished picture in its two widths. */
export const restWidths = { wide: 1440, phone: 960 } as const;

/** The most the files may weigh, in bytes (AC-I17). */
export const filmBudgets = {
  rest: { wide: 130 * 1024, phone: 60 * 1024 },
  film: { wide: 600 * 1024, phone: 250 * 1024 },
} as const;
