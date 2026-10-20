import type { MetadataRoute } from "next";
import { stegaClean } from "next-sanity";

import { seoRouteTags, seoRoutes, seoRoutesParams } from "@/lib/seo/routes";
import { buildSitemap } from "@/lib/seo/sitemap";
import { getSiteUrl } from "@/lib/site-url";
import { fetchSanity } from "@/sanity/lib/fetch";
import { seoRoutesQuery } from "@/sanity/lib/queries";

// Built from the SEO route registry and published content only, cached by
// the `_type` tags it reads and refreshed by the publish webhook (spec 0006,
// AC-6, AC-7).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await fetchSanity({
    query: seoRoutesQuery,
    params: { ...seoRoutesParams(seoRoutes), locale: "en" },
    tags: seoRouteTags(seoRoutes),
    perspective: "published",
    stega: false,
  });
  return buildSitemap(seoRoutes, stegaClean(data), getSiteUrl().origin);
}
