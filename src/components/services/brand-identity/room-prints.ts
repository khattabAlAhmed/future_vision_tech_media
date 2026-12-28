import { marks, pathsOf, tiles, type Almond, type Pane } from "./almonds";
import { between, cssOf, dark, nameOn, type Paint } from "./color";
import { glassColors, type Identity } from "./glass";
import { arabicName, latinName, printThickness, type DrawnName } from "./names";
import type { WindowName } from "./pictures";
import type { FaceName } from "./room-faces";

// The prints of the room (spec 0023.6, AC-B3): the sign, the card and the two
// sides of the box, drawn from the same paths as the window on the page.

type Colors = Readonly<Partial<Record<Pane, Paint>>>;
type Pen = CanvasRenderingContext2D;

/** What a print needs to know besides the identity. */
export interface PrintWords {
  language: "ar" | "en";
  /** Under the name on the card. */
  trade: string;
  /** The page's own display face, as CSS names it. */
  font: string;
}

const paper: Paint = 0xfbf4e6;
const boxPaper: Paint = 0xfbf1dd;

/** Paths are the slow part, so each shape keeps its own once it is drawn. */
const kept = new Map<
  readonly Almond[],
  readonly { pane: Pane; path: Path2D }[]
>();
function pathsFor(almonds: readonly Almond[]) {
  const found = kept.get(almonds);
  if (found) return found;
  const made = pathsOf(almonds).map(({ pane, d }) => ({
    pane,
    path: new Path2D(d),
  }));
  kept.set(almonds, made);
  return made;
}

function drawAlmonds(
  pen: Pen,
  almonds: readonly Almond[],
  [x, y]: readonly [number, number],
  scale: number,
  colors: Colors,
) {
  pen.save();
  pen.translate(x, y);
  pen.scale(scale, scale);
  for (const { pane, path } of pathsFor(almonds)) {
    pen.fillStyle = cssOf(colors[pane] ?? dark);
    pen.fill(path);
  }
  pen.restore();
}

/** A name with its left edge at x and its baseline at y. */
function drawName(
  pen: Pen,
  name: DrawnName,
  [x, y]: readonly [number, number],
  scale: number,
  color: Paint,
) {
  pen.save();
  pen.translate(x - name.left * scale, y);
  pen.scale(scale, scale);
  pen.strokeStyle = cssOf(color);
  pen.fillStyle = cssOf(color);
  pen.lineWidth = name.stroke;
  pen.lineJoin = "miter";
  pen.miterLimit = 8;
  pen.stroke(new Path2D(name.lines));
  if (name.dots) pen.fill(new Path2D(name.dots));
  pen.restore();
}

function drawPattern(
  pen: Pen,
  shape: WindowName,
  width: number,
  size: number,
  colors: Colors,
) {
  for (let y = 1; (y - 1) * size < 1; y++)
    for (let x = 0; x * size < width; x++)
      drawAlmonds(pen, tiles[shape], [x * size, y * size], size, colors);
}

const arabic = arabicName(printThickness);
const latin = latinName(printThickness);

/** The sign's measures, in shares of its height. */
const signed = {
  name: 0.235,
  mark: 0.64,
  gap: 0.16,
  between: 0.18,
  edge: 0.17,
};

/**
 * The mark, the name in the language of the page, and the other name. Both
 * have one size, so one height and one stroke.
 */
function drawSign(
  pen: Pen,
  width: number,
  { shape, ...glass }: Identity,
  { language }: PrintWords,
) {
  const [a, b, c] = [
    glassColors[glass.a],
    glassColors[glass.b],
    glassColors[glass.c],
  ];
  const ink = nameOn(a);
  const [first, second] = language === "ar" ? [arabic, latin] : [latin, arabic];
  const length =
    signed.mark +
    signed.gap +
    (first.width + second.width) * signed.name +
    signed.between;
  const scale = Math.min((width - signed.edge * 2) / length, 1.1);
  const size = signed.name * scale;
  const baseline = 0.5 + 0.7 * size;
  const start = (width - length * scale) / 2;

  pen.fillStyle = cssOf(a);
  pen.fillRect(0, 0, width, 1);
  /** Where a part begins that has `before` ahead of it, in reading order. */
  const placed = (before: number, own: number) =>
    language === "ar"
      ? width - start - (before + own) * scale
      : start + before * scale;
  const afterMark = signed.mark + signed.gap;
  drawAlmonds(
    pen,
    marks[shape],
    [placed(0, signed.mark) + (signed.mark * scale) / 2, 0.5],
    (signed.mark * scale) / 2,
    { a: b, b: c, c: b },
  );
  drawName(
    pen,
    first,
    [placed(afterMark, first.width * signed.name), baseline],
    size,
    ink,
  );
  drawName(
    pen,
    second,
    [
      placed(
        afterMark + first.width * signed.name + signed.between,
        second.width * signed.name,
      ),
      baseline,
    ],
    size,
    ink,
  );
}

