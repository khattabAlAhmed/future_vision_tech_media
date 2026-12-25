import { stegaClean } from "next-sanity";

import { dictionaryFor } from "@/lib/i18n/dictionary";
import { buildLlmsTxt } from "@/lib/seo/llms";
import { seoRouteTags, seoRoutes, seoRoutesParams } from "@/lib/seo/routes";
import { getSiteUrl } from "@/lib/site-url";
import { fetchSanity } from "@/sanity/lib/fetch";
import {
  llmsServicesQuery,
  organizationQuery,
  seoRoutesQuery,
} from "@/sanity/lib/queries";

// Every read is cached and tagged, so this handler is prerendered and the
// publish webhook refreshes it like the sitemap (spec 0006, AC-7, AC-11).
const published = { perspective: "published", stega: false } as const;

async function readFacts(locale: "ar" | "en") {
  const facts = await fetchSanity({
    query: organizationQuery,
    params: { locale },
    tags: ["siteSettings"],
    ...published,
  });
  if (!facts) throw new Error("Site settings could not be read for llms.txt.");
  return facts;
}

async function readRoutes(locale: "ar" | "en") {
  const data = await fetchSanity({
    query: seoRoutesQuery,
    params: { ...seoRoutesParams(seoRoutes), locale },
    tags: seoRouteTags(seoRoutes),
    ...published,
  });
  return stegaClean(data);
}

async function readServices(locale: "ar" | "en") {
  const services = await fetchSanity({
    query: llmsServicesQuery,
    params: { locale },
    tags: ["service"],
    ...published,
  });
  return stegaClean(services);
}

export async function GET(): Promise<Response> {
  const [arFacts, enFacts, arData, enData, arServices, enServices] =
    await Promise.all([
      readFacts("ar"),
      readFacts("en"),
      readRoutes("ar"),
      readRoutes("en"),
      readServices("ar"),
      readServices("en"),
    ]);
  const text = buildLlmsTxt({
    origin: getSiteUrl().origin,
    routes: seoRoutes,
    facts: { ar: arFacts, en: enFacts },
    data: { ar: arData, en: enData },
    services: { ar: arServices, en: enServices },
    dictionaries: { ar: dictionaryFor("ar"), en: dictionaryFor("en") },
  });
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
