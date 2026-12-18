import "server-only";

import { stegaClean } from "next-sanity";

import type { RichTextValue } from "@/components/content/rich-text";
import type { YouTubeVideoProjection } from "@/components/media/video-player";
import type { Locale, Market } from "@/lib/i18n/editions";
import type { Side } from "@/lib/nav/nav";
import type { ImageProjection } from "@/sanity/lib/image";
import { fetchSanity } from "@/sanity/lib/fetch";
import type { DynamicFetchOptions } from "@/sanity/lib/live";
import { listParams } from "@/sanity/lib/params";
import { doorWorldQuery } from "@/sanity/lib/queries";

import type { WorldServicePage } from "./service-parts";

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

/** A service page read, cleaned for the door templates (spec 0019.1). */
type RawStep = { _key: string; title: string | null; text: string | null };

/**
 * What the cleaner reads from `servicePageQuery`, loose enough for both the
 * published read and the stega encoded draft read.
 */
type ServiceInput = {
  slug: string | null;
  title: string | null;
  summary: string | null;
  body: RichTextValue | null;
  coverImage: ImageProjection | null;
  layer: string | null;
  glyph: string | null;
  specs: { _key: string; label: string | null; value: string | null }[] | null;
  deliverables: RawStep[] | null;
  stills: (ImageProjection & { _key: string })[] | null;
  reel: YouTubeVideoProjection | null;
  doorServices: RawService[];
  process: RawStep[] | null;
  relatedWork: RawWork[];
  faq: { _id: string; question: string | null; answer: RichTextValue | null }[];
};

export function toWorldServicePage(service: ServiceInput): WorldServicePage {
  return {
    slug: stegaClean(service.slug) ?? "",
    title: service.title ?? "",
    summary: service.summary,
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
    process: cleanSteps(service.process),
    relatedWork: cleanWork(service.relatedWork),
    faq: service.faq.flatMap((item) =>
      item.question?.trim() && item.answer?.length
        ? [{ id: item._id, question: item.question, answer: item.answer }]
        : [],
    ),
  };
}
