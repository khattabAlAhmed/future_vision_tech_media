import type { FrameState, LookMix } from "./film-engine.ts";
import { lightOf } from "./light.ts";
import { lookNames, type LookName, type Shot } from "./shot-state.ts";

// From what the visitor chose to what the picture is drawn from. Pure, and
// used by scripts/art/film-stills.mjs too, so the still is the live picture.

/** All of one look and nothing of the others. */
export const mixOf = (look: LookName): LookMix => {
  const share = (name: LookName) => (name === look ? 1 : 0);
  const [natural, gold, cold, mono] = lookNames;
  return [share(natural), share(gold), share(cold), share(mono)];
};

/** A shot at rest, three seconds after its steam began to rise. */
export const frameOf = ({ deg, kelvin, lens, look }: Shot): FrameState => ({
  deg,
  light: lightOf(kelvin),
  from: lens,
  lens,
  turn: 1,
  looks: mixOf(look),
  time: 3,
  seed: 0,
});

/** How wide the small pictures of the looks see, as a share of the picture. */
export const lookWidth = 0.4;
