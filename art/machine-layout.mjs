// The one place the sizes of the Custom systems machine live (spec 0023.5). The
// scenes read them as defines, and a test holds the page's pictures.ts to them.
// One unit is 100 pixels of the wide machine's own picture. A box is
// [left, top, right, bottom], from the top left corner of its picture.

/** @typedef {readonly [number, number, number, number]} Box */
/** @typedef {readonly [number, number]} Point */

const round4 = (/** @type {number} */ value) => +value.toFixed(4);

/**
 * @param {object} sizes
 * @param {number} sizes.w
 * @param {number} sizes.h
 * @param {Box} sizes.body The solid body
 * @param {number} sizes.nose
 * @param {number} sizes.band
 * @param {number} sizes.bandR
 * @param {number} sizes.corner
 * @param {number} sizes.lip
 * @param {number} sizes.cols
 * @param {number} sizes.rows
 * @param {number} sizes.left
 * @param {number} sizes.top
 * @param {number} sizes.bayH
 * @param {number} sizes.gapX
 * @param {number} sizes.gapY
 * @param {number} sizes.gapStrip
 * @param {number} sizes.stripH
 * @param {number} sizes.gapLine
 * @param {number} sizes.railR
 */
function machine(sizes) {
  const { w, body, band, cols, rows, left, top, bayH, gapX, gapY } = sizes;
  const bayW = (w - 2 * left - gapX * (cols - 1)) / cols;
  const bays = Array.from({ length: cols * rows }, (_, i) => {
    const x = left + (i % cols) * (bayW + gapX);
    const y = top + Math.floor(i / cols) * (bayH + gapY);
    return /** @type {Box} */ ([x, y, x + bayW, y + bayH]);
  });
  const stripTop = top + rows * bayH + (rows - 1) * gapY + sizes.gapStrip;
  const strip = /** @type {Box} */ ([
    left,
    stripTop,
    w - left,
    stripTop + sizes.stripH,
  ]);
  /** The brass line between the bays and the console. */
  const line = strip[3] + sizes.gapLine;
  const inner = band + 0.05;
  const desk = /** @type {Box} */ ([
    body[0] + inner,
    line + 0.08,
    body[2] - inner,
    body[3] - inner,
  ]);
  return { ...sizes, bayW, bays, strip, line, console: desk };
}

export const wide = machine({
  w: 19.2,
  h: 13.2,
  body: [0.22, 0.2, 18.98, 12.7],
  nose: 0.42,
  band: 0.47,
  bandR: 0.14,
  corner: 1.06,
  lip: 0.13,
  cols: 3,
  rows: 2,
  left: 0.94,
  top: 0.92,
  bayH: 3.12,
  gapX: 0.7,
  gapY: 0.68,
  gapStrip: 0.56,
  stripH: 1.28,
  gapLine: 0.44,
  railR: 0.064,
});
/** The one for phones. */
export const tall = machine({
  w: 10,
  h: 17.8,
  body: [0.16, 0.16, 9.84, 17.36],
  nose: 0.27,
  band: 0.3,
  bandR: 0.105,
  corner: 0.84,
  lip: 0.105,
  cols: 2,
  rows: 3,
  left: 0.61,
  top: 0.62,
  bayH: 3.44,
  gapX: 0.54,
  gapY: 0.48,
  gapStrip: 0.5,
  stripH: 1.4,
  gapLine: 0.42,
  railR: 0.056,
});

/** @typedef {typeof wide} Machine */

const sizeOf = (/** @type {Box} */ box) => ({
  w: box[2] - box[0],
  h: box[3] - box[1],
});
const firstBay = (/** @type {Machine} */ { bays, strip }) => bays[0] ?? strip;

/** A plate's picture is exactly as large as the bay it drops into. */
export const boxes = {
  plate: sizeOf(firstBay(wide)),
  plateTall: sizeOf(firstBay(tall)),
  strip: sizeOf(wide.strip),
  stripTall: sizeOf(tall.strip),
};

