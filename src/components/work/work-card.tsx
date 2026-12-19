import { CornerFacets } from "@/components/brand/frames/corner-facet";
import { facetClip } from "@/components/brand/frames/facet-clip";
import { SanityImage } from "@/components/media/sanity-image";
import { Card } from "@/components/ui/card";
import { MediaFrame } from "@/components/ui/media-frame";
import { Tag } from "@/components/ui/tag";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";
import type { ImageProjection } from "@/sanity/lib/image";

/** One case study as the listing and the home page show it. */
export interface WorkItem {
  slug: string;
  title: string;
  summary: string | null;
  year: number | null;
  coverImage: ImageProjection | null;
  sides: Side[];
  sectors: { slug: string; title: string }[];
  clientName: string | null;
}

/** The hover facet frames, computed for each card ratio (spec 0020.2, AC-S8). */
const wideClip = { ...facetClip(16, 9, 0.05), hover: true };
const cardClip = { ...facetClip(4, 3, 0.07), hover: true };

export const workPath = (slug: string) => `/work/${slug}`;

/**
 * A case study teaser (spec 0013): the cover, the client and year as the
 * eyebrow, the title as the one link, and a Built or Seen tag per side.
 * `featured` spans the row at 16/9; `eager` loads the cover first.
 */
export function WorkCard({
  item,
  edition,
  locale,
  featured = false,
  eager = false,
  headingLevel = 2,
}: {
  item: WorkItem;
  edition: Edition;
  locale: Locale;
  featured?: boolean;
  eager?: boolean;
  headingLevel?: 2 | 3;
}) {
  const { ui } = dictionaryFor(locale);
  const ratio = featured ? "16/9" : "4/3";
  const eyebrow = [item.clientName, item.year ? String(item.year) : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card
      href={editionPath(edition, workPath(item.slug))}
      headingLevel={headingLevel}
      eyebrow={eyebrow || undefined}
      title={item.title}
      className={featured ? "lg:[&_h2]:text-heading-1" : undefined}
      media={
        item.coverImage?.image?.asset ? (
          <div className="relative">
            <MediaFrame ratio={ratio} clip={featured ? wideClip : cardClip}>
              <SanityImage
                image={item.coverImage}
                ratio={ratio}
                sizes={
                  featured
                    ? "(min-width: 88rem) 82rem, 100vw"
                    : "(min-width: 88rem) 40rem, (min-width: 48rem) 46vw, 100vw"
                }
                lcp={eager}
                className="motion-full:transition-[scale] motion-full:duration-700 motion-full:ease-out motion-full:group-hover:scale-[1.03]"
              />
            </MediaFrame>
            <CornerFacets sides={item.sides} />
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        {item.summary ? <p className="max-w-[40rem]">{item.summary}</p> : null}
        {item.sides.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {item.sides.map((side) => (
              <li key={side}>
                <Tag tone={side}>{ui.side[side]}</Tag>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Card>
  );
}
