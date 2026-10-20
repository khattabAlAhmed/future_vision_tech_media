import { SanityImage } from "@/components/media/sanity-image";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { MediaFrame } from "@/components/ui/media-frame";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import type { ImageProjection } from "@/sanity/lib/image";

export interface ServiceHeroProps {
  title: string;
  summary: string | null;
  side: "built" | "seen";
  coverImage: ImageProjection | null;
}

/**
 * The service page hero (spec 0008, AC-5), `split` layout with `image`
 * media: the text on the inline start side and the cover on the inline end
 * side from `lg` up, text first below. The cover is the page's LCP image.
 * Nothing here moves on first load (spec 0005, AC-8).
 */
export function ServiceHero({
  title,
  summary,
  side,
  coverImage,
}: ServiceHeroProps) {
  return (
    <Section door={side} className="pt-16 md:pt-24">
      <Container>
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="flex flex-col gap-6">
            <Heading level={1} size="display-2">
              {title}
            </Heading>
            {summary ? (
              <Text
                size="body-lg"
                tone="muted"
                className="max-w-(--container-prose)"
              >
                {summary}
              </Text>
            ) : null}
          </div>
          {coverImage?.image?.asset ? (
            <MediaFrame ratio="4/3" facet>
              <SanityImage
                image={coverImage}
                ratio="4/3"
                sizes="(min-width: 64rem) 50vw, 100vw"
                lcp
              />
            </MediaFrame>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}
