// The three windows of the Brand identity page as pictures of distances: for
// each of the four groups of glass (a, b, c, milk), how far every point is from
// the nearest pane of that group, negative inside it, in radii of the window.
// The almonds are the page's own. They are not in a picture's hash, so draw the
// `room-` pieces again after a change to them.

import {
  isRim,
  latticeCut,
  panes,
  windows,
} from "../src/components/services/brand-identity/almonds.ts";
import { windowMap } from "./room-layout.mjs";

/** How far a point is from an almond: two arcs that meet in two tips. */
function distanceTo({ x, y, cos, sin, length, middle, radius }, px, py) {
  const dx = px - x;
  const dy = py - y;
  const along = Math.abs(dx * cos + dy * sin);
  const across = Math.abs(dy * cos - dx * sin);
  const pastTheTip = along * middle - across * length > length * middle;
  return pastTheTip
    ? Math.hypot(along - length, across)
    : Math.hypot(along, across + middle) - radius;
}

/** The map of one window, as `dataFor` wants it. */
export function windowDistances(name) {
  const { width, height, x: across, y: up } = windowMap;
  const almonds = windows[name].map((almond) => {
    const { length, width, angle, pane } = almond;
    const radius = (length * length + width * width) / (2 * width);
    return {
      ...almond,
      cos: Math.cos(angle),
      sin: Math.sin(angle),
      radius,
      middle: radius - width,
      channel: panes.indexOf(pane),
      cut: name === "lattice" && !isRim(almond),
    };
  });
  const data = new Float32Array(width * height * 4).fill(9);
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = across[0] + ((i + 0.5) / width) * (across[1] - across[0]);
      const y = up[0] + ((j + 0.5) / height) * (up[1] - up[0]);
      const outside = Math.hypot(x, y) - latticeCut;
      for (const almond of almonds) {
        const free = distanceTo(almond, x, y);
        const distance = almond.cut ? Math.max(free, outside) : free;
        const at = (j * width + i) * 4 + almond.channel;
        if (distance < data[at]) data[at] = distance;
      }
    }
  return { width, height, data };
}
