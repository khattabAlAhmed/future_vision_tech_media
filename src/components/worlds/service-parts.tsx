import { RichText, type RichTextValue } from "@/components/content/rich-text";
import { Disclosure, DisclosureGroup } from "@/components/ui/disclosure";
import type { YouTubeVideoProjection } from "@/components/media/video-player";
import type { ImageProjection } from "@/sanity/lib/image";

import type { WorldService, WorldStep, WorldWork } from "./types";

/** One service page, cleaned for the door templates (spec 0019.1). */
export interface WorldServicePage {
  slug: string;
  title: string;
  summary: string | null;
  body: RichTextValue | null;
  coverImage: ImageProjection | null;
  layer: string | null;
  glyph: string | null;
  specs: { key: string; label: string; value: string }[];
  deliverables: WorldStep[];
  stills: (ImageProjection & { key: string })[];
  reel: YouTubeVideoProjection | null;
  doorServices: WorldService[];
  process: WorldStep[];
  relatedWork: WorldWork[];
  faq: { id: string; question: string; answer: RichTextValue }[];
}

/** The service FAQ in a disclosure group (AC-D12, AC-D15). */
export function ServiceFaq({
  heading,
  items,
  side,
}: {
  heading: string;
  items: WorldServicePage["faq"];
  side: "built" | "seen";
}) {
  if (items.length === 0) return null;
  return (
    <section
      data-door={side}
      aria-labelledby="service-faq"
      className="@container/split bg-surface py-section text-ink"
    >
      <div className="mx-auto grid w-full max-w-site grid-cols-1 gap-10 px-gutter split:grid-cols-12">
        <h2
          id="service-faq"
          className="font-display text-heading-1 split:col-span-4"
        >
          {heading}
        </h2>
        <DisclosureGroup id="service-faq-list" className="split:col-span-8">
          {items.map((item) => (
            <Disclosure key={item.id} title={item.question}>
              <RichText value={item.answer} />
            </Disclosure>
          ))}
        </DisclosureGroup>
      </div>
    </section>
  );
}
