import { ArtFrame } from "@/components/brand/art/art-frame";
import { edge, fixed, go, round } from "@/components/brand/art/geometry";
import {
  angleMark,
  dimension,
  leader,
  line,
  plate,
  plateCorners,
  type ArtPoint,
  type ArtShape,
  type PlateCorners,
} from "@/components/brand/art/kit";
import { ArtShapes, type Rendering } from "@/components/brand/art/render";
import type { Dictionary } from "@/lib/i18n/dictionary";

// The website scene (spec 0020.2, AC-S3): three stacked plates (layout,
// content, code) with dimension lines between them and the plate's own
// angle marked. On a 640 by 480 board; the content plate is the main plate
// and sits inside the 320 by 320 card crop. At `full`, hovering the scene
// spreads the plates apart (art.css).

const WIDTH = 300;
const THICKNESS = 12;
const STEP = 90;
const CENTER_X = 320;
const TOP_Y = 40;

const layers = ["layout", "content", "code"] as const;
type WebLayer = (typeof layers)[number];

/** The top corners of each plate, top (layout) to bottom (code). */
function cornersOf(index: number): PlateCorners {
  const unit = plateCorners([0, 0], WIDTH);
  const half = unit.bottom[1];
  return plateCorners([CENTER_X, TOP_Y + half + index * STEP], WIDTH);
}

/** A point on a plate's top face: `u` along left to top, `v` along left to bottom. */
function onFace(c: PlateCorners, u: number, v: number): ArtPoint {
  return [
    c.left[0] + u * (c.top[0] - c.left[0]) + v * (c.bottom[0] - c.left[0]),
    c.left[1] + u * (c.top[1] - c.left[1]) + v * (c.bottom[1] - c.left[1]),
  ];
}

const DIM_X = 580;

/** Where each label's leader ends, west of its plate (board units). */
export function webLabelAnchors(): Record<WebLayer, ArtPoint> {
  const at = (i: number): ArtPoint => {
    const { left } = cornersOf(i);
    return [left[0] - 34, left[1] + 4];
  };
  return { layout: at(0), content: at(1), code: at(2) };
}

export function shapes(): ArtShape[] {
  const [layout, content, code] = [0, 1, 2].map(cornersOf) as [
    PlateCorners,
    PlateCorners,
    PlateCorners,
  ];

  const centerOf = (c: PlateCorners): ArtPoint => [
    CENTER_X,
    (c.top[1] + c.bottom[1]) / 2,
  ];
  const codePlate = plate(centerOf(code), WIDTH, THICKNESS, {
    solid: false,
    part: "code",
    order: 0,
  });
  const contentPlate = plate(centerOf(content), WIDTH, THICKNESS, {
    solid: false,
    part: "content",
    order: 1,
    main: true,
  });
  const layoutPlate = plate(centerOf(layout), WIDTH, THICKNESS, {
    part: "layout",
    order: 2,
  });

  // Text bars on the visible band of the content plate, along its lower
  // right edge, and a layout grid cut into the top plate.
  const contentBars = [0.82, 0.9].map((v) =>
    line([onFace(content, 0.45, v), onFace(content, 0.9, v)], {
      stroke: "line",
      part: "content",
      order: 3,
    }),
  );
  const layoutGrid = [
    line([onFace(layout, 0, 0.3), onFace(layout, 1, 0.3)], {
      stroke: "lead",
      part: "layout",
      order: 4,
    }),
    line([onFace(layout, 0.4, 0.3), onFace(layout, 0.4, 1)], {
      stroke: "lead",
      part: "layout",
      order: 4,
    }),
  ];

  // Notes: leaders to the labels, extension lines, the gap dimensions and
  // the plate's angle (35.7 degrees, the V's own edge).
  const anchors = webLabelAnchors();
  const leaders = layers.map((name, i) => {
    const { left } = cornersOf(i);
    const end = anchors[name];
    return leader([left, [end[0] + 6, left[1]]], { order: 5 + i });
  });
  const rights = [layout.right, content.right, code.right];
  const extensions = rights.map((right, i) =>
    leader([right, [DIM_X + 10, right[1]]], { order: 5 + i }),
  );
  const gaps = rights.slice(1).map((right, i) => {
    const above = rights[i] ?? right;
    return dimension([DIM_X, above[1]], [DIM_X, right[1]], 6, { order: 8 });
  });
  const angle = [
    leader([layout.right, go(layout.right, edge.a, 60)], { order: 8 }),
    angleMark(layout.right, 0, edge.a, 44, { order: 9 }),
  ];

  return [
    codePlate,
    contentPlate,
    ...contentBars,
    layoutPlate,
    ...layoutGrid,
    ...leaders,
    ...extensions,
    ...gaps,
    ...angle,
  ];
}

/** The angle label next to the arc (Latin digits, from the geometry). */
export const webAngleLabel = `${edge.a.toFixed(1)}°`;

export function WebScene({
  words,
  rendering = "drawn",
  crop = false,
  deferred = false,
  className,
}: {
  /** `dictionary.art`, in the page's language. */
  words: Dictionary["art"];
  rendering?: Rendering;
  crop?: boolean;
  deferred?: boolean;
  className?: string;
}) {
  const labels = words.scenes.web;
  const anchors = webLabelAnchors();
  const [angleX, angleY] = round(cornersOf(0).right);
  return (
    <ArtFrame
      name="web"
      layer="scene"
      rendering={rendering}
      crop={crop}
      deferred={deferred}
      className={className}
    >
      <ArtShapes shapes={shapes()} rendering={rendering} />
      {layers.map((name) => {
        const [x, y] = round(anchors[name]);
        return (
          <text key={name} className="art-label" data-side="west" x={x} y={y}>
            {labels[name]}
          </text>
        );
      })}
      <text
        className="art-label"
        x={fixed(angleX + 50)}
        y={fixed(angleY - 10)}
        direction="ltr"
      >
        {webAngleLabel}
      </text>
    </ArtFrame>
  );
}
