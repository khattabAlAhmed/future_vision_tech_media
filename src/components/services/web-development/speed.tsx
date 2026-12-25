import type { Locale } from "@/lib/i18n/editions";

import { SpeedLive } from "./gate";
import type { SpeedWords } from "./words";

/** How this page loaded, measured in the visitor's browser (AC-W6). */
export function Speed({
  words: { title, text, reasons, ...live },
  locale = "en",
}: {
  words: SpeedWords;
  /** Only groups the digits, which both languages do alike. */
  locale?: Locale;
}) {
  return (
    <section aria-labelledby="web-speed" className="web-section">
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="web-speed" className="web-h2">
            {title}
          </h2>
          <p>{text}</p>
        </div>
        <SpeedLive locale={locale} words={live} />
        <ul className="ws-reasons">
          {reasons.map((reason) => (
            <li key={reason.title}>
              <h3 className="web-h3">{reason.title}</h3>
              <p className="mt-2">{reason.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
