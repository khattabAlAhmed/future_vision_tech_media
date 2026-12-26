import { goods } from "./goods";
import { pieces, type GoodName } from "./pictures";

// How the owner's shelves are filled (spec 0023.2, AC-S1). Everything is
// measured with a jar as 1 high, so the full shelves always fit their width.

/** Its height beside a jar, and the room between two of them. */
export const sizes: Readonly<Record<GoodName, { k: number; gap: number }>> = {
  jar: { k: 1, gap: 0.05 },
  comb: { k: 0.8, gap: -0.2 },
  gift: { k: 0.98, gap: -0.1 },
};

/** Width by height of a piece's solid part. */
export function ratioOf(name: keyof typeof pieces): number {
  const [start, top, end, bottom] = pieces[name].box;
  return (end - start) / (bottom - top);
}

/** How long a full row of one product is. */
export function runOf(name: GoodName, gap = sizes[name].gap): number {
  const { stock } = goods[name];
  return ratioOf(name) * sizes[name].k * stock + gap * (stock - 1);
}

/** The longer shelf: the jars alone, or the honeycomb with the gift boxes. */
export const longest = Math.max(
  runOf("jar"),
  runOf("comb") + runOf("gift") + 0.35,
);

/** The room between two jars when they spread along their whole shelf. */
export const spread =
  (longest - runOf("jar", 0)) / (goods.jar.stock - 1) - 0.01;

/**
 * The bench: up to three rows, the near ones in front. `across` counts from
 * the middle of the row, and `steps` is how many steps wide the widest row is.
 */
export function benchPlace(
  index: number,
  count: number,
): { row: number; across: number; steps: number } {
  const rows = count > 8 ? 3 : count > 3 ? 2 : 1;
  const wide = Math.ceil(count / rows);
  const row = Math.floor(index / wide);
  const here = Math.min(wide, count - row * wide);
  return {
    row,
    across: (index % wide) - (here - 1) / 2 + (row % 2) * 0.35,
    steps: Math.max(1, wide - 1 + (rows > 1 ? 0.7 : 0)),
  };
}
