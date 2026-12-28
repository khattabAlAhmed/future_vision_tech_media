import type { Locale } from "@/lib/i18n/editions";

import { Iso } from "./parts";

/** Three sentences between two friezes of the house. */
export function How({
  locale,
  words,
}: {
  locale: Locale;
  words: readonly string[];
}) {
  return (
    <div className="sm-how">
      <i className="sm-frieze" />
      <ol>
        {words.map((text) => (
          <li key={text}>
            <Iso text={text} locale={locale} />
          </li>
        ))}
      </ol>
      <i className="sm-frieze" />
    </div>
  );
}