/** The plate leaves `gap` all round; its frame is wider at the top, for a name. */
export const plateFrames = {
  plate: {
    gap: 0.05,
    side: 0.19,
    top: 0.34,
    foot: 0.15,
    round: 0.24,
    screenRound: 0.13,
  },
  plateTall: {
    gap: 0.045,
    side: 0.17,
    top: 0.42,
    foot: 0.13,
    round: 0.22,
    screenRound: 0.12,
  },
  strip: {
    gap: 0.05,
    side: 0.17,
    top: 0.36,
    foot: 0.13,
    round: 0.24,
    screenRound: 0.11,
  },
  stripTall: {
    gap: 0.045,
    side: 0.15,
    top: 0.44,
    foot: 0.13,
    round: 0.22,
    screenRound: 0.1,
  },
};

/** One stretch of rail, from a point to a point. */
const rail = (
  /** @type {number} */ x1,
  /** @type {number} */ y1,
  /** @type {number} */ x2,
  /** @type {number} */ y2,
) =>
  /** @type {[Point, Point]} */ ([
    [x1, y1],
    [x2, y2],
  ]);

/** The brass rails. They share their ends, so they can be walked. */
export function rails(/** @type {Machine} */ m) {
  const at = (/** @type {number} */ i) => m.bays[i] ?? m.strip;
  const [start, , end] = m.console;
  if (m.cols === 3) {
    const middle = (/** @type {number} */ i) => (at(i)[0] + at(i)[2]) / 2;
    const [c1, c2, c3] = [middle(0), middle(1), middle(2)];
    const g1 = (c1 + c2) / 2;
    const g2 = (c2 + c3) / 2;
    const y = (at(0)[3] + at(3)[1]) / 2;
    return [
      rail(c1, y, g1, y),
      rail(g1, y, c2, y),
      rail(c2, y, g2, y),
      rail(g2, y, c3, y),
      ...[c1, c2, c3].flatMap((c) => [
        rail(c, y, c, at(0)[3]),
        rail(c, y, c, at(3)[1]),
      ]),
      ...[g1, g2].flatMap((g) => [
        rail(g, y, g, m.strip[1]),
        rail(g, m.strip[3], g, m.line),
      ]),
      rail(start, m.line, g1, m.line),
      rail(g1, m.line, g2, m.line),
      rail(g2, m.line, end, m.line),
    ];
  }
  const x = m.w / 2;
  const row = (/** @type {number} */ i) => (at(2 * i)[1] + at(2 * i)[3]) / 2;
  return [
    rail(x, row(0), x, row(1)),
    rail(x, row(1), x, row(2)),
    rail(x, row(2), x, m.strip[1]),
    rail(x, m.strip[3], x, m.line),
    ...[0, 1, 2].flatMap((i) => [
      rail(x, row(i), at(2 * i)[2], row(i)),
      rail(x, row(i), at(2 * i + 1)[0], row(i)),
    ]),
    rail(start, m.line, x, m.line),
    rail(x, m.line, end, m.line),
  ];
}

/** Where each bay meets its rail, in the order of the bays, the strip last. */
export function ports(/** @type {Machine} */ m) {
  const last = /** @type {Point} */ ([m.w / 2, m.strip[1]]);
  const each = m.bays.map(
    (b, i) =>
      /** @type {Point} */ (
        m.cols === 3
          ? [(b[0] + b[2]) / 2, i < 3 ? b[3] : b[1]]
          : [i % 2 ? b[0] : b[2], (b[1] + b[3]) / 2]
      ),
  );
  return [...each, last];
}

/** A box or a point as parts of the machine's picture, from 0 to 1. */
export const fraction = (
  /** @type {Machine} */ m,
  /** @type {readonly number[]} */ place,
) => place.map((value, i) => round4(value / (i % 2 ? m.h : m.w)));

/** Where a plate lies in its picture, its screen, and the strip for its name. */
export function plateAnchors(
  /** @type {{ w: number, h: number }} */ { w, h },
  /** @type {typeof plateFrames.plate} */ { gap, side, top, foot },
) {
  const part = (
    /** @type {number} */ l,
    /** @type {number} */ t,
    /** @type {number} */ r,
    /** @type {number} */ b,
  ) => [l / w, t / h, r / w, b / h].map(round4);
  return {
    box: part(gap, gap, w - gap, h - gap),
    screen: part(gap + side, gap + top, w - gap - side, h - gap - foot),
    name: part(
      gap + side + 0.12,
      gap + 0.05,
      w - gap - side - 0.12,
      gap + top - 0.03,
    ),
  };
}

