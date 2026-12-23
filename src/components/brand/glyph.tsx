import { cn } from "@/lib/cn";

import { fixed, round, type GlyphPoint } from "./art/geometry";
import {
  directionalGlyphs,
  glyphNames,
  isPupil,
  MARK_GRID,
  markShapes,
  type MarkCircle,
  type MarkPupil,
} from "./marks/shapes";
import type { GlyphName } from "./marks/shapes";

export type { GlyphName } from "./marks/shapes";

/** Mark sizes in CSS px (spec 0020.1, AC-K5): never below 24 (spec 0020, AC-3). */
const sizes = { sm: 24, md: 32, lg: 48 } as const;

export interface GlyphProps {
  name: GlyphName;
  size?: keyof typeof sizes;
  /** Accessible name. Without it the mark is decoration and hidden. */
  label?: string;
  /** Names the drawing, so the shell's sprite can show it by reference. */
  id?: string;
  /** False leaves a pointing mark as drawn in RTL (whoever shows it mirrors it). */
  mirror?: boolean;
  className?: string;
}

const points = (list: readonly GlyphPoint[]): string =>
  list.map((point) => round(point).join(",")).join(" ");

/** Where two circles cross, as the two points (the cut always crosses the pupil). */
function crossings(a: MarkCircle, b: MarkCircle): [GlyphPoint, GlyphPoint] {
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  const d = Math.hypot(dx, dy);
  const along = (a.r * a.r - b.r * b.r + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(a.r * a.r - along * along, 0));
  const mx = a.cx + (dx * along) / d;
  const my = a.cy + (dy * along) / d;
  return [
    [mx + (h * dy) / d, my - (h * dx) / d],
    [mx - (h * dy) / d, my + (h * dx) / d],
  ];
}

/**
 * The pupil with its highlight cut from the edge, as one path: the long way
 * round the pupil, then back along the inside of the highlight.
 */
function pupilPath({ pupil, cut }: MarkPupil): string {
  const [p1, p2] = crossings(pupil, cut).map(round) as [GlyphPoint, GlyphPoint];
  const rp = fixed(pupil.r);
  const rc = fixed(cut.r);
  return `M${p1[0]} ${p1[1]}A${rp} ${rp} 0 1 0 ${p2[0]} ${p2[1]}A${rc} ${rc} 0 0 1 ${p1[0]} ${p1[1]}Z`;
}

/**
 * One of the brand marks (spec 0020.1, AC-K4, AC-K5): on the 48 grid, a 2px
 * screen stroke in currentColor and one solid facet in the V's light tone
 * (currentColor where no site CSS loads, such as the Studio, and inside a
 * button). Only `arrow` and `arrow-out` mirror in RTL. A server component
 * with no client code, so it also renders in the Studio.
 */
export function Glyph({
  name,
  size = "sm",
  label,
  id,
  mirror = true,
  className,
}: GlyphProps) {
  const shape = markShapes[name];
  const px = sizes[size];
  const facetFill = "var(--mark-face, var(--art-face-light, currentColor))";
  return (
    <svg
      id={id}
      viewBox={`0 0 ${MARK_GRID} ${MARK_GRID}`}
      width={px}
      height={px}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="miter"
      strokeLinecap="butt"
      data-glyph={name}
      data-mark=""
      className={cn(
        "mark shrink-0",
        mirror && directionalGlyphs.has(name) && "rtl:-scale-x-100",
        className,
      )}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true, focusable: false })}
    >
      {isPupil(shape.facet) ? (
        <path
          className="mark-facet"
          d={pupilPath(shape.facet)}
          fill={facetFill}
          stroke="none"
        />
      ) : (
        <polygon
          className="mark-facet"
          points={points(shape.facet)}
          fill={facetFill}
          stroke="none"
        />
      )}
      {shape.ring ? (
        <circle
          cx={fixed(shape.ring.cx)}
          cy={fixed(shape.ring.cy)}
          r={fixed(shape.ring.r)}
          vectorEffect="non-scaling-stroke"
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
    </svg>
  );
}

const known = new Set<string>(glyphNames);

/**
 * A service's mark, or its door mark when it has none (spec 0019.2, AC-G4;
 * spec 0020.1, AC-K5). A stored name that is not a mark (an old or mistyped
 * value) also falls back to the door mark, so a page never breaks on bad
 * content.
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
