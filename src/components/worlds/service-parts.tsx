import { RichText, type RichTextValue } from "@/components/content/rich-text";
import { Disclosure, DisclosureGroup } from "@/components/ui/disclosure";
import type { YouTubeVideoProjection } from "@/components/media/video-player";
import type { PlanName } from "@/components/services/web-development/plans";
import type { Locale, Market } from "@/lib/i18n/editions";
import type { Side } from "@/lib/nav/nav";
import type { ServicePageName } from "@/lib/services/page-names";
import type { ImageProjection } from "@/sanity/lib/image";

import type { WorldService, WorldStep, WorldWork } from "./types";

/** One short line of a list, such as a cost factor (spec 0023). */
export interface ServiceLine {
  key: string;
  text: string;
}

/** The usual choice beside ours. Never without both names and a full row. */
export interface ServiceComparison {
  intro: string | null;
  /** The two column names. */
  other: string;
  ours: string;
  rows: { key: string; label: string; other: string; ours: string }[];
}

/** One kind of site on the Web development page (spec 0023.1). */
export interface SiteKind {
  key: string;
  plan: PlanName;
  title: string;
  text: string;
  /** In the order a visitor meets them; the last is the step they came for. */
  parts: readonly [string, string, string, string, string];
}

/**
 * One service page, cleaned for the door templates (spec 0019.1) and the main
 * pages (spec 0023). In a draft the texts carry stega marks; the names, `seo`
 * and `updatedAt` never do.
 */
export interface WorldServicePage {
  slug: string;
  side: Side;
  /** The main page the service uses, or null for the shared page. */
  page: ServicePageName | null;
  /** Where the service is offered, for `serviceNode()`. */
  markets: readonly Market[];
  updatedAt: string;
  /** What `pageMetadata()` gets, before the brand name is added. */
  seo: { title: string | null; description: string | null };
  title: string;
  summary: string | null;
  /**
   * The title and summary in both languages, clean of stega, for a main page
   * that shows them side by side. Null on the shared page. A missing title
   * takes the current language's; a missing summary stays null.
   */
  bothLanguages: {
    title: Record<Locale, string>;
    summary: Record<Locale, string | null>;
  } | null;
  body: RichTextValue | null;
  coverImage: ImageProjection | null;
  layer: string | null;
  glyph: string | null;
  specs: { key: string; label: string; value: string }[];
  deliverables: WorldStep[];
  stills: (ImageProjection & { key: string })[];
  reel: YouTubeVideoProjection | null;
  doorServices: WorldService[];
  /** The service's own steps on a main page, else the steps of its side. */
  process: WorldStep[];
  costFactors: ServiceLine[];
  needs: ServiceLine[];
  comparison: ServiceComparison | null;
  /** Only on the Web development page, each plan once. */
  kinds: SiteKind[];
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
