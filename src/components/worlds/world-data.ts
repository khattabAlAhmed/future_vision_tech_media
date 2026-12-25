import "server-only";

import { stegaClean } from "next-sanity";

import type { RichTextValue } from "@/components/content/rich-text";
import type { YouTubeVideoProjection } from "@/components/media/video-player";
import { planNames } from "@/components/services/web-development/plans";
import { markets, type Locale, type Market } from "@/lib/i18n/editions";
import { marketsFor } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";
import { servicePageFor } from "@/lib/services/page-names";
import type { ImageProjection } from "@/sanity/lib/image";
import { fetchSanity } from "@/sanity/lib/fetch";
import type { DynamicFetchOptions } from "@/sanity/lib/live";
import { listParams } from "@/sanity/lib/params";
import { doorWorldQuery } from "@/sanity/lib/queries";

import type {
  ServiceComparison,
  ServiceLine,
  SiteKind,
  WorldServicePage,
} from "./service-parts";
import type { DoorWorld, WorldService, WorldStep, WorldWork } from "./types";

/** Every `_type` doorWorldQuery reads (spec 0019, AC-7). */
export const doorWorldTags = ["siteSettings", "work", "client", "service"];

const hasImage = (image: ImageProjection | null | undefined) =>
  image?.image?.asset ? image : null;

/** Steps with both a title and a text; the rest are dropped. */
export function cleanSteps(
  steps:
    | readonly {
        _key: string;
        title: string | null;
        text: string | null;
      }[]
    | null
    | undefined,
): WorldStep[] {
  return (steps ?? []).flatMap((step) =>
    step.title?.trim() && step.text?.trim()
      ? [{ key: step._key, title: step.title, text: step.text }]
      : [],
  );
}

type RawWork = {
  slug: string | null;
  title: string | null;
  year: number | null;
  clientName: string | null;
  serviceTitles: (string | null)[] | null;
  coverImage: ImageProjection | null;
};

/** Work with a slug and a title; service titles without blanks. */
export function cleanWork(
  list: readonly RawWork[] | null | undefined,
): WorldWork[] {
  return (list ?? []).flatMap((work) => {
    const slug = stegaClean(work.slug);
    if (!slug || !work.title?.trim()) return [];
    return [
      {
        slug,
        title: work.title,
        year: work.year,
        clientName: work.clientName,
        serviceTitles: (work.serviceTitles ?? []).filter(
          (title): title is string => Boolean(title?.trim()),
        ),
        coverImage: hasImage(work.coverImage),
      },
    ];
  });
}

type RawService = {
  slug: string | null;
  title: string | null;
  summary: string | null;
  layer?: string | null;
  glyph?: string | null;
  coverImage: ImageProjection | null;
};

/** Services with a slug and a title; layer and glyph cleaned of stega. */
export function cleanServices(
  list: readonly RawService[] | null | undefined,
): WorldService[] {
  return (list ?? []).flatMap((service) => {
    const slug = stegaClean(service.slug);
    if (!slug || !service.title?.trim()) return [];
    return [
      {
        slug,
        title: service.title,
        summary: service.summary,
        layer: stegaClean(service.layer) ?? null,
        glyph: stegaClean(service.glyph) ?? null,
        coverImage: hasImage(service.coverImage),
      },
    ];
  });
}

const playable = (video: YouTubeVideoProjection | null | undefined) =>
  video?.url && video.title ? video : null;

/** A door's steps, Seen hero still, showreel and selected work. */
export async function readDoorWorld(
  locale: Locale,
  market: Market,
  side: Side,
  options: DynamicFetchOptions,
): Promise<DoorWorld> {
  const data = await fetchSanity({
    query: doorWorldQuery,
    params: { ...listParams(locale, market, options.perspective), side },
    tags: doorWorldTags,
    ...options,
  });
  return {
    process: cleanSteps(data.process),
    heroImage: hasImage(data.heroImage),
    showreel: playable(data.showreel),
    work: cleanWork(data.work).slice(0, side === "built" ? 2 : 3),
  };
}

type RawStep = { _key: string; title: string | null; text: string | null };
type RawLine = { _key: string; text: string | null };

/** The lines that hold a text; the rest are dropped. */
const cleanLines = (
  lines: readonly RawLine[] | null | undefined,
): ServiceLine[] =>
  (lines ?? []).flatMap((line) =>
    line.text?.trim() ? [{ key: line._key, text: line.text }] : [],
  );

type RawComparison = {
  intro: string | null;
  other: string | null;
  ours: string | null;
  rows:
    | {
        _key: string;
        label: string | null;
        other: string | null;
        ours: string | null;
      }[]
    | null;
};

/** The comparison with its full rows, or null without a name or a row. */
function cleanComparison(
  comparison: RawComparison | null | undefined,
): ServiceComparison | null {
  if (!comparison?.other?.trim() || !comparison.ours?.trim()) return null;
  const rows = (comparison.rows ?? []).flatMap((row) =>
    row.label?.trim() && row.other?.trim() && row.ours?.trim()
      ? [{ key: row._key, label: row.label, other: row.other, ours: row.ours }]
      : [],
  );
  if (rows.length === 0) return null;
  return {
    intro: comparison.intro?.trim() ? comparison.intro : null,
    other: comparison.other,
    ours: comparison.ours,
    rows,
  };
}

