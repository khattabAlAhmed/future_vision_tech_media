import Image from "next/image";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import type { Rendering } from "@/components/brand/art/render";
import { Loader } from "@/components/brand/states/loader";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionFor, editions, type Locale } from "@/lib/i18n/editions";
import type { MediaRatio } from "@/lib/media/ratio";
import { parseYouTubeId, youTubeWatchUrl } from "@/lib/media/youtube";
import type { ImageProjection } from "@/sanity/lib/image";

import { SanityImage } from "./sanity-image";
import { VideoPlayerClient, type VideoText } from "./video-player-client";

/** What `youtubeVideoProjection` returns. */
export interface YouTubeVideoProjection {
  url: string | null;
  title: string | null;
  duration: string | null;
  poster: ImageProjection | null;
}

export interface VideoPlayerProps {
  video: YouTubeVideoProjection | null | undefined;
  ratio?: MediaRatio;
  /** `dialog` plays in a wide dialog; the page keeps the poster. */
  mode?: "inline" | "dialog";
  sizes: string;
  locale: Locale;
  facet?: boolean;
  /** The loader's rendering: `lit` on Seen pages (spec 0020, AC-2). */
  rendering?: Rendering;
  className?: string;
}

function videoText(
  locale: Locale,
  title: string,
  duration: string | null,
): VideoText {
  const { video } = dictionaryFor(locale).ui;
  return {
    play: video.play(title),
    pause: video.pause,
    loading: video.loading,
    // Filled in on the client with the formatted times.
    position: video.position("{elapsed}", "{total}"),
    mute: video.mute,
    unmute: video.unmute,
    volume: video.volume,
    seek: video.seek,
    captionsOn: video.captionsOn,
    captionsOff: video.captionsOff,
    fullscreen: video.fullscreen,
    exitFullscreen: video.exitFullscreen,
    close: video.close,
    duration: duration ? video.duration(duration) : null,
    unavailable: video.unavailable,
    watchOnYouTube: video.watchOnYouTube,
  };
}

/**
 * A YouTube video in the site's own player (spec 0007, AC-7 to AC-13). The
 * poster, play button, title and duration are server rendered, and nothing
 * loads from YouTube until the visitor presses play. A URL that doesn't
 * parse, or no poster where the YouTube thumbnail can't fit, renders nothing.
 */
export function VideoPlayer({
  video,
  ratio = "16/9",
  mode = "inline",
  sizes,
  locale,
  facet = false,
  rendering = "drawn",
  className,
}: VideoPlayerProps) {
  const id = parseYouTubeId(video?.url);
  const title = video?.title;
  if (!video || !id || !title) return null;

  // The YouTube thumbnail is 4:3 with letterbox bars, which only a 16/9
  // frame crops away, so other ratios need a Sanity poster.
  const poster = video.poster?.image?.asset ? (
    <SanityImage image={video.poster} ratio={ratio} sizes={sizes} alt="" />
  ) : ratio === "16/9" ? (
    <Image
      src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
      alt=""
      fill
      unoptimized
      sizes={sizes}
    />
  ) : null;
  if (!poster) return null;

  const text = videoText(locale, title, video.duration);
  const { dir } = editions[editionFor(locale, "ye")];

  return (
    <VideoPlayerClient
      id={id}
      title={title}
      duration={video.duration}
      mode={mode}
      ratio={ratio}
      locale={locale}
      dir={dir}
      facet={facet}
      className={className}
      text={text}
      poster={poster}
      loader={
        <ArtTrigger>
          <Loader rendering={rendering} />
        </ArtTrigger>
      }
      noscript={
        <noscript>
          <a
            href={youTubeWatchUrl(id)}
            className="text-small font-semibold text-ink underline underline-offset-4"
          >
            {text.watchOnYouTube}
          </a>
        </noscript>
      }
    />
  );
}
