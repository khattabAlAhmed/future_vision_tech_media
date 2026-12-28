import type { Locale } from "@/lib/i18n/editions";

import { Iso } from "./parts";
import type { VideoWords } from "./words";

/** How the work goes before the shoot, on three frames of a strip of film. */
export function How({
  locale,
  words,
}: {
  locale: Locale;
  words: VideoWords["how"];
}) {
  return (
    <div className="vp-how">
      <ol>
        {words.map((text) => (
          <li key={text}>
            <p>
              <Iso text={text} locale={locale} />
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