export const slat = { pitch: 0.36, count: 4 };
/** The button standing out, then pressed in. */
export const buttonParts = /** @type {const} */ (["button-up", "button-down"]);

/**
 * The parts beside the machine, at its own scale: how large their pictures are,
 * and where their middle stands in them (from the top left corner).
 */
export const parts = {
  shutter: {
    w: wide.bayW,
    h: slat.pitch * slat.count,
    c: [wide.bayW / 2, (slat.pitch * slat.count) / 2],
  },
  foot: { w: wide.bayW, h: 0.86, c: [wide.bayW / 2, 0.24] },
  lock: { w: 2.4, h: 2.4, c: [1.13, 1.12] },
  key: { w: 1.3333, h: 2, c: [0.6, 1.42] },
  button: { w: 2.4, h: 2.4, c: [1.12, 1.1] },
  slot: { w: 4.8, h: 1.05, c: [2.36, 0.48] },
  roller: { w: 14, h: 1.5, c: [7, 0.7] },
  dial: { w: 6, h: 6, c: [3, 3] },
  needle: { w: 1.2, h: 3, c: [0.58, 2.2] },
};

// ------------------------------------------------- the sizes, for the scenes
const float = (/** @type {number} */ value) => {
  const text = String(round4(value));
  return /[.e]/.test(text) ? text : `${text}.`;
};
const vec2 = (/** @type {number} */ x, /** @type {number} */ y) =>
  `vec2(${float(x)}, ${float(y)})`;

export function machineDefines(/** @type {Machine} */ m) {
  const middle = (/** @type {Box} */ b) =>
    vec2((b[0] + b[2] - m.w) / 2, (m.h - b[1] - b[3]) / 2);
  const half = (/** @type {Box} */ b) =>
    vec2((b[2] - b[0]) / 2, (b[3] - b[1]) / 2);
  const first = firstBay(m);
  const last = m.bays.at(-1) ?? first;
  return {
    PIC_W: float(m.w),
    PIC_H: float(m.h),
    BODY_C: middle(m.body),
    BODY_H: half(m.body),
    CORNER: float(m.corner),
    NOSE: float(m.nose),
    BAND: float(m.band),
    BAND_R: float(m.bandR),
    LIP: float(m.lip),
    COLS: float(m.cols),
    ROWS: float(m.rows),
    PITCH: vec2(m.bayW + m.gapX, m.bayH + m.gapY),
    BAYS_C: middle([first[0], first[1], last[2], last[3]]),
    BAY_H: half(first),
    STRIP_C: middle(m.strip),
    STRIP_H: half(m.strip),
    LINE_Y: float(m.h / 2 - m.line),
    RAIL_R: float(m.railR),
  };
}

export function plateDefines(
  /** @type {{ w: number, h: number }} */ { w, h },
  /** @type {typeof plateFrames.plate} */ frame,
) {
  const left = frame.gap + frame.side;
  const top = frame.gap + frame.top;
  const right = w - left;
  const bottom = h - frame.gap - frame.foot;
  return {
    PIC_W: float(w),
    PIC_H: float(h),
    PLATE_H: vec2(w / 2 - frame.gap, h / 2 - frame.gap),
    PLATE_R: float(frame.round),
    SCREEN_R: float(frame.screenRound),
    SCREEN_C: vec2((left + right - w) / 2, (h - top - bottom) / 2),
    SCREEN_H: vec2((right - left) / 2, (bottom - top) / 2),
    SIDE: float(frame.side),
    TOP: float(frame.top),
    FOOT: float(frame.foot),
  };
}

export const partDefines = (
  /** @type {{ w: number, h: number, c: number[] }} */ { w, h, c },
) => {
  const [x = 0, y = 0] = c;
  return {
    PIC_W: float(w),
    PIC_H: float(h),
    PIC_AT: vec2(w / 2 - x, y - h / 2),
  };
};
