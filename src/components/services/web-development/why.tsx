import type { Locale } from "@/lib/i18n/editions";

import type { Sample } from "./sample";
import type { WhyWords } from "./words";

/** Why us: the sample site, the assistant and the plate (AC-W7 to AC-W12). */
export function Why({
  words,
}: {
  locale: Locale;
  words: WhyWords;
  /** The roastery in both languages, for this edition's market. */
  samples: Readonly<Record<Locale, Sample>>;
}) {
  return (
    <section id="why" aria-labelledby="web-why" className="web-section">
      <div className="web-wrap web-head">
        <h2 id="web-why" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
    </section>
  );
}
