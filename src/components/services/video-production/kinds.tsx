import type { Locale } from "@/lib/i18n/editions";

import { Iso } from "./parts";
import type { KindsWords } from "./words";

/**
 * The types of films (AC-V9). The roles say what the elements already are,
 * because a browser forgets a table whose cells are set out as blocks.
 */
export function Kinds({
  locale,
  words,
}: {
  locale: Locale;
  words: KindsWords;
}) {
  return (
    <section
      aria-labelledby="vp-kinds"
      className="vp-kinds web-section wa-base"
    >
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="vp-kinds" className="web-h2">
            {words.title}
          </h2>
          <p>{words.text}</p>
        </div>
        <table role="table" aria-labelledby="vp-kinds">
          <thead role="rowgroup">
            <tr role="row">
              {words.columns.map((name) => (
                <th key={name} role="columnheader" scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {words.rows.map(([kind, ...cells]) => (
              <tr key={kind} role="row">
                <th role="rowheader" scope="row">
                  {kind}
                </th>
                {cells.map((text, i) => (
                  <td key={i} role="cell" data-name={words.columns[i + 1]}>
                    <Iso text={text} locale={locale} />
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
