import { evaluate, parse } from "groq-js";
import { describe, expect, it } from "vitest";

import { editionKeys } from "@/lib/i18n/editions";
import { buildAlternates } from "@/lib/i18n/paths";
import { seoRoutesQuery } from "@/sanity/lib/queries";

import { loadSeed } from "../../../seed/load-seed";
import {
  seoRouteTags,
  seoRoutes,
  seoRoutesParams,
  type SeoRoute,
} from "./routes";
import { buildSitemap, type SeoRoutesData } from "./sitemap";

// Spec 0006, AC-6, AC-7.

const origin = "https://futurevision.example";
const home = seoRoutes[0]!;
const services: SeoRoute = {
  kind: "content",
  page: "services/[slug]/page.tsx",
  type: "service",
  titleField: "title",
  summaryField: "summary",
  path: (slug) => `/services/${slug}`,
  llmsSection: "services",
};
const empty: SeoRoutesData = { fixed: [], listings: null };

describe("buildSitemap", () => {
  // covers: AC-6
  it("lists every fixed page once per edition, in registry order", () => {
    const urls = buildSitemap(seoRoutes, empty, origin).map(
      (entry) => entry.url,
    );
    expect(urls).toEqual(
      ["", "/built", "/seen", "/contact"].flatMap((path) =>
        ["ar", "en", "sa", "sa-en"].map(
          (edition) => `${origin}/${edition}${path}`,
        ),
      ),
    );
  });

  // covers: AC-6 (the same buildAlternates output the page uses, made absolute)
  it("gives each URL its own hreflang set, x-default included", () => {
    const entries = buildSitemap(seoRoutes, empty, origin);
    for (const [index, edition] of editionKeys.entries()) {
      const { languages } = buildAlternates(edition, "");
      const expected = Object.fromEntries(
        Object.entries(languages ?? {}).map(([lang, href]) => [
          lang,
          `${origin}${String(href)}`,
        ]),
      );
      expect(entries[index]?.alternates?.languages).toEqual(expected);
    }
    expect(entries[0]?.alternates?.languages).toMatchObject({
      "x-default": `${origin}/`,
      "ar-SA": `${origin}/sa`,
    });
  });

  // covers: AC-6
  it("uses the newest named document for lastmod, and leaves it out when none exists", () => {
    const listing: SeoRoute = {
      kind: "fixed",
      page: "services/page.tsx",
      path: "/services",
      lastModifiedIds: ["siteSettings"],
      lastModifiedTypes: ["service"],
      llmsLabel: "home",
    };
    const data: SeoRoutesData = {
      fixed: [
        { _id: "siteSettings", _updatedAt: "2026-03-01T00:00:00Z" },
        { _id: "other", _updatedAt: "2026-09-01T00:00:00Z" },
      ],
      listings: "2026-05-01T00:00:00Z",
    };
    expect(buildSitemap([home], data, origin)[0]?.lastModified).toBe(
      "2026-03-01T00:00:00Z",
    );
    expect(buildSitemap([listing], data, origin)[0]?.lastModified).toBe(
      "2026-05-01T00:00:00Z",
    );
    expect(buildSitemap([home], empty, origin)[0]).not.toHaveProperty(
      "lastModified",
    );
  });

  // covers: AC-6
  it("lists content items on the editions of their market, with no changefreq or priority", () => {
    const data: SeoRoutesData = {
      ...empty,
      items: {
        service: [
          { slug: "web", market: "all", _updatedAt: "2026-04-01T00:00:00Z" },
          { slug: "video", market: "sa", _updatedAt: "2026-04-02T00:00:00Z" },
          { slug: null, market: "all", _updatedAt: "2026-04-03T00:00:00Z" },
        ],
      },
    };
    const entries = buildSitemap([services], data, origin);
    expect(entries.map((entry) => entry.url)).toEqual([
      `${origin}/ar/services/web`,
      `${origin}/en/services/web`,
      `${origin}/sa/services/web`,
      `${origin}/sa-en/services/web`,
      `${origin}/sa/services/video`,
      `${origin}/sa-en/services/video`,
    ]);
    expect(entries.at(-1)?.alternates?.languages).toEqual({
      "ar-SA": `${origin}/sa/services/video`,
      "en-SA": `${origin}/sa-en/services/video`,
      "x-default": `${origin}/sa/services/video`,
    });
    for (const entry of entries) {
      expect(entry).not.toHaveProperty("changeFrequency");
      expect(entry).not.toHaveProperty("priority");
    }
  });
});

