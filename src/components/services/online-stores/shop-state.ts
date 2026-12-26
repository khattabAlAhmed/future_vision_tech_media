import type { Market } from "@/lib/i18n/editions";

import {
  costOf,
  countOf,
  eachGood,
  firstOrder,
  goods,
  noGoods,
  type Counts,
} from "./goods";
import type { GoodName } from "./pictures";

// The counter's whole state (spec 0023.2, AC-S2 to AC-S6): the customer's
// basket, the owner's orders, the stock and the sales. Both sides are drawn
// from it, so they can never disagree. Nothing here is sent or saved.

/** Received, being packed, on its way, delivered. */
export const stages = [0, 1, 2, 3] as const;
export type Stage = (typeof stages)[number];

export interface Order {
  number: number;
  /** Where it was placed. It keeps its money and methods when the shop moves. */
  market: Market;
  items: Counts;
  /** The chosen method, as its place in the market's list. */
  pay: number;
  ship: number;
  total: number;
  stage: Stage;
}

/** What the strip under the counter says: the words' `say` has each. */
export type Said =
  | "start"
  | "basket"
  | "placed"
  | "packing"
  | "moving"
  | "done"
  | "country"
  | "refill"
  | "waiting"
  | "packed"
  | "leaving";

export interface Shop {
  market: Market;
  cart: Counts;
  pay: number;
  ship: number;
  stock: Counts;
  /** The newest first. */
  orders: readonly Order[];
  /** The order the customer follows, or null while the basket shows. */
  tracked: number | null;
  /** The order on the owner's bench. */
  open: number | null;
  next: number;
  /** Never added across two currencies. */
  sales: Readonly<Record<Market, number>>;
  /** The product just added, for the mark on its line in the basket. */
  fresh: GoodName | null;
  said: readonly Said[];
}

export type ShopAction =
  | { type: "amount"; good: GoodName; count: number }
  | { type: "method"; of: "pay" | "ship"; index: number }
  | { type: "place" }
  | { type: "advance" }
  | { type: "open"; number: number }
  | { type: "again" }
  | { type: "refill"; good: GoodName }
  | { type: "country"; market: Market }
  | { type: "reset"; market: Market };

export const openShop = (market: Market): Shop => ({
  market,
  cart: noGoods,
  pay: 0,
  ship: 0,
  stock: eachGood((name) => goods[name].stock),
  orders: [],
  tracked: null,
  open: null,
  next: firstOrder,
  sales: { ye: 0, sa: 0 },
  fresh: null,
  said: ["start"],
});

export const orderOf = (
  { orders }: Pick<Shop, "orders">,
  number: number | null,
): Order | undefined => orders.find((order) => order.number === number);

const waitsFor = ["waiting", "packed", "leaving"] as const;

/** What to press next. */
function hint(shop: Shop): Said {
  const stage = orderOf(shop, shop.open)?.stage ?? 3;
  if (stage !== 3) return waitsFor[stage];
  return countOf(shop.cart) > 0 ? "basket" : "start";
}

const say = (shop: Shop, ...said: Said[]): Shop => ({ ...shop, said });

function place(shop: Shop): Shop {
  if (countOf(shop.cart) === 0) return shop;
  const order: Order = {
    number: shop.next,
    market: shop.market,
    items: shop.cart,
    pay: shop.pay,
    ship: shop.ship,
    total: costOf(shop.cart, shop.market),
    stage: 0,
  };
  return say(
    {
      ...shop,
      stock: eachGood((name) => shop.stock[name] - shop.cart[name]),
      cart: noGoods,
      orders: [order, ...shop.orders],
      tracked: order.number,
      open: order.number,
      next: shop.next + 1,
    },
    "placed",
  );
}

/** The owner's one button: pack, hand over, confirm. */
function advance(shop: Shop): Shop {
  const order = orderOf(shop, shop.open);
  if (!order || order.stage === 3) return shop;
  const stage = stages[order.stage + 1] ?? 3;
  const orders = shop.orders.map((other) =>
    other === order ? { ...order, stage } : other,
  );
  if (stage === 1) return say({ ...shop, orders }, "packing");
  if (stage === 2) return say({ ...shop, orders }, "moving");
  const done: Shop = {
    ...shop,
    orders,
    // The one that has waited longest comes to the bench by itself.
    open: orders.findLast((other) => other.stage < 3)?.number ?? null,
    sales: {
      ...shop.sales,
      [order.market]: shop.sales[order.market] + order.total,
    },
  };
  return done.open === null ? say(done, "done") : say(done, "done", hint(done));
}

function change(shop: Shop, action: ShopAction): Shop {
  switch (action.type) {
    case "amount": {
      const { good } = action;
      const count = Math.min(Math.max(action.count, 0), shop.stock[good]);
      const next: Shop = {
        ...shop,
        cart: { ...shop.cart, [good]: count },
        tracked: null,
        fresh: count > shop.cart[good] ? good : null,
      };
      return say(next, countOf(next.cart) > 0 ? "basket" : hint(next));
    }
    case "method":
      return { ...shop, [action.of]: action.index };
    case "place":
      return place(shop);
    case "advance":
      return advance(shop);
    case "open": {
      const next = { ...shop, open: action.number };
      return orderOf(shop, action.number) ? say(next, hint(next)) : shop;
    }
    case "again":
      return say({ ...shop, tracked: null }, hint(shop));
    case "refill": {
      const { good } = action;
      const stock = { ...shop.stock, [good]: goods[good].stock };
      return say({ ...shop, stock }, "refill", hint(shop));
    }
    case "country":
      return say(
        { ...shop, market: action.market, pay: 0, ship: 0 },
        "country",
        hint(shop),
      );
    case "reset":
      return openShop(action.market);
  }
}

export function shopReducer(shop: Shop, action: ShopAction): Shop {
  const next = change(shop, action);
  // The mark lasts until the next change that is not a choice of method.
  return action.type === "amount" || action.type === "method"
    ? next
    : { ...next, fresh: null };
}
