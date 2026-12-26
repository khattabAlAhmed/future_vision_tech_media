import { otherMarket, type Market } from "@/lib/i18n/editions";

import type { LandsWords } from "./words";

/**
 * Payment and delivery in the two countries (AC-S7), the edition's own first.
 * On a phone it reads one country after the other. The roles say what the
 * elements already are: a browser forgets a table that is set out as blocks.
 */
export function Lands({
  market,
  words,
}: {
  market: Market;
  words: LandsWords;
}) {
  const order = [market, otherMarket(market)];
  return (
    <section
      aria-labelledby="os-lands"
      className="web-section wa-base os-lands"
    >
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="os-lands" className="web-h2">
            {words.title}
          </h2>
          <p>{words.text}</p>
        </div>
        <table role="table" aria-labelledby="os-lands">
          <thead role="rowgroup">
            <tr role="row">
              <td role="cell" />
              {order.map((land) => (
                <th key={land} role="columnheader" scope="col">
                  {words.lands[land].name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {words.rows.map((row, index) => (
              <tr key={row} role="row">
                <th role="rowheader" scope="row">
                  {row}
                </th>
                {order.map((land) => (
                  <td key={land} role="cell" data-name={row}>
                    {words.lands[land].cells[index]?.map((text) => (
                      <p key={text}>{text}</p>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
