import type { GlassState } from "./glass-state";
import { closePair } from "./glass-state";
import type { BenchWords } from "./words";

/** Puts the values in the places a sentence keeps for them, `{like}` this. */
export const fill = (text: string, values: Readonly<Record<string, string>>) =>
  text.replace(/\{(\w+)\}/g, (place, name: string) => values[name] ?? place);

/** The bench's words where the picture of the room cannot change. */
export const stillWords = (words: BenchWords): BenchWords => ({
  ...words,
  invite: words.still.invite,
  say: { ...words.say, color: words.still.color, shape: words.still.shape },
});

/** The sentence under the window: what changed, and what to watch out for. */
export function sentenceOf(
  { identity, told }: GlassState,
  { say, groups, glass, shapes }: BenchWords,
): string {
  if (told.kind === "start") return say.start;
  if (told.kind === "shape")
    return fill(say.shape, { shape: shapes[told.shape] });
  const done =
    told.kind === "color"
      ? fill(say.color, {
          group: groups[told.group],
          glass: glass[told.glass],
        })
      : fill(say.set, {
          a: glass[identity.a],
          b: glass[identity.b],
          c: glass[identity.c],
        });
  const near = closePair(identity);
  return near
    ? `${done} ${fill(say.near, { x: glass[near[0]], y: glass[near[1]] })}`
    : done;
}
