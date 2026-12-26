"use client";

import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { useLevel } from "@/components/motion/use-motion-level";
import type { Locale, Market } from "@/lib/i18n/editions";
import { formatNumber } from "@/lib/i18n/format";

import { createFlights, type Flights } from "./flights";
import { countOf, eachGood, noGoods, type Counts } from "./goods";
import { Orders, Sales, Shelves } from "./owner-side";
import type { GoodName } from "./pictures";
import { Countries, Goods, Sheet } from "./shop-side";
import {
  openShop,
  orderOf,
  shopReducer,
  type ShopAction,
  type Stage,
} from "./shop-state";
import type { ShopWords } from "./words";

/** What is still in the air, so one side shows it a moment later. */
interface Air {
  /** Sold, and not yet off the shelf. */
  held: Counts;
  /** The stage the customer still sees of the order that is moving. */
  seen: { number: number; stage: Stage } | null;
}

const landed: Air = { held: noGoods, seen: null };

/** Where the next order begins. */
const firstBuy = ".os-good:not([data-out]) .os-buy button:not(:disabled)";

/**
 * The counter with its two sides (AC-S2 to AC-S6). One reducer holds all of
 * it. A press first lands whatever is still flying, then changes the state,
 * then `flights.ts` shows the change on its way.
 */
