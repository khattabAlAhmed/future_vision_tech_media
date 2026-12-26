import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { otherMarket, type Locale } from "@/lib/i18n/editions";

import { listOf, lowAt, type Counts } from "./goods";
import { Fill, Money, Piece, withVars } from "./parts";
import { goodNames, pieces, type GoodName } from "./pictures";
import { benchPlace, longest, runOf, sizes, spread } from "./shelf";
import { orderOf, type Order, type Shop, type ShopAction } from "./shop-state";
import type { ShopWords } from "./words";

// The owner's side of the counter (AC-S3, AC-S4).

interface SideProps {
  shop: Shop;
  locale: Locale;
  words: ShopWords;
}

/** What was sold today, each currency on its own. */
export function Sales({ shop, locale, words }: SideProps) {
  const other = otherMarket(shop.market);
  const shown = shop.sales[other] > 0 ? [shop.market, other] : [shop.market];
  return (
    <p className="os-sales">
      <span>{words.sales}</span>{" "}
      <b>
        {shown.map((market) => (
          <span key={market}>
            <Money
              value={shop.sales[market]}
              market={market}
              locale={locale}
              words={words}
            />{" "}
          </span>
        ))}
      </b>
    </p>
  );
}

/** A product as it stands on the shelf or on the bench. */
const ProductPiece = ({
  good,
  vars,
}: {
  good: GoodName;
  vars?: Readonly<Record<`--${string}`, string | number>>;
}) => {
  const { k, gap } = sizes[good];
  return (
    <Piece
      piece={pieces[good]}
      vars={{ "--k": k, "--gap": good === "jar" ? "var(--jg)" : gap, ...vars }}
    />
  );
};

function Row({
  good,
  count,
  words,
  onRefill,
}: {
  good: GoodName;
  count: number;
  words: ShopWords;
  onRefill: (good: GoodName) => void;
}) {
  const { name } = words.items[good];
  const isLow = count > 0 && count <= lowAt;
  return (
    <div
      className="os-group"
      data-good={good}
      data-level={count === 0 ? "none" : isLow ? "low" : undefined}
      style={withVars({ "--run": runOf(good).toFixed(4) })}
    >
      <div className="os-row" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <ProductPiece key={i} good={good} />
        ))}
      </div>
      <p className="os-tag">
        <b>{name}</b>{" "}
        <span>
          {count === 0 ? words.none : <Fill text={words.left} n={count} />}
        </span>
        {isLow ? <span> {words.low}</span> : null}
      </p>
      {count === 0 ? (
        <button
          type="button"
          className="os-refill"
          onClick={() => onRefill(good)}
        >
          {words.refill}
          <VisuallyHidden> {name}</VisuallyHidden>
        </button>
      ) : null}
    </div>
  );
}

/** The shelves are the stock. `stock` counts what has not left them yet. */
export function Shelves({
  stock,
  words,
  onRefill,
}: {
  stock: Counts;
  words: ShopWords;
  onRefill: (good: GoodName) => void;
}) {
  const row = (good: GoodName) => (
    <Row
      key={good}
      good={good}
      count={stock[good]}
      words={words}
      onRefill={onRefill}
    />
  );
  return (
    <div
      role="group"
      aria-label={words.stock}
      className="os-shelves"
      style={withVars({
        "--fit": longest.toFixed(4),
        "--fit1": runOf("jar").toFixed(4),
        "--spread": spread.toFixed(4),
      })}
    >
      <div className="os-shelf">{row("jar")}</div>
      <div className="os-shelf">
        {row("comb")}
        {row("gift")}
      </div>
    </div>
  );
}

/** What stands on the bench: the products of the order, then its parcel. */
function Bench({ order }: { order: Order }) {
  if (order.stage === 1)
    return <Piece piece={pieces.parcel} className="os-parcel" />;
  if (order.stage !== 0) return null;
  const items = listOf(order.items);
  return items.map((good, index) => {
    const { row, across, steps } = benchPlace(index, items.length);
    return (
      <ProductPiece
        key={index}
        good={good}
        vars={{ "--r": row, "--c": across, "--of": steps }}
      />
    );
  });
}

/** The order's slip, with the one thing the owner can do now. */
function Slip({
  order,
  locale,
  words,
  onAct,
}: {
  order: Order;
  locale: Locale;
  words: ShopWords;
  onAct: () => void;
}) {
  const act = order.stage === 3 ? null : words.acts[order.stage];
  return (
    <article className="os-paper">
      <header>
        <span>
          <Fill text={words.order} n={order.number} />
        </span>
        <span>
          <Money
            value={order.total}
            market={order.market}
            locale={locale}
            words={words}
          />
        </span>
      </header>
      <p className="os-items">
        {goodNames
          .filter((good) => order.items[good] > 0)
          .map((good) => (
            <span key={good}>
              {words.items[good].name} × {order.items[good]}{" "}
            </span>
          ))}
      </p>
      <p>{words.pays[order.market][order.pay]}</p>
      <p>{words.ships[order.market][order.ship]}</p>
      {act ? (
        <button type="button" className="os-act" onClick={onAct}>
          {act}
        </button>
      ) : (
        <p className="os-items">{words.stages[order.stage]}</p>
      )}
    </article>
  );
}

export function Orders({
  shop,
  locale,
  words,
  onChange,
  onAct,
}: SideProps & {
  onChange: (action: ShopAction) => void;
  onAct: () => void;
}) {
  const open = orderOf(shop, shop.open);
  // The ones that still wait come first.
  const rest = shop.orders
    .filter((order) => order !== open)
    .toSorted(
      (one, two) =>
        Number(one.stage === 3) - Number(two.stage === 3) ||
        two.number - one.number,
    )
    .slice(0, open ? 4 : 8);
  return (
    <div className="os-orders" data-free={open ? undefined : true}>
      <h3>{words.orders}</h3>
      {rest.length > 0 ? (
        <ul className="os-rest">
          {rest.map((order) => (
            <li key={order.number}>
              <button
                type="button"
                data-open={order.number}
                onClick={() => onChange({ type: "open", number: order.number })}
              >
                <b>
                  <Fill text={words.order} n={order.number} />
                </b>{" "}
                <span>{words.stages[order.stage]}</span>{" "}
                <i>
                  <Money
                    value={order.total}
                    market={order.market}
                    locale={locale}
                    words={words}
                  />
                </i>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {shop.orders.length === 0 ? (
        <p className="os-none">{words.noOrders}</p>
      ) : null}
      <div className="os-bench" aria-hidden="true">
        {open ? <Bench key={open.number} order={open} /> : null}
      </div>
      <div className="os-hang">
        {open ? (
          <Slip
            key={open.number}
            order={open}
            locale={locale}
            words={words}
            onAct={onAct}
          />
        ) : null}
      </div>
    </div>
  );
}
