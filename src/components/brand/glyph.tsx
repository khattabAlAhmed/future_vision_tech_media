import { cn } from "@/lib/cn";

import { round, type GlyphPoint } from "./art/geometry";
import {
  directionalGlyphs,
  glyphNames,
  glyphShapes,
  type GlyphName,
} from "./glyphs/shapes";
import { MARK_GRID, markShapes, type MarkShape } from "./marks/shapes";

export type { GlyphName } from "./glyphs/shapes";

const sizes = { sm: 16, md: 20, lg: 24 } as const;

export interface GlyphProps {
  name: GlyphName;
  size?: keyof typeof sizes;
  /** Accessible name. Without it the glyph is decoration and hidden. */
  label?: string;
  className?: string;
}

const points = (list: readonly GlyphPoint[]): string =>
  list.map((point) => round(point).join(",")).join(" ");

/** The smallest a mark is ever shown (spec 0020, AC-3). */
const MARK_MIN = 24;

/**
 * A mark on the 48 grid (spec 0020.1, AC-K4): a 2px screen stroke in
 * currentColor and one solid facet in the V's light tone (currentColor
 * where no site CSS loads, such as the Studio).
 */
function Mark({
  name,
  shape,
  label,
  className,
}: {
  name: GlyphName;
  shape: MarkShape;
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${MARK_GRID} ${MARK_GRID}`}
      width={MARK_MIN}
      height={MARK_MIN}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="miter"
      strokeLinecap="butt"
      data-glyph={name}
      data-mark=""
      className={cn(
        "shrink-0",
        directionalGlyphs.has(name) && "rtl:-scale-x-100",
        className,
      )}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true, focusable: false })}
    >
      <polygon
        points={points(shape.facet)}
        fill="var(--art-face-light, currentColor)"
        stroke="none"
      />
      {shape.polygons?.map((polygon, i) => (
        <polygon
          key={`p${i}`}
          points={points(polygon)}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {shape.lines?.map((line, i) => (
        <polyline
          key={`l${i}`}
          points={points(line)}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

/**
 * One of our own brand glyphs (spec 0019.2): drawn from the logo V's angles
 * on a 24 grid, a 1.5px stroke in currentColor, at most one facet at 20%.
 * Only `arrow` and `arrow-out` mirror in RTL; the rest never do. A server
 * component with no client code, so it also renders in the Studio.
 */
export function Glyph({ name, size = "md", label, className }: GlyphProps) {
  const mark = markShapes[name];
  if (mark) {
    return (
      <Mark name={name} shape={mark} label={label} className={className} />
    );
  }
  const shape = glyphShapes[name];
  const px = sizes[size];
  return (
    <svg
      viewBox="0 0 24 24"
      width={px}
      height={px}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="miter"
      strokeLinecap="butt"
      data-glyph={name}
      className={cn(
        "shrink-0",
        directionalGlyphs.has(name) && "rtl:-scale-x-100",
        className,
      )}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true, focusable: false })}
    >
      {shape.facet ? (
        <polygon
          points={points(shape.facet)}
          fill="currentColor"
          fillOpacity={0.2}
          stroke="none"
        />
      ) : null}
      {shape.polygons?.map((polygon, i) => (
        <polygon
          key={`p${i}`}
          points={points(polygon)}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {shape.lines?.map((line, i) => (
        <polyline
          key={`l${i}`}
          points={points(line)}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {shape.circles?.map((circle, i) =>
        circle.filled ? (
          <circle
            key={`c${i}`}
            cx={circle.cx}
            cy={circle.cy}
            r={circle.r}
            fill="currentColor"
            stroke="none"
          />
        ) : (
          <circle
            key={`c${i}`}
            cx={circle.cx}
            cy={circle.cy}
            r={circle.r}
            vectorEffect="non-scaling-stroke"
          />
        ),
      )}
    </svg>
  );
}

const known = new Set<string>(glyphNames);

/**
 * A service's glyph, or its door mark when it has none (spec 0019.2, AC-G4).
 * A stored name that is not a glyph (an old or mistyped value) also falls
 * back to the door mark, so a page never breaks on bad content.
 */
export function ServiceGlyph({
  glyph,
  side,
  size,
  className,
}: {
  glyph: string | null | undefined;
  side: "built" | "seen";
  size?: GlyphProps["size"];
  className?: string;
}) {
  const name = glyph && known.has(glyph) ? (glyph as GlyphName) : side;
  return <Glyph name={name} size={size} className={className} />;
}
