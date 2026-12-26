import type { Locale } from "@/lib/i18n/editions";

import { RollerLive } from "./gate";
import type { SheetWords } from "./words";

/** The client's old list, and the record it becomes (AC-C7). */
export function Roller({
  locale,
  words,
}: {
  locale: Locale;
  words: SheetWords;
}) {
  return (
    <section
      aria-labelledby="cs-sheet"
      className="cs-sheet web-section wa-raised"
    >
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="cs-sheet" className="web-h2">
            {words.title}
          </h2>
          <p>
            {words.text} <span className="cs-hint">{words.hint}</span>
          </p>
        </div>
        <RollerLive locale={locale} words={words} />
      </div>
    </section>
  );
}
