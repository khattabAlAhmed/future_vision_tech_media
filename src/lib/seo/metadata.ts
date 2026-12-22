import type { Metadata } from "next";

import { getEdition } from "@/lib/i18n/current";
import {
  editionKeys,
  editions,
  markets as allMarkets,
  type Edition,
  type Market,
} from "@/lib/i18n/editions";
import { buildAlternates, editionPath } from "@/lib/i18n/paths";
import { getSiteUrl } from "@/lib/site-url";
import { getSiteSettings } from "@/sanity/lib/site-settings";

import { isIndexable, noindexRobots } from "./indexable";
import { shareArtPath, type ShareKind } from "./share-art";
import { shareImageSize, shareImageUrl, type SeoImage } from "./share-image";

/** What a page passes in: its `seo` projection (spec 0002 fallbacks applied). */
export interface PageSeo {
  title: string | null;
  description: string | null;
  image: SeoImage | null;
}

export interface PageMetadataInput {
  /** After the edition, from the page's own segments: `""` for home. */
  path: string;
  /** Where the page exists. Default: both markets. */
  markets?: readonly Market[];
  seo: PageSeo;
  /** Which art to share when the CMS has no image. Default: `default`. */
  shareKind?: ShareKind;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
}

/** `{page} | {brandShort}`, never adding the suffix twice. */
export function fullTitle(page: string, brandShort: string): string {
  const suffix = ` | ${brandShort}`;
  if (page === brandShort || page.endsWith(suffix)) return page;
  return `${page}${suffix}`;
}

function filled(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/** The OG locales of the other editions where the page exists, unique. */
function alternateLocales(
  edition: Edition,
  markets: readonly Market[],
): string[] {
  const own = editions[edition].ogLocale;
  const others = editionKeys
    .filter((key) => markets.includes(editions[key].market))
    .map((key) => editions[key].ogLocale as string)
    .filter((locale) => locale !== own);
  return [...new Set(others)];
}

/** The part of `siteSettingsQuery` the metadata reads. */
export interface MetadataSettings {
  brandShort: string | null;
  defaultSeo: { description: string | null; image: SeoImage | null } | null;
}

interface BuildInput extends PageMetadataInput {
  edition: Edition;
  settings: MetadataSettings;
  origin: URL;
  indexable: boolean;
}

/**
 * The page's full metadata (spec 0006, AC-1), pure. Every value falls back
 * to the site defaults, so no tag is ever empty. The share image is the
 * page's, else the site default, else the art (spec 0020.4, AC-Y7).
 */
export function buildPageMetadata({
  edition,
  settings,
  origin,
  indexable,
  path,
  markets = allMarkets,
  seo,
  shareKind = "default",
  type = "website",
  publishedTime,
  modifiedTime,
}: BuildInput): Metadata {
  const brandShort = settings.brandShort ?? "";
  const pageTitle = filled(seo.title) ? seo.title : brandShort;
  const title = fullTitle(pageTitle, brandShort);
  const description = filled(seo.description)
    ? seo.description
    : (settings.defaultSeo?.description ?? "");
  const imageUrl =
    shareImageUrl(seo.image) ??
    shareImageUrl(settings.defaultSeo?.image ?? null) ??
    new URL(shareArtPath(shareKind, editions[edition].locale), origin).href;
  const images = [{ url: imageUrl, ...shareImageSize, alt: pageTitle }];
  const url = new URL(editionPath(edition, path), origin).href;

  const openGraph: Metadata["openGraph"] = {
    title,
    description,
    url,
    siteName: brandShort,
    locale: editions[edition].ogLocale,
    alternateLocale: alternateLocales(edition, markets),
    images,
    ...(type === "article"
      ? { type: "article", publishedTime, modifiedTime }
      : { type: "website" }),
  };

  return {
    title: { absolute: title },
    description,
    alternates: buildAlternates(edition, path, markets),
    openGraph,
    twitter: { card: "summary_large_image", title, description, images },
    ...(indexable ? {} : { robots: noindexRobots }),
  };
}

/**
 * The one metadata helper every indexable page's `generateMetadata` returns
 * (the page SEO contract, spec 0006). Reads published site settings only,
 * never drafts, so the tags sit in the prerendered HTML. Throws when site
 * settings cannot be read, so a build fails rather than ship empty tags.
 */
export async function pageMetadata(
  input: PageMetadataInput,
): Promise<Metadata> {
  const { edition, locale, market } = await getEdition();
  const settings = await getSiteSettings(locale, market);
  if (!settings) {
    throw new Error(
      `Site settings could not be read for /${edition}; refusing to render empty SEO tags.`,
    );
  }
  return buildPageMetadata({
    ...input,
    edition,
    settings,
    origin: getSiteUrl(),
    indexable: isIndexable(),
  });
}