type RawPair = { ar: string | null; en: string | null } | null;
type RawBothLanguages = { title: RawPair; summary: RawPair } | null;

/** Both languages of the title and summary; `title` fills a missing title. */
function cleanBothLanguages(
  both: RawBothLanguages | undefined,
  title: string,
): NonNullable<WorldServicePage["bothLanguages"]> {
  const { title: titles, summary } = stegaClean(
    both ?? { title: null, summary: null },
  );
  const filled = (text: string | null | undefined) =>
    text?.trim() ? text : null;
  const spare = stegaClean(title);
  return {
    title: {
      ar: filled(titles?.ar) ?? spare,
      en: filled(titles?.en) ?? spare,
    },
    summary: { ar: filled(summary?.ar), en: filled(summary?.en) },
  };
}

type RawKind = RawStep & { plan: string | null; parts: RawLine[] | null };

/** Kinds with a title, a text, a known plan and five parts, each plan once. */
function cleanKinds(kinds: readonly RawKind[] | null | undefined): SiteKind[] {
  const complete = (kinds ?? []).flatMap((kind) => {
    const name = stegaClean(kind.plan);
    const plan = planNames.find((known) => known === name);
    const [first, second, third, fourth, fifth, ...more] = cleanLines(
      kind.parts,
    ).map((part) => part.text);
    if (!plan || !kind.title?.trim() || !kind.text?.trim()) return [];
    if (!first || !second || !third || !fourth || !fifth || more.length > 0) {
      return [];
    }
    return [
      {
        key: kind._key,
        plan,
        title: kind.title,
        text: kind.text,
        parts: [first, second, third, fourth, fifth] as const,
      },
    ];
  });
  return complete.filter(
    (kind, index) =>
      complete.findIndex((other) => other.plan === kind.plan) === index,
  );
}

/**
 * What the cleaner reads from `servicePageQuery`, loose enough for both the
 * published read and the stega encoded draft read.
 */
type ServiceInput = {
  slug: string | null;
  side: string | null;
  page: string | null;
  market: string | null;
  _updatedAt: string;
  seo: { title: string | null; description: string | null };
  title: string | null;
  summary: string | null;
  bothLanguages: RawBothLanguages;
  body: RichTextValue | null;
  coverImage: ImageProjection | null;
  layer: string | null;
  glyph: string | null;
  specs: { _key: string; label: string | null; value: string | null }[] | null;
  deliverables: RawStep[] | null;
  steps: RawStep[] | null;
  costFactors: RawLine[] | null;
  needs: RawLine[] | null;
  comparison: RawComparison | null;
  kinds: RawKind[] | null;
  stills: (ImageProjection & { _key: string })[] | null;
  reel: YouTubeVideoProjection | null;
  doorServices: RawService[];
  process: RawStep[] | null;
  relatedWork: RawWork[];
  faq: { _id: string; question: string | null; answer: RichTextValue | null }[];
};

/** A service page read, cleaned for the templates (specs 0019.1 and 0023). */
export function toWorldServicePage(service: ServiceInput): WorldServicePage {
  const side = stegaClean(service.side) === "seen" ? "seen" : "built";
  const page = servicePageFor(stegaClean(service.page), side);
  const offeredIn = stegaClean(service.market);
  const ownSteps = page ? cleanSteps(service.steps) : [];
  return {
    slug: stegaClean(service.slug) ?? "",
    side,
    page,
    markets: marketsFor(
      markets.find((market) => market === offeredIn) ?? "all",
      "service",
    ),
    updatedAt: stegaClean(service._updatedAt),
    seo: {
      title: stegaClean(service.seo.title),
      description: stegaClean(service.seo.description),
    },
    title: service.title ?? "",
    summary: service.summary,
    bothLanguages: page
      ? cleanBothLanguages(service.bothLanguages, service.title ?? "")
      : null,
    body: service.body?.length ? service.body : null,
    coverImage: hasImage(service.coverImage),
    layer: stegaClean(service.layer) ?? null,
    glyph: stegaClean(service.glyph) ?? null,
    specs: (service.specs ?? []).flatMap((spec) =>
      spec.label?.trim() && spec.value?.trim()
        ? [{ key: spec._key, label: spec.label, value: spec.value }]
        : [],
    ),
    deliverables: cleanSteps(service.deliverables),
    stills: (service.stills ?? []).flatMap((still) =>
      still.image?.asset ? [{ ...still, key: still._key }] : [],
    ),
    reel: playable(service.reel),
    doorServices: cleanServices(service.doorServices),
    process: ownSteps.length > 0 ? ownSteps : cleanSteps(service.process),
    costFactors: cleanLines(service.costFactors),
    needs: cleanLines(service.needs),
    comparison: cleanComparison(service.comparison),
    kinds: page === "web-development" ? cleanKinds(service.kinds) : [],
    relatedWork: cleanWork(service.relatedWork),
    faq: service.faq.flatMap((item) =>
      item.question?.trim() && item.answer?.length
        ? [{ id: item._id, question: item.question, answer: item.answer }]
        : [],
    ),
  };
}