export function CounterLive({
  market,
  locale,
  words,
}: {
  /** The edition's own market, which is chosen at the start. */
  market: Market;
  locale: Locale;
  words: ShopWords;
}) {
  const root = useRef<HTMLDivElement>(null);
  const flightsRef = useRef<Flights | null>(null);
  const [shop, dispatch] = useReducer(shopReducer, market, openShop);
  const [air, setAir] = useState<Air>(landed);
  const level = useLevel();
  const isFull = level === "full";
  const glide = isFull ? "smooth" : "instant";

  useLayoutEffect(() => {
    if (!root.current) return;
    const flights = createFlights(root.current);
    flightsRef.current = flights;
    const land = () => {
      flights.settle();
      setAir(landed);
    };
    // Nothing flies where nobody looks, or to places that have moved.
    const onHide = () => {
      if (document.hidden) land();
    };
    // A phone changes its height while it scrolls: only a new width matters.
    let width = innerWidth;
    const onResize = () => {
      if (innerWidth === width) return;
      width = innerWidth;
      land();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("resize", onResize);
      // Next.js keeps a page it leaves, hidden, with its state. Coming back is
      // a new page view, so the shop opens again.
      land();
      flightsRef.current = null;
      dispatch({ type: "reset", market });
    };
  }, [market]);

  // The level changed in the middle of a flight.
  useEffect(() => {
    if (!isFull) return;
    return () => {
      flightsRef.current?.settle();
      setAir(landed);
    };
  }, [isFull]);

  /** Lands everything, draws the change, and then shows it on its way. */
  function change(action: ShopAction, then?: (flights: Flights) => void) {
    const flights = flightsRef.current;
    if (!flights) return;
    settle(flights);
    flushSync(() => dispatch(action));
    then?.(flights);
  }

  function settle(flights: Flights) {
    flights.settle();
    flushSync(() => setAir(landed));
  }

  const letGo = (good: GoodName) =>
    flushSync(() =>
      setAir(({ held, seen }) => ({
        held: { ...held, [good]: Math.max(0, held[good] - 1) },
        seen,
      })),
    );
  const catchUp = () => flushSync(() => setAir({ held: noGoods, seen: null }));

  /** At `light` things change place without flying, at `still` at once. */
  const fade = (flights: Flights, ...queries: string[]) => {
    if (level !== "still") flights.fade(...queries);
  };

  function setAmount(
    good: GoodName,
    count: number,
    from: "add" | "less" | "more" | "picture",
  ) {
    const wasTracked = shop.tracked !== null;
    const isMore = count > shop.cart[good];
    change({ type: "amount", good, count }, (flights) => {
      if (wasTracked) fade(flights, ".os-basket");
      if (isMore && isFull) flights.toss(good);
      if (from === "picture") return;
      // The pressed button may be gone or used up, and the keyboard goes on
      // from the one that took its place.
      const own = `.os-good[data-good="${good}"]`;
      const next =
        from === "less"
          ? [".os-less", ".os-add"]
          : [".os-more:not(:disabled)", ".os-less"];
      flights.focus(
        next.map((query) => `${own} ${query}`),
        "stay",
      );
    });
  }

  function place() {
    const flights = flightsRef.current;
    if (!flights || countOf(shop.cart) === 0) return;
    settle(flights);
    const from = flights.boxOfOne(".os-place");
    const items = shop.cart;
    flushSync(() => {
      dispatch({ type: "place" });
      if (isFull) setAir({ held: items, seen: null });
    });
    flights.toHatch(isFull);
    flights.focus([".os-act"], "stay");
    if (isFull) flights.place(from, items, letGo);
    else fade(flights, ".os-track", ".os-hang", ".os-bench");
  }

  /** The owner's button. What it lifts is lifted before React redraws. */
  function act() {
    const flights = flightsRef.current;
    const order = orderOf(shop, shop.open);
    if (!flights || !order) return;
    settle(flights);
    const { number, stage } = order;
    const bench = isFull && stage === 0 ? flights.liftBench() : null;
    const parcel = isFull && stage === 1 ? flights.liftParcel() : null;
    const slip = isFull && stage === 2 ? flights.liftSlip() : null;
    flushSync(() => {
      dispatch({ type: "advance" });
      if (bench || parcel) setAir({ held: noGoods, seen: { number, stage } });
    });
    if (stage === 2) {
      flights.focus([".os-again", ".os-act", firstBuy], glide);
      if (!slip) return;
      flights.file(slip, number);
      const was = shop.sales[order.market];
      flights.countUp(order.market, was, was + order.total, (value) =>
        formatNumber(locale, value),
      );
      return;
    }
    flights.focus([".os-act"], glide);
    if (bench) flights.pack(bench, catchUp);
    else if (parcel) flights.send(parcel, shop.tracked === number, catchUp);
    else fade(flights, stage === 0 ? ".os-bench" : ".os-spot");
  }

  function refill(good: GoodName) {
    const had = shop.stock[good];
    change({ type: "refill", good }, (flights) => {
      flights.focus(
        [`.os-good[data-good="${good}"] .os-buy button:not(:disabled)`],
        glide,
      );
      if (isFull) flights.refill(good, had);
      else fade(flights, `.os-group[data-good="${good}"] .os-row`);
    });
  }

  function onChange(action: ShopAction) {
    // A method changes nothing but its own mark, so what flies may go on.
    if (action.type === "method") return dispatch(action);
    change(action, (flights) => {
      if (action.type === "open") {
        fade(flights, ".os-hang", ".os-bench");
        flights.focus([".os-act", ".os-hang"], glide);
      }
      if (action.type === "again") {
        fade(flights, ".os-basket");
        flights.focus([firstBuy], glide);
      }
    });
  }

  const tracked = orderOf(shop, shop.tracked);
  const stage =
    air.seen && air.seen.number === tracked?.number
      ? air.seen.stage
      : (tracked?.stage ?? 0);
  const side = { shop, locale, words };

  return (
    <div ref={root} className="os-counter">
      <div className="os-half os-shop">
        <div className="os-first">
          <h2>{words.front}</h2>
          <Countries shop={shop} words={words} onChange={onChange} />
        </div>
        <Goods {...side} onAmount={setAmount} />
        <Sheet
          {...side}
          order={tracked}
          stage={stage}
          onChange={onChange}
          onPlace={place}
        />
      </div>
      <div className="os-half os-owner">
        <div className="os-first">
          <h2>{words.back}</h2>
          <Sales {...side} />
        </div>
        <Shelves
          stock={eachGood((good) => shop.stock[good] + air.held[good])}
          words={words}
          onRefill={refill}
        />
        <Orders {...side} onChange={onChange} onAct={act} />
      </div>
      <div className="os-fly" aria-hidden="true" />
      <div className="os-post" aria-hidden="true">
        <i className="os-dark" />
        <i className="os-col" />
        <i className="os-col os-col-end" />
        <i className="os-lip">
          <i />
          <i />
          <i />
          <i />
        </i>
      </div>
      <p className="os-strip" role="status" aria-live="polite">
        <span>{shop.said.map((said) => words.say[said]).join(" ")}</span>
      </p>
    </div>
  );
}
