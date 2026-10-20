import { MediaFrame } from "@/components/ui/media-frame";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import type { MediaRatio } from "@/lib/media/ratio";
import type { ImageProjection } from "@/sanity/lib/image";

import { AmbientVideoClient } from "./ambient-video-client";
import { SanityImage } from "./sanity-image";

/** What `ambientVideoProjection` returns. */
export interface AmbientVideoProjection {
  mp4: string | null;
  webm: string | null;
  poster: ImageProjection | null;
}

export interface AmbientVideoProps {
  clip: AmbientVideoProjection | null | undefined;
  ratio: MediaRatio;
  sizes: string;
  /** The poster is the page's LCP image. */
  lcp?: boolean;
  facet?: boolean;
  className?: string;
  locale: Locale;
}

/**
 * A short silent background clip (spec 0007, AC-15 to AC-17). The poster is
 * server rendered for everyone; the clip plays over it at the `full` motion
 * level only. No poster renders nothing; no clip file renders the poster.
 */
export function AmbientVideo({
  clip,
  ratio,
  sizes,
  lcp = false,
  facet = false,
  className,
  locale,
}: AmbientVideoProps) {
  const poster = clip?.poster;
  if (!clip || !poster?.image?.asset) return null;
  const { heroClip } = dictionaryFor(locale).ui;

  return (
    <MediaFrame ratio={ratio} facet={facet} className={className}>
      <SanityImage image={poster} ratio={ratio} sizes={sizes} lcp={lcp} />
      {clip.mp4 ? (
        <AmbientVideoClient
          mp4={clip.mp4}
          webm={clip.webm}
          text={{ pause: heroClip.pause, play: heroClip.play }}
        />
      ) : null}
    </MediaFrame>
  );
}
