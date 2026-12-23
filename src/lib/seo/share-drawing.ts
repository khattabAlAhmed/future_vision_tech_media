import {
  line,
  type ArtFill,
  type ArtPoint,
  type ArtShape,
  type ArtStroke,
} from "@/components/brand/art/kit";
import { shapes as builtShapes } from "@/components/brand/emblems/built-emblem";
import { shapes as seenShapes } from "@/components/brand/emblems/seen-emblem";
import { brandHex } from "@/lib/brand/colors";
import { markBody } from "@/lib/brand/mark-svg";

import type { ShareKind } from "./share-art";
import { shareImageSize } from "./share-image";

// The pictures on the art share images (spec 0020.4, AC-Y7), as SVG text:
// the site's own emblem shapes, in literal colours. `dir` only picks the
// side the art stands on; no emblem is ever mirrored.

const { width: W, height: H } = shareImageSize;

interface Palette {
  fill: Partial<Record<ArtFill, string>>;
  stroke: Record<ArtStroke, string>;
  fillOpacity: number;
}

// The dark theme's `--art-*` tokens per rendering, as art.css maps them.
const drawn: Palette = {
  fill: {
    light: brandHex["turquoise-400"],
    dark: brandHex["teal-700"],
    lead: brandHex["ink-950"],
  },
  stroke: {
    line: brandHex["turquoise-400"],
    note: brandHex["amber-400"],
    lead: brandHex["ink-950"],
  },
  fillOpacity: 1,
};

const lit: Palette = {
  fill: {
    dark: brandHex["teal-700"],
    "glass-1": brandHex["coral-400"],
    "glass-2": brandHex["amber-400"],
    "glass-3": brandHex["turquoise-400"],
    "glass-4": brandHex["teal-700"],
    "glass-5": brandHex["paper-50"],
  },
  stroke: {
    line: brandHex["ink-950"],
    note: brandHex["amber-400"],
    lead: brandHex["ink-950"],
  },
  fillOpacity: 0.85,
};

const n = (value: number) => String(Math.round(value * 10) / 10);
const points = (list: readonly ArtPoint[]) =>
  list.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");

function drawShape(shape: ArtShape, palette: Palette, stroke: number): string {
  const paint = (fill?: ArtFill, line?: ArtStroke) =>
    [
      `fill="${(fill && palette.fill[fill]) ?? "none"}"`,
      fill && palette.fillOpacity < 1
        ? `fill-opacity="${palette.fillOpacity}"`
        : "",
      line
        ? `stroke="${palette.stroke[line]}" stroke-width="${n(stroke)}" stroke-linejoin="round" stroke-linecap="round"`
        : "",
    ].join(" ");
  return [
    ...shape.polys.map(
      (poly) =>
        `<${poly.closed ? "polygon" : "polyline"} points="${points(poly.points)}" ${paint(poly.fill, poly.stroke)}/>`,
    ),
    ...(shape.circles ?? [])
      .filter((circle) => circle.fill ?? circle.stroke)
      .map(
        (circle) =>
          `<circle cx="${n(circle.cx)}" cy="${n(circle.cy)}" r="${n(circle.r)}" ${paint(circle.fill, circle.stroke)}/>`,
      ),
    ...(shape.arcs ?? []).map((arc) => {
      const at = (degrees: number) => {
        const t = (degrees * Math.PI) / 180;
        return `${n(arc.cx + arc.r * Math.cos(t))} ${n(arc.cy - arc.r * Math.sin(t))}`;
      };
      const large = Math.abs(arc.to - arc.from) > 180 ? 1 : 0;
      return `<path d="M${at(arc.from)}A${n(arc.r)} ${n(arc.r)} 0 ${large} 0 ${at(arc.to)}" ${paint(undefined, arc.stroke)}/>`;
    }),
  ].join("");
}

const draw = (shapes: readonly ArtShape[], palette: Palette, stroke: number) =>
  shapes.map((shape) => drawShape(shape, palette, stroke)).join("");

/** The mark, `width` px wide, centred on a point. */
const mark = (x: number, y: number, width: number) =>
  `<g transform="translate(${x} ${y}) scale(${width / 2})">${markBody()}</g>`;

/** The blueprint V on its grid, which runs on under the words. */
function built(x: number): string {
  const scale = 0.96;
  const all = builtShapes({ leaders: false });
  const isGrid = (shape: ArtShape) => shape.part === "grid";
  const grid = draw(all.filter(isGrid), drawn, 1);
  // The board is 960 wide, 40 grid cells, so its copies meet with no seam.
  const tiles = [-960, 0, 960]
    .map((offset) => `<g transform="translate(${offset} 0)">${grid}</g>`)
    .join("");
  return `<g transform="translate(${x} ${H / 2}) scale(${scale}) translate(-515 -372)"><g opacity="0.1">${tiles}</g>${draw(
    all.filter((shape) => !isGrid(shape)),
    drawn,
    3,
  )}</g>`;
}

/** The qamariya over its glow, standing on the amber screen line. */
function seen(x: number): string {
  const window = seenShapes().filter((shape) => shape.part !== "screen");
  const glass = draw(window, lit, 3);
  const panes = window.map(({ kind, polys }) => ({
    kind,
    polys: polys.map((poly) => ({ ...poly, stroke: undefined })),
  }));
  const glow = [
    [1.08, 0.06],
    [1.04, 0.12],
  ]
    .map(
      ([size, opacity]) =>
        `<g opacity="${opacity}" transform="translate(480 470) scale(${size}) translate(-480 -470)">${draw(panes, { ...lit, fillOpacity: 1 }, 0)}</g>`,
    )
    .join("");
  const screen = line(
    [
      [0, SCREEN_Y],
      [W, SCREEN_Y],
    ],
    { stroke: "note" },
  );
  return `<g transform="translate(${x} 430) scale(1.04) translate(-480 -470)">${glow}${glass}</g>${drawShape(screen, lit, 3)}`;
}

/** Where the Seen picture's screen line runs; the name sits under it. */
export const SCREEN_Y = 545;

/** The whole 1200 by 630 picture, without its words. */
export function shareDrawing(kind: ShareKind, dir: "rtl" | "ltr"): string {
  // The words lead, so the art stands on the far side of the reading start.
  const side = (inset: number) => (dir === "rtl" ? inset : W - inset);
  const art =
    kind === "built"
      ? built(side(350))
      : kind === "seen"
        ? seen(side(400))
        : mark(side(355), H / 2, 560);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${brandHex["ink-950"]}"/>${art}</svg>`;
}
