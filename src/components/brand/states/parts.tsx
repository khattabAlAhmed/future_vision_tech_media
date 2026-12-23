import type { CSSProperties, ReactNode } from "react";

import {
  eye,
  fromLogo,
  logoFacets,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";
import { fixed } from "@/components/brand/art/geometry";
import type { Rendering } from "@/components/brand/art/render";
import { vEye } from "@/components/hero/v3d/geometry";

// Shared pieces for the state art (spec 0020.4): the logo's own facets as
// flat, unlined shapes, moved off their places, and the logo's eye. State
// art is the logo itself in trouble, waiting or whole again, so it draws
// the V solid, never outlined.

export interface StateArtProps {
  rendering?: Rendering;
  className?: string;
}

/** A shape moved by `offset` board units (its angles stay the logo's). */
export function moved(shape: ArtShape, [dx, dy]: ArtPoint): ArtShape {
  return {
    ...shape,
    polys: shape.polys.map((poly) => ({
      ...poly,
      points: poly.points.map(([x, y]): ArtPoint => [x + dx, y + dy]),
    })),
  };
}

const still: ArtPoint = [0, 0];

/** The V's four facets, solid with no outline, each moved by its offset. */
export function solidFacets(
  center: ArtPoint,
  scale: number,
  offsets: readonly ArtPoint[] = [],
  order = 0,
): ArtShape[] {
  return logoFacets(center, scale, { order }).map((shape, i) =>
    moved(
      {
        ...shape,
        polys: shape.polys.map(({ points, closed, fill }) => ({
          points,
          closed,
          fill,
        })),
      },
      offsets[i] ?? still,
    ),
  );
}

/**
 * The logo's eye, in its place inside a V of this centre and scale. The
 * ring is filled with the ground, so the pupil's cut highlight is clean
 * even over a pattern.
 */
export function logoEye(center: ArtPoint, scale: number, order = 0): ArtShape {
  const at = fromLogo(center, scale);
  const shape = eye(at([vEye.ring.cx, vEye.ring.cy]), vEye.ring.r * scale, {
    part: "eye",
    order,
  });
  return {
    ...shape,
    circles: shape.circles?.map((circle, i) =>
      i === 0 ? { ...circle, fill: "lead" } : circle,
    ),
  };
}

/**
 * Hands each moved shape's way home to art.css as `--x0`, `--y0` and so on,
 * so the drawing and its motion always read the same offsets.
 */
export function WayHome({
  offsets,
  style,
  children,
}: {
  offsets: readonly ArtPoint[];
  style?: CSSProperties;
  children: ReactNode;
}) {
  const home = Object.fromEntries(
    offsets.flatMap(([dx, dy], i) => [
      [`--x${i}`, `${fixed(-dx)}px`],
      [`--y${i}`, `${fixed(-dy)}px`],
    ]),
  );
  return <g style={{ ...home, ...style } as CSSProperties}>{children}</g>;
}