describe("seoRoutesQuery", () => {
  async function run(dataset = loadSeed(), types: string[] = []) {
    const params = { ...seoRoutesParams(seoRoutes), types, locale: "en" };
    const tree = parse(seoRoutesQuery, { params });
    return (await (
      await evaluate(tree, { dataset, params })
    ).get()) as SeoRoutesData;
  }

  // covers: AC-6
  it("reads the singletons the registry names", async () => {
    const dataset = loadSeed().map((doc) =>
      doc._id === "siteSettings"
        ? { ...doc, _updatedAt: "2026-03-01T00:00:00Z" }
        : doc,
    );
    const data = await run(dataset);
    expect(data.fixed).toEqual([
      { _id: "siteSettings", _updatedAt: "2026-03-01T00:00:00Z" },
    ]);
  });

  // covers: AC-6 (a hidden item never feeds lastmod)
  it("takes the newest visible item of a listing type, never a hidden one", async () => {
    const dataset = loadSeed().map((doc) => {
      if (doc._id === "seed-service-web")
        return { ...doc, _updatedAt: "2026-04-01T00:00:00Z" };
      if (doc._id === "seed-service-video")
        return { ...doc, visible: false, _updatedAt: "2026-09-01T00:00:00Z" };
      if (doc._id === "seed-service-ksa")
        return { ...doc, _updatedAt: "2026-01-01T00:00:00Z" };
      return doc;
    });
    expect((await run(dataset, ["service"])).listings).toBe(
      "2026-04-01T00:00:00Z",
    );
  });
});

// Spec 0008, AC-15: the registry's service entry over the real query.
describe("service pages in the sitemap", () => {
  async function seedData(dataset = loadSeed()) {
    const params = { ...seoRoutesParams(seoRoutes), types: [], locale: "en" };
    const tree = parse(seoRoutesQuery, { params });
    return (await (
      await evaluate(tree, { dataset, params })
    ).get()) as SeoRoutesData;
  }
  const urls = (data: SeoRoutesData) =>
    buildSitemap(seoRoutes, data, origin)
      .map((entry) => entry.url)
      .filter((url) => url.includes("/services/"));

  // covers: AC-15 (spec 0008)
  it("lists each visible service once per edition where its market fits", async () => {
    expect(urls(await seedData())).toEqual([
      `${origin}/ar/services/test-web-development`,
      `${origin}/en/services/test-web-development`,
      `${origin}/sa/services/test-web-development`,
      `${origin}/sa-en/services/test-web-development`,
      `${origin}/ar/services/test-video-production`,
      `${origin}/en/services/test-video-production`,
      `${origin}/sa/services/test-video-production`,
      `${origin}/sa-en/services/test-video-production`,
      `${origin}/sa/services/test-cloud-hosting`,
      `${origin}/sa-en/services/test-cloud-hosting`,
    ]);
  });

  // covers: AC-4, AC-15 (spec 0008)
  it("drops a hidden service, and takes lastmod from _updatedAt", async () => {
    const dataset = loadSeed().map((doc) => {
      if (doc._id === "seed-service-video") return { ...doc, visible: false };
      if (doc._id === "seed-service-web")
        return { ...doc, _updatedAt: "2026-10-01T00:00:00Z" };
      return doc;
    });
    const data = await seedData(dataset);
    expect(urls(data).some((url) => url.includes("video"))).toBe(false);
    const web = buildSitemap(seoRoutes, data, origin).find((entry) =>
      entry.url.endsWith("/en/services/test-web-development"),
    );
    expect(web?.lastModified).toBe("2026-10-01T00:00:00Z");
  });
});

describe("seoRouteTags", () => {
  // covers: AC-7
  it("tags site settings plus every registered and listing type", () => {
    expect(seoRouteTags(seoRoutes)).toEqual([
      "siteSettings",
      "service",
      "work",
      "teamMember",
    ]);
    // A type named twice is tagged once.
    expect(seoRouteTags([...seoRoutes, services])).toEqual([
      "siteSettings",
      "service",
      "work",
      "teamMember",
    ]);
  });
});
