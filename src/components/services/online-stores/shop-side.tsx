import type { ReactNode } from "react";

import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { markets, type Locale } from "@/lib/i18n/editions";
import { formatNumber } from "@/lib/i18n/format";

import { PictureFiles } from "../shared/picture-files";
import { costOf, countOf, goods } from "./goods";
import { Fill, Money, Piece, withVars } from "./parts";
import { goodNames, goodPictures, pieces } from "./pictures";
import type { Order, Shop, ShopAction, Stage } from "./shop-state";
import type { ShopWords } from "./words";

// The customer's side of the counter (AC-S2, AC-S4, AC-S5).

interface SideProps {
  shop: Shop;
  locale: Locale;
  words: ShopWords;
}

/** The switch between the two countries. */
export function Countries({
  shop,
  words,
  onChange,
}: Omit<SideProps, "locale"> & {
  onChange: (action: ShopAction) => void;
}) {
  return (
    <fieldset className="os-countries">
      <legend className="sr-only">{words.country}</legend>
      {markets.map((market) => (
        <label key={market}>
          <input
            type="radio"
            name="os-country"
            value={market}
            checked={shop.market === market}
            onChange={() => onChange({ type: "country", market })}
          />
          <span>{words.countries[market]}</span>
        </label>
      ))}
      <i aria-hidden="true" />
    </fieldset>
  );
}

export function Goods({
  shop,
  locale,
  words,
  onAmount,
}: SideProps & {
  /** `from` is the control that was pressed. */
  onAmount: (
    good: (typeof goodNames)[number],
    count: number,
    from: "add" | "less" | "more" | "picture",
  ) => void;
}) {
  return (
    <ul className="os-goods">
      {goodNames.map((good) => {
        const { name, size } = words.items[good];
        const count = shop.cart[good];
        const left = shop.stock[good];
        return (
          <li
            key={good}
            className="os-good"
            data-good={good}
            data-out={left === 0 || undefined}
          >
            {/* A shortcut for a pointer. The button below does the same. */}
            <div
              className="os-shot"
              onClick={() => {
                if (left > count) onAmount(good, count + 1, "picture");
              }}
            >
              <PictureFiles picture={goodPictures[good]} alt="" when="first" />
            </div>
            <div className="os-what">
              <h3>{name}</h3>
              <p className="os-price">
                <Money
                  value={goods[good].price[shop.market]}
                  market={shop.market}
                  locale={locale}
                  words={words}
                />
              </p>
              <p className="os-size">{size}</p>
            </div>
            <div className="os-buy">
              {count === 0 ? (
                <button
                  type="button"
                  className="os-add"
                  disabled={left === 0}
                  onClick={() => onAmount(good, 1, "add")}
                >
                  {left === 0 ? words.out : words.add}
                  <VisuallyHidden> {name}</VisuallyHidden>
                </button>
              ) : (
                <div role="group" aria-label={name} className="os-amount">
                  <button
                    type="button"
                    aria-label={words.less}
                    className="os-less"
                    onClick={() => onAmount(good, count - 1, "less")}
                  />
                  <output>{count}</output>
                  <button
                    type="button"
                    aria-label={words.more}
                    className="os-more"
                    disabled={count >= left}
                    onClick={() => onAmount(good, count + 1, "more")}
                  />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** One question of the order. Each country has its own methods. */
function Methods({
  of,
  title,
  lists,
  shop,
  onChange,
}: {
  of: "pay" | "ship";
  title: string;
  lists: ShopWords["pays"];
  shop: Shop;
  onChange: (action: ShopAction) => void;
}) {
  return (
    <fieldset className={`os-${of}`}>
      <legend>{title}</legend>
      {markets.map((market) => (
        <div key={market} hidden={market !== shop.market}>
          {lists[market].map((method, index) => (
            <label key={method} className="os-pick">
              <input
                type="radio"
                name={`os-${of}-${market}`}
                checked={shop[of] === index}
                onChange={() => onChange({ type: "method", of, index })}
              />
              <span>{method}</span>
            </label>
          ))}
        </div>
      ))}
    </fieldset>
  );
}

/**
 * The basket, and in the same place the order the customer follows. On a wide
 * screen both keep their room, so the sheet never changes its height.
 */
export function Sheet({
  shop,
  order,
  stage,
  locale,
  words,
  onChange,
  onPlace,
}: SideProps & {
  /** The order that is followed, and the stage the customer sees by now. */
  order: Order | undefined;
  stage: Stage;
  onChange: (action: ShopAction) => void;
  onPlace: () => void;
}) {
  const money = (value: number): ReactNode => (
    <Money value={value} market={shop.market} locale={locale} words={words} />
  );
  const count = countOf(shop.cart);
  return (
    <form
      className="os-sheet web-cut"
      onSubmit={(event) => {
        event.preventDefault();
        onPlace();
      }}
    >
      <div className="os-basket" data-off={order ? true : undefined}>
        <div className="os-list">
          <h3>{words.basket}</h3>
          <div className="os-lines">
            {count === 0 ? (
              <p>{words.empty}</p>
            ) : (
              <ul>
                {goodNames
                  .filter((good) => shop.cart[good] > 0)
                  .map((good) => (
                    <li
                      // Another number is another line, so its mark shows again.
                      key={`${good} ${shop.cart[good]}`}
                      data-new={shop.fresh === good || undefined}
                    >
                      <span>
                        {words.items[good].name} × {shop.cart[good]}
                      </span>
                      <span>
                        {formatNumber(
                          locale,
                          shop.cart[good] * goods[good].price[shop.market],
                        )}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
          <p className="os-total">
            <span>{words.total}</span>{" "}
            <b>{money(costOf(shop.cart, shop.market))}</b>
          </p>
        </div>
        <Methods
          of="pay"
          title={words.pay}
          lists={words.pays}
          shop={shop}
          onChange={onChange}
        />
        <Methods
          of="ship"
          title={words.ship}
          lists={words.ships}
          shop={shop}
          onChange={onChange}
        />
        <button
          type="submit"
          className="os-place web-cut"
          disabled={count === 0}
        >
          {words.place}
        </button>
      </div>
      <div className="os-track" data-off={order ? undefined : true}>
        <p className="os-got">
          <Fill text={words.got} n={order?.number ?? shop.next} />
        </p>
        <button
          type="button"
          className="os-again"
          onClick={() => onChange({ type: "again" })}
        >
          {words.again}
        </button>
        <ol className="os-stages" style={withVars({ "--p": stage / 3 })}>
          {words.stages.map((name, at) => (
            <li
              key={name}
              data-on={(order && at <= stage) || undefined}
              aria-current={order && at === stage ? "step" : undefined}
            >
              <i aria-hidden="true" />
              <span>{name}</span>
            </li>
          ))}
        </ol>
        <div className="os-spot" aria-hidden="true">
          {/* Always here, so it is loaded by the time it is sent. */}
          <Piece
            piece={pieces.parcel}
            className="os-parcel"
            data-off={stage < 2 || undefined}
          />
        </div>
      </div>
    </form>
  );
}
