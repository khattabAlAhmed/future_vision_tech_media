import { AmbientVideo } from "@/components/media/ambient-video";
import { SanityImage } from "@/components/media/sanity-image";
import { VideoPlayer } from "@/components/media/video-player";
import { Heading } from "@/components/ui/heading";
import { MediaFrame } from "@/components/ui/media-frame";
import { Text } from "@/components/ui/text";
import { editions, type Edition } from "@/lib/i18n/editions";
import type { MediaRatio } from "@/lib/media/ratio";
import { fetchSanity } from "@/sanity/lib/fetch";
import { siteSettingsQuery } from "@/sanity/lib/queries";

import type { PreviewCopy } from "./fixtures";

const ratios: MediaRatio[] = ["16/9", "4/3", "1/1", "3/4"];

// The media pieces on real seed content (spec 0007, AC-17). Site settings is
// the one seed document the public site can read (no dot in its id), so the
// image set is the hero clip's poster. Published only, so the page stays
// prerendered.
export async function MediaPreview({
  edition,
  copy,
}: {
  edition: Edition;
  copy: PreviewCopy;
}) {
  const { locale, market } = editions[edition];
  const settings = await fetchSanity({
    query: siteSettingsQuery,
    params: { locale, market },
    tags: ["siteSettings"],
    perspective: "published",
    stega: false,
  });
  const heroClip = settings?.heroClip;
  const showreel = settings?.showreel;
  const image = heroClip?.poster;

  return (
    <div className="flex flex-col gap-16">
      <Text size="body-lg" tone="muted" className="max-w-(--container-prose)">
        {copy.media.intro}
      </Text>
      {image?.image?.asset ? (
        <div id="media-images" className="flex flex-col gap-8">
          <Heading level={3}>{copy.media.images}</Heading>
          <div className="grid items-start gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {ratios.map((ratio) => (
              <figure key={ratio} className="flex flex-col gap-3">
                <MediaFrame ratio={ratio} facet>
                  <SanityImage
                    image={image}
                    ratio={ratio}
                    sizes="(min-width: 64rem) 25vw, (min-width: 40rem) 50vw, 100vw"
                  />
                </MediaFrame>
                <figcaption className="text-small text-ink-muted">
                  <bdi dir="ltr">{ratio}</bdi>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ) : null}
      {heroClip && image?.image?.asset ? (
        <div id="media-hero-clip" className="flex flex-col gap-8">
          <Heading level={3}>{copy.media.heroClip}</Heading>
          <AmbientVideo
            clip={heroClip}
            ratio="16/9"
            sizes="(min-width: 88rem) 82rem, 100vw"
            facet
            locale={locale}
          />
        </div>
      ) : null}
      {showreel ? (
        <div className="grid items-start gap-12 lg:grid-cols-2">
          <div id="media-showreel-inline" className="flex flex-col gap-8">
            <Heading level={3}>{copy.media.showreelInline}</Heading>
            <VideoPlayer
              video={showreel}
              sizes="(min-width: 64rem) 41rem, 100vw"
              locale={locale}
              facet
            />
          </div>
          <div id="media-showreel-dialog" className="flex flex-col gap-8">
            <Heading level={3}>{copy.media.showreelDialog}</Heading>
            <VideoPlayer
              video={showreel}
              mode="dialog"
              sizes="(min-width: 64rem) 41rem, 100vw"
              locale={locale}
              facet
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
