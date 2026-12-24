import { block, poly } from "./draw";
import type { IconShape } from "./shapes";

// Play and pause stand alone, so the video controls can bring these two into
// a page without the rest of the family (control-icon.tsx).

export const playerShapes: Record<"play" | "pause", IconShape> = {
  play: {
    face: poly([4.4, 1.8], [22, 12], [4.4, 12]),
    shade: poly([4.4, 12], [22, 12], [4.4, 22.2]),
  },
  pause: {
    face: block(3.4, 2, 7.9, 22) + block(13.4, 2, 17.9, 22),
    shade:
      poly([7.9, 2], [10.6, 4], [10.6, 20], [7.9, 22]) +
      poly([17.9, 2], [20.6, 4], [20.6, 20], [17.9, 22]),
  },
};
