import { describe, expect, it } from "vitest";

import { costOf, countOf, firstOrder, goods, type Counts } from "./goods";
import { goodNames } from "./pictures";
import {
  openShop,
  orderOf,
  shopReducer,
  type Shop,
  type ShopAction,
} from "./shop-state";

const run = (shop: Shop, ...actions: ShopAction[]) =>
  actions.reduce(shopReducer, shop);
const add = (good: (typeof goodNames)[number], count: number): ShopAction => ({
  type: "amount",
  good,
  count,
});
const place: ShopAction = { type: "place" };
const advance: ShopAction = { type: "advance" };

/** Numbers that look random and are the same on every run. */
function dice(seed: number): (sides: number) => number {
  let at = seed;
  return (sides) => {
    at = (at * 48271) % 2147483647;
    return at % sides;
  };
}

function anyAction(roll: (sides: number) => number, shop: Shop): ShopAction {
  const good = goodNames[roll(3)] ?? "jar";
  const market = roll(2) === 0 ? "ye" : "sa";
  const all: ShopAction[] = [
    add(good, roll(14) - 2),
    add(good, shop.cart[good] + 1),
    { type: "method", of: roll(2) === 0 ? "pay" : "ship", index: roll(2) },
    place,
    advance,
    advance,
    { type: "open", number: firstOrder + roll(6) },
    { type: "again" },
    { type: "refill", good },
    { type: "country", market },
  ];
  return all[roll(all.length)] ?? place;
}

describe("the order", () => {
  // covers: AC-S2, AC-S3 (spec 0023.2)
  it("takes the stock when it is placed, and is a sale when delivered", () => {
    const placed = run(openShop("ye"), add("jar", 2), add("comb", 1), place);
    const order = orderOf(placed, firstOrder);
    expect(order).toMatchObject({ stage: 0, total: 48000, market: "ye" });
    expect(placed.stock).toEqual({ jar: 6, comb: 5, gift: 4 });
    expect(countOf(placed.cart)).toBe(0);
    expect(placed.tracked).toBe(firstOrder);

    const packed = run(placed, advance);
    const sent = run(packed, advance);
    expect(orderOf(packed, firstOrder)?.stage).toBe(1);
    expect(orderOf(sent, firstOrder)?.stage).toBe(2);
    expect(sent.sales).toEqual({ ye: 0, sa: 0 });

    const done = run(sent, advance);
    expect(orderOf(done, firstOrder)?.stage).toBe(3);
    expect(done.sales).toEqual({ ye: 48000, sa: 0 });
    expect(done.open).toBeNull();
    expect(run(done, advance)).toEqual(done);
  });

  // covers: AC-S2
  it("is not placed from an empty basket", () => {
    const shop = openShop("ye");
    expect(run(shop, place)).toEqual(shop);
  });

  // covers: AC-S3
  it("can be one of several, and the oldest open one comes next", () => {
    const three = run(
      openShop("ye"),
      add("jar", 1),
      place,
      add("comb", 1),
      place,
      add("gift", 1),
      place,
    );
    expect(three.orders.map(({ number }) => number)).toEqual([103, 102, 101]);
    expect(three.open).toBe(103);
    const done = run(three, advance, advance, advance);
    expect(done.open).toBe(101);
    expect(done.said).toEqual(["done", "waiting"]);
  });
});

describe("the stock", () => {
  // covers: AC-S4
  it("is the most anybody can order, and can be refilled", () => {
    const out = run(openShop("ye"), add("gift", 99), place);
    expect(orderOf(out, firstOrder)?.items.gift).toBe(goods.gift.stock);
    expect(out.stock.gift).toBe(0);
    expect(run(out, add("gift", 1)).cart.gift).toBe(0);
    const full = run(out, { type: "refill", good: "gift" });
    expect(full.stock.gift).toBe(goods.gift.stock);
    expect(run(full, add("gift", 1)).cart.gift).toBe(1);
  });
});

describe("the country", () => {
  // covers: AC-S5
  it("keeps the money and the methods of the orders placed before", () => {
    const first = run(
      openShop("ye"),
      { type: "method", of: "pay", index: 2 },
      add("jar", 1),
      place,
      { type: "country", market: "sa" },
    );
    expect(first).toMatchObject({ market: "sa", pay: 0, ship: 0 });
    const both = run(first, add("jar", 1), place);
    expect(orderOf(both, 101)).toMatchObject({
      market: "ye",
      total: 18000,
      pay: 2,
    });
    expect(orderOf(both, 102)).toMatchObject({ market: "sa", total: 140 });
    const sold = run(both, ...Array<ShopAction>(6).fill(advance));
    expect(sold.sales).toEqual({ ye: 18000, sa: 140 });
  });

  // covers: AC-S5, AC-S6
  it("is the page's own when the sample starts, and starts again", () => {
    const used = run(openShop("sa"), add("jar", 1), place);
    expect(openShop("sa").market).toBe("sa");
    expect(run(used, { type: "reset", market: "sa" })).toEqual(openShop("sa"));
  });
});

/** What does not add up in this shop, in words. */
function faultsOf(shop: Shop, added: Counts): string[] {
  const { orders, stock, cart, sales } = shop;
  const faults: string[] = [];
  for (const name of goodNames) {
    const sold = orders.reduce((sum, { items }) => sum + items[name], 0);
    if (stock[name] !== goods[name].stock + added[name] - sold)
      faults.push(`${name}: the shelf and the orders disagree`);
    if (stock[name] < 0) faults.push(`${name}: less than nothing left`);
    if (cart[name] < 0 || cart[name] > stock[name])
      faults.push(`${name}: the basket holds what the shelf does not`);
  }
  for (const market of ["ye", "sa"] as const) {
    const total = orders
      .filter((order) => order.market === market && order.stage === 3)
      .reduce((sum, { items }) => sum + costOf(items, market), 0);
    if (sales[market] !== total) faults.push(`${market}: the sales are wrong`);
  }
  if (new Set(orders.map(({ number }) => number)).size !== orders.length)
    faults.push("two orders share a number");
  return faults;
}

// covers: AC-S3, AC-S4, AC-S5
// One expect for each run: one for every value would take seconds.
it("adds up after any actions in any order", () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const roll = dice(seed);
    let shop = openShop(seed % 2 === 0 ? "ye" : "sa");
    /** What was put back on each shelf by hand. */
    const added = { jar: 0, comb: 0, gift: 0 };
    const faults: string[] = [];
    for (let i = 0; i < 120; i += 1) {
      const action = anyAction(roll, shop);
      if (action.type === "refill")
        added[action.good] +=
          goods[action.good].stock - shop.stock[action.good];
      shop = shopReducer(shop, action);
      for (const fault of faultsOf(shop, added))
        faults.push(`after ${action.type}, step ${i}: ${fault}`);
    }
    expect(faults, `seed ${seed}`).toEqual([]);
  }
});
