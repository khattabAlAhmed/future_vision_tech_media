import { vFacets } from "@/components/hero/v3d/geometry";

import { segmentAngle } from "./geometry";
import {
  boardOf,
  edgesOf,
  isAllowedAngle,
  pointsOf,
  qamariyaRings,
  qamariyaSteps,
  sceneCrop,
  type ArtLayer,
  type ArtShape,
} from "./kit";

// The rules every piece of art keeps (spec 0020, AC-1), as a pure check the
// tests run on every registered piece. Returns readable problems, empty when
// the piece is clean, so a failing test says exactly what broke.

const EPS = 0.5;

/** A logo facet must be one of the V's four, only moved and scaled. */
function logoProblems(shape: ArtShape): string[] {
  const points = shape.polys[0]?.points ?? [];
  const matches = vFacets.some((f) => {
    const [a, b, c] = f.corners;
    const [p, q, r] = points;
    if (!p || !q || !r || shape.polys.length !== 1) return false;
    const scale = (q[0] - p[0]) / (b[0] - a[0] || 1e-9);
    const at = ([x, y]: readonly [number, number]) => [
      p[0] + (x - a[0]) * scale,
      p[1] - (y - a[1]) * scale,
    ];
    return [b, c].every((corner, i) => {
      const [ex, ey] = at(corner);
      const got = [q, r][i] ?? [0, 0];
      return Math.abs(ex! - got[0]) < EPS && Math.abs(ey! - got[1]) < EPS;
    });
  });
  return matches ? [] : ["a logo facet that is not one of the V's four"];
}

function angleProblems(shape: ArtShape): string[] {
  if (shape.logo) return logoProblems(shape);
  if (!["facet", "plate", "line"].includes(shape.kind)) return [];
  return shape.polys.flatMap((poly) =>
    edgesOf(poly)
      .map(([a, b]) => segmentAngle(a, b))
      .filter((angle) => !isAllowedAngle(angle))
      .map((angle) => `${shape.kind} edge at ${angle.toFixed(1)} degrees`),
  );
}

function curveProblems(shape: ArtShape): string[] {
  const problems: string[] = [];
  const curvesAllowed = shape.kind === "eye" || shape.kind === "qamariya";
  if ((shape.circles?.length ?? 0) > 0 && !curvesAllowed) {
    problems.push(`a circle in a ${shape.kind}`);
  }
  if ((shape.arcs?.length ?? 0) > 0 && shape.kind !== "annotation") {
    problems.push(`an arc in a ${shape.kind}`);
  }
  return problems;
}

function annotationProblems(shape: ArtShape): string[] {
  if (shape.kind !== "annotation") return [];
  const filled =
    shape.polys.some((poly) => poly.fill) ||
    (shape.circles ?? []).some((c) => c.fill);
  return filled ? ["a filled annotation"] : [];
}

const nearMultiple = (degrees: number, step: number) => {
  const r = ((degrees % step) + step) % step;
  return Math.min(r, step - r) < 0.01;
};

/** The qamariya's own geometry: two half rings and radial steps of 18 and 30. */
function qamariyaProblems(shape: ArtShape): string[] {
  if (shape.kind !== "qamariya") return [];
  const hub = shape.circles?.[0];
  if (!hub) return ["a qamariya without its hub"];
  const radius = hub.r / qamariyaRings.hub;
  const radii = Object.values(qamariyaRings).map((k) => k * radius);
  return shape.polys.flatMap((poly) =>
    poly.points.flatMap(([x, y]) => {
      const r = Math.hypot(x - hub.cx, y - hub.cy);
      const degrees = (Math.atan2(hub.cy - y, x - hub.cx) * 180) / Math.PI;
      const problems: string[] = [];
      if (!radii.some((ok) => Math.abs(ok - r) < EPS)) {
        problems.push(`a qamariya point off its rings (r ${r.toFixed(1)})`);
      }
      if (
        !nearMultiple(degrees, qamariyaSteps.outer) &&
        !nearMultiple(degrees, qamariyaSteps.inner)
      ) {
        problems.push(`a qamariya lead line at ${degrees.toFixed(1)} degrees`);
      }
      return problems;
    }),
  );
}

function boundsProblems(shape: ArtShape, layer: ArtLayer): string[] {
  const { width, height } = boardOf(layer);
  return pointsOf(shape)
    .filter(
      ([x, y]) => x < -EPS || y < -EPS || x > width + EPS || y > height + EPS,
    )
    .map(
      ([x, y]) =>
        `a point outside the board at ${x.toFixed(1)},${y.toFixed(1)}`,
    );
}

/** A scene's main shapes sit inside the 320 by 320 card crop (AC-S3). */
export function cropProblems(shapes: readonly ArtShape[]): string[] {
  const main = shapes.filter((shape) => shape.main);
  if (main.length === 0) return ["no main shape"];
  const { x, y, width, height } = sceneCrop;
  return main
    .flatMap(pointsOf)
    .filter(
      ([px, py]) =>
        px < x - EPS ||
        py < y - EPS ||
        px > x + width + EPS ||
        py > y + height + EPS,
    )
    .map(
      ([px, py]) =>
        `a main point outside the crop at ${px.toFixed(1)},${py.toFixed(1)}`,
    );
}

/** Every rule of AC-1 that a piece's shapes break. */
export function artProblems(
  shapes: readonly ArtShape[],
  layer: ArtLayer,
): string[] {
  return shapes.flatMap((shape) => [
    ...angleProblems(shape),
    ...curveProblems(shape),
    ...annotationProblems(shape),
    ...qamariyaProblems(shape),
    ...boundsProblems(shape, layer),
  ]);
}
