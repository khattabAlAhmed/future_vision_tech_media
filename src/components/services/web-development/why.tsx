import type { Locale } from "@/lib/i18n/editions";

import { Assistant } from "./assistant";
import { Bench } from "./bench";
import { Plate } from "./plate";
import type { Sample } from "./sample";
import type { WhyWords } from "./words";

/** Why us: the sample site, the assistant and the plate (AC-W7 to AC-W12). */
export function Why({
  locale,
  words,
  samples,
}: {
  locale: Locale;
  words: WhyWords;
  /** The roastery in both languages, for this edition's market. */
  samples: Readonly<Record<Locale, Sample>>;
}) {
  return (
    <section id="why" aria-labelledby="web-why" className="ww web-section">
      <div className="web-wrap web-head">
        <h2 id="web-why" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
      <Bench locale={locale} words={words.bench} samples={samples} />
      <Assistant words={words.assistant} sample={samples[locale]} />
      <div className="web-wrap">
        <Plate words={words.plate} />
      </div>
    </section>
  );
}
