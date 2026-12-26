import type { Market } from "@/lib/i18n/editions";

import { goodNames, type GoodName } from "./pictures";

// The sample honey shop (spec 0023.2). The prices are made up, in each
// country's own money, and the page says so. `stock` is what stands on the
// owner's shelf when the page opens.

export interface Good {
  price: Readonly<Record<Market, number>>;
  stock: number;
}

export const goods: Readonly<Record<GoodName, Good>> = {
  jar: { price: { ye: 18000, sa: 140 }, stock: 8 },
  comb: { price: { ye: 12000, sa: 95 }, stock: 6 },
  gift: { price: { ye: 27000, sa: 210 }, stock: 4 },
};

/** The owner is warned when this many are left, or fewer. */
export const lowAt = 2;

/** The number of the first order of a visit. */
export const firstOrder = 101;

/** How many of each product. */
export type Counts = Readonly<Record<GoodName, number>>;

export const eachGood = (count: (name: GoodName) => number): Counts => ({
  jar: count("jar"),
  comb: count("comb"),
  gift: count("gift"),
});

export const noGoods: Counts = eachGood(() => 0);

export const countOf = (counts: Counts): number =>
  goodNames.reduce((sum, name) => sum + counts[name], 0);

export const costOf = (counts: Counts, market: Market): number =>
  goodNames.reduce(
    (sum, name) => sum + counts[name] * goods[name].price[market],
    0,
  );

/** One name for each thing: two jars and a box are jar, jar, gift. */
export const listOf = (counts: Counts): GoodName[] =>
  goodNames.flatMap((name) => Array<GoodName>(counts[name]).fill(name));
