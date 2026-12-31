import { SanityImage } from "@/components/media/sanity-image";
import {
  VideoPlayer,
  type YouTubeVideoProjection,
} from "@/components/media/video-player";
import type { WorldServicePage } from "@/components/worlds/service-parts";
import type { Locale } from "@/lib/i18n/editions";
import { parseYouTubeId } from "@/lib/media/youtube";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import type { MediaWords } from "./words";

/** The video, when the player has all it needs; a heading alone says nothing. */
export const playableReel = (
  reel: YouTubeVideoProjection | null,
): YouTubeVideoProjection | null =>
  reel?.title && parseYouTubeId(reel.url) ? reel : null;

/** The service's own film and stills, when the dashboard has any. */
export function Media({
  reel,
  stills,
  locale,
  ground,
  words,
}: {
  reel: YouTubeVideoProjection | null;
  stills: WorldServicePage["stills"];
  locale: Locale;
  ground: SectionGround;
  words: MediaWords;
}) {
  const hasStills = stills.length > 0;
  const ids = [reel ? "sv-reel" : null, hasStills ? "sv-stills" : null];
  return (
    <AnswerSection
      labelledBy={ids.filter(Boolean).join(" ")}
      ground={ground}
      className="sv-media"
    >
      {reel ? (
        <div>
          <h2 id="sv-reel" className="web-h2">
            {words.reel}
          </h2>
          <VideoPlayer
            video={reel}
            mode="dialog"
            sizes="(min-width: 88rem) 82rem, 94vw"
            locale={locale}
          />
        </div>
      ) : null}
      {hasStills ? (
        <div>
          <h2 id="sv-stills" className={reel ? "web-h2-small" : "web-h2"}>
            {words.stills}
          </h2>
          <ul className="sv-stills">
            {stills.map((still) => (
              <li key={still.key}>
                <SanityImage
                  image={still}
                  ratio="16/9"
                  sizes="(min-width: 88rem) 41rem, (min-width: 47.5rem) 46vw, 92vw"
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </AnswerSection>
  );
}
