import type { Edition, Locale } from "@/lib/i18n/editions";

import { LogoLive } from "./gate";
import { LogoParts } from "./logo-parts";
import { logoPlaces } from "./logo-places";
import type { LogoWords } from "./words";

/** A true example, our own logo: its parts, and its four uses (AC-B8). */
export const Logo = ({
  words,
  edition,
  locale,
}: {
  words: LogoWords;
  edition: Edition;
  locale: Locale;
}) => (
  <section aria-labelledby="bi-logo" className="bi-ours web-section">
    <div className="web-wrap">
      <div className="web-head">
        <h2 id="bi-logo" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
      <LogoLive
        words={words}
        logo={<LogoParts title={words.brand} />}
        places={logoPlaces(edition, locale, words.brand)}
      />
    </div>
  </section>
);
