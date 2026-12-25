import type { SiteKind } from "@/components/worlds/service-parts";
import type { Direction } from "@/lib/i18n/editions";

import { KindsLive } from "./gate";
import { frontPicture } from "./pictures";
import type { KindsWords } from "./words";

/** Fewer than two kinds compare nothing, so the section is left out. */
export const hasKinds = (kinds: readonly SiteKind[]): boolean =>
  kinds.length > 1;

/** The kinds of site, built from nine blocks (AC-W13). */
export function Kinds({
  kinds,
  dir,
  words,
}: {
  kinds: readonly SiteKind[];
  dir: Direction;
  words: KindsWords;
}) {
  if (!hasKinds(kinds)) return null;
  return (
    <section
      aria-labelledby="web-kinds"
      className="web-section wa-raised wa-kinds"
    >
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="web-kinds" className="web-h2">
            {words.title}
          </h2>
          <p>{words.textFor[kinds.length]}</p>
        </div>
        <KindsLive kinds={kinds} dir={dir} picture={frontPicture} />
      </div>
    </section>
  );
}