function drawCard(
  pen: Pen,
  width: number,
  { shape, ...glass }: Identity,
  { language, trade, font }: PrintWords,
) {
  const isArabic = language === "ar";
  const placed = (x: number, own = 0) => (isArabic ? width - x - own : x);
  const colors = {
    a: glassColors[glass.a],
    b: glassColors[glass.b],
    c: glassColors[glass.c],
  };
  pen.fillStyle = cssOf(paper);
  pen.fillRect(0, 0, width, 1);
  pen.fillStyle = cssOf(colors.a);
  pen.fillRect(placed(width - 0.1, 0.1), 0, 0.1, 1);
  drawAlmonds(pen, marks[shape], [placed(0.41), 0.315], 0.235, colors);
  const name = isArabic ? arabic : latin;
  const size = 0.1;
  drawName(
    pen,
    name,
    [placed(0.18, name.width * size), isArabic ? 0.8 : 0.76],
    size,
    dark,
  );
  // A font under one pixel is not drawn, so the text has units of its own.
  pen.save();
  pen.scale(0.01, 0.01);
  pen.fillStyle = cssOf(dark);
  pen.direction = isArabic ? "rtl" : "ltr";
  pen.textAlign = "left";
  pen.font = `500 ${isArabic ? 10 : 9.4}px ${font}`;
  pen.fillText(trade, isArabic ? 21 : 18, isArabic ? 80 : 90);
  pen.restore();
}

/** The band across the box: where it starts, and how high it is. */
const band = { top: 0.55, height: 0.27 };

function drawBoxFront(
  pen: Pen,
  width: number,
  { shape, ...glass }: Identity,
  { language }: PrintWords,
) {
  const colors = {
    a: glassColors[glass.a],
    b: glassColors[glass.b],
    c: glassColors[glass.c],
  };
  pen.fillStyle = cssOf(boxPaper);
  pen.fillRect(0, 0, width, 1);
  drawPattern(pen, shape, width, width / 3, colors);
  pen.fillStyle = cssOf(colors.a);
  pen.fillRect(0, band.top, width, band.height);
  const name = language === "ar" ? arabic : latin;
  const size = Math.min((width * 0.74) / name.width, 0.19 / 2.9);
  drawName(
    pen,
    name,
    [(width - name.width * size) / 2, band.top + band.height / 2 + 0.68 * size],
    size,
    nameOn(colors.a),
  );
}

/** The side of the box, tone on tone. `size` is a tile of its front. */
function drawBoxSide(
  pen: Pen,
  width: number,
  { shape, a }: Identity,
  size: number,
) {
  const ground = glassColors[a];
  const tone = between(ground, nameOn(ground), 0.2);
  pen.fillStyle = cssOf(ground);
  pen.fillRect(0, 0, width, 1);
  drawPattern(pen, shape, width, size, { a: tone, b: tone, c: tone });
  pen.fillStyle = cssOf(ground);
  pen.fillRect(0, band.top, width, band.height);
}

/** Draws one face over the whole of its canvas. */
export function drawFace(
  face: FaceName,
  pen: Pen,
  identity: Identity,
  words: PrintWords,
  ratios: Readonly<Record<FaceName, number>>,
): void {
  const width = ratios[face];
  const { canvas } = pen;
  // One unit is the height of the face.
  pen.setTransform(canvas.width / width, 0, 0, canvas.height, 0, 0);
  switch (face) {
    case "sign":
      return drawSign(pen, width, identity, words);
    case "card":
      return drawCard(pen, width, identity, words);
    case "boxFront":
      return drawBoxFront(pen, width, identity, words);
    case "boxSide":
      return drawBoxSide(pen, width, identity, ratios.boxFront / 3);
  }
}
