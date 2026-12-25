import type { SiteKind } from "@/components/worlds/service-parts";
import type { Locale } from "@/lib/i18n/editions";

import type { KindsWords } from "./words";

/** The kinds of site, built from nine blocks (AC-W13). */
export function Kinds({
  kinds,
  words,
}: {
  kinds: readonly SiteKind[];
  locale: Locale;
  words: KindsWords;
}) {
  if (kinds.length < 2) return null;
  return (
    <section aria-labelledby="web-kinds" className="web-section">
      <div className="web-wrap web-head">
        <h2 id="web-kinds" className="web-h2">
          {words.title}
        </h2>
        <p>{words.textFor[kinds.length]}</p>
      </div>
    </section>
  );
}
