import type { Locale } from "@/lib/i18n/editions";

import { DayLive } from "./gate";
import { Iso, withVars } from "./parts";
import { hours, rowHeights } from "./shoot-day";
import type { DayWords } from "./words";

/** A sample shoot day, by the colour of the sky at each hour (AC-V10). */
export function Day({ locale, words }: { locale: Locale; words: DayWords }) {
  return (
    <section aria-labelledby="vp-day" data-tone="dark" className="vp-day">
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="vp-day" className="web-h2">
            {words.title}
          </h2>
          <p>{words.text}</p>
        </div>
      </div>
      <DayLive>
        <table role="table" aria-labelledby="vp-day">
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
            {words.rows.map(([time, work, who], i) => {
              const hour = hours[i];
              return (
                <tr
                  key={time}
                  role="row"
                  data-hour={hour?.at}
                  data-night={hour?.isNight}
                  style={withVars({ "--vp-tall": `${rowHeights[i] ?? 84}px` })}
                >
                  <th role="rowheader" scope="row">
                    <Iso text={time} locale={locale} />
                  </th>
                  <td role="cell">{work}</td>
                  <td role="cell">{who}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DayLive>
    </section>
  );
}
