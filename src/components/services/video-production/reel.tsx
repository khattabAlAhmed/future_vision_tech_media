import {
  VideoPlayer,
  type YouTubeVideoProjection,
} from "@/components/media/video-player";
import type { Locale } from "@/lib/i18n/editions";
import { parseYouTubeId } from "@/lib/media/youtube";

/** The service's own video, when the dashboard has one (AC-V11). */
export function Reel({
  video,
  locale,
  title,
}: {
  video: YouTubeVideoProjection | null;
  locale: Locale;
  title: string;
}) {
  // The player draws nothing without these, and a heading alone says nothing.
  if (!video?.title || !parseYouTubeId(video.url)) return null;
  return (
    <section
      aria-labelledby="vp-reel"
      className="vp-reel web-section wa-raised"
    >
      <div className="web-wrap">
        <h2 id="vp-reel" className="web-h2">
          {title}
        </h2>
        <VideoPlayer
          video={video}
          mode="dialog"
          sizes="(min-width: 88rem) 82rem, 94vw"
          locale={locale}
        />
      </div>
    </section>
  );
}
