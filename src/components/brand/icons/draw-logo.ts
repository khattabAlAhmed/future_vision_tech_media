import { vCorners, vEye, vFacets } from "@/components/hero/v3d/geometry";

import { n, pair, poly, type XY } from "./draw";

// The logo's own parts as icon shapes, at their true geometry.

/** The logo's own V, never mirrored, by its centre and half width. */
export function logoV([cx, cy]: XY, half: number) {
  const top = vCorners.rightTip[1];
  const bottom = vCorners.point[1];
  const at = ([x, y]: XY): XY => [
    cx + x * half,
    cy + ((top + bottom) / 2 - y) * half,
  ];
  const facet = (name: (typeof vFacets)[number]["name"]): string =>
    poly(...(vFacets.find((f) => f.name === name)?.corners ?? []).map(at));
  return {
    /** The two lit facets. */
    lit: facet("leftOuter") + facet("rightInner"),
    /** The two facets turned away from the light. */
    turned: facet("leftInner") + facet("rightOuter"),
    facet,
    at,
  };
}

/** The eye's pupil with its round highlight cut out, as in the logo. */
export function pupil([cx, cy]: XY, r: number): string {
  const k = r / vEye.pupil.r;
  const hx = cx + (vEye.highlight.cx - vEye.pupil.cx) * k;
  const hy = cy - (vEye.highlight.cy - vEye.pupil.cy) * k;
  const hr = vEye.highlight.r * k;
  const dx = hx - cx;
  const dy = hy - cy;
  const d = Math.hypot(dx, dy);
  const along = (r * r - hr * hr + d * d) / (2 * d);
  const across = Math.sqrt(Math.max(r * r - along * along, 0));
  const [mx, my] = [cx + (dx * along) / d, cy + (dy * along) / d];
  const p1: XY = [mx - (across * dy) / d, my + (across * dx) / d];
  const p2: XY = [mx + (across * dy) / d, my - (across * dx) / d];
  return `M${pair(p1)}A${n(r)} ${n(r)} 0 1 1 ${pair(p2)}A${n(hr)} ${n(hr)} 0 0 0 ${pair(p1)}Z`;
}
