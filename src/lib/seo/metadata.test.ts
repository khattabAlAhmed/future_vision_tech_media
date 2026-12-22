import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// Spec 0006, AC-1, AC-2, AC-4. The Sanity env is read at import by urlFor().
vi.mock("server-only", () => ({}));
const getEdition = vi.fn();
vi.mock("@/lib/i18n/current", () => ({ getEdition }));
const getSiteSettings = vi.fn();
vi.mock("@/sanity/lib/site-settings", () => ({ getSiteSettings }));

process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = "proj";
process.env.NEXT_PUBLIC_SANITY_DATASET = "development";
process.env.NEXT_PUBLIC_SANITY_API_VERSION = "2026-10-01";
process.env.NEXT_PUBLIC_SANITY_STUDIO_URL = "/studio";

const { buildPageMetadata, fullTitle, pageMetadata } =
  await import("./metadata");
const { SHARE_ART_VERSION } = await import("./share-art");
const { shareImageUrl } = await import("./share-image");
const { editions } = await import("@/lib/i18n/editions");

const shareRef = "image-abc123-1200x630-jpg";
const settings = {
  brandShort: "Future Vision | Tech & Media",
  defaultSeo: {
    description: "Default description.",
    image: { asset: { _ref: shareRef }, hotspot: null, crop: null },
  },
};
const origin = new URL("https://futurevision.example");
const seo = {
  title: "Built to work.",
  description: "Page description.",
  image: { asset: { _ref: "image-own999-1600x900-jpg" } },
};

function build(overrides: Partial<Parameters<typeof buildPageMetadata>[0]>) {
  return buildPageMetadata({
    edition: "en",
    settings,
    origin,
    indexable: true,
    path: "",
    seo,
    ...overrides,
  });
}

describe("fullTitle", () => {
  // covers: AC-1
  it("adds the brand suffix once", () => {
    expect(fullTitle("Web", "Future Vision | Tech & Media")).toBe(
      "Web | Future Vision | Tech & Media",
    );
  });

  // covers: AC-1
  it("never doubles a suffix the title already has", () => {
    const title = "Web | Future Vision | Tech & Media";
    expect(fullTitle(title, "Future Vision | Tech & Media")).toBe(title);
    expect(
      fullTitle("Future Vision | Tech & Media", "Future Vision | Tech & Media"),
    ).toBe("Future Vision | Tech & Media");
  });
});

describe("shareImageUrl", () => {
  // covers: AC-2
  it("builds a 1200×630 JPEG crop at quality 80 on the Sanity CDN", () => {
    const url = new URL(shareImageUrl({ asset: { _ref: shareRef } }) ?? "");
    expect(url.hostname).toBe("cdn.sanity.io");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      w: "1200",
      h: "630",
      fit: "crop",
      fm: "jpg",
      q: "80",
    });
  });

  // covers: AC-2
  it("passes the hotspot and crop through as the crop rectangle", () => {
    const url = new URL(
      shareImageUrl({
        asset: { _ref: shareRef },
        crop: {
          _type: "sanity.imageCrop",
          top: 0.1,
          bottom: 0.1,
          left: 0,
          right: 0,
        },
        hotspot: { x: 0.5, y: 0.5, width: 0.3, height: 0.3 },
      }) ?? "",
    );
    expect(url.searchParams.get("rect")).not.toBeNull();
  });

  it("returns null when there is no asset", () => {
    expect(shareImageUrl(null)).toBeNull();
    expect(shareImageUrl({ asset: null })).toBeNull();
  });
});

describe("buildPageMetadata", () => {
  // covers: AC-1
  it("sets the full title, description, canonical, hreflang and share card", () => {
    const metadata = build({});
    expect(metadata.title).toEqual({
      absolute: "Built to work. | Future Vision | Tech & Media",
    });
    expect(metadata.description).toBe("Page description.");
    expect(metadata.alternates?.canonical).toBe("/en");
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      title: "Built to work. | Future Vision | Tech & Media",
      url: "https://futurevision.example/en",
      siteName: "Future Vision | Tech & Media",
      locale: "en",
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Built to work. | Future Vision | Tech & Media",
      description: "Page description.",
    });
    expect(metadata.robots).toBeUndefined();
  });

  // covers: AC-1, AC-2
  it("has exactly one absolute image with the page title as alt", () => {
    const images = (metadata: ReturnType<typeof build>) =>
      (
        metadata.openGraph as {
          images: { url: string; alt: string; width: number; height: number }[];
        }
      ).images;
    const [image, ...rest] = images(build({}));
    expect(rest).toEqual([]);
    expect(image).toMatchObject({
      width: 1200,
      height: 630,
      alt: "Built to work.",
    });
    expect(image?.url).toMatch(/^https:\/\/cdn\.sanity\.io\/.*own999/);
  });

  // covers: AC-1
  it("lists the other editions' OG locales, never its own", () => {
    const metadata = build({ edition: "sa" });
    expect(metadata.openGraph).toMatchObject({
      locale: "ar_SA",
      alternateLocale: ["ar", "en", "en_SA"],
    });
    const saOnly = build({ edition: "sa", markets: ["sa"] });
    expect(saOnly.openGraph).toMatchObject({ alternateLocale: ["en_SA"] });
  });

  // covers: AC-1
  it("falls back to the site defaults so no tag is empty", () => {
    const metadata = build({
      seo: { title: null, description: " ", image: null },
    });
    expect(metadata.title).toEqual({
      absolute: "Future Vision | Tech & Media",
    });
    expect(metadata.description).toBe("Default description.");
    const [image] = (metadata.openGraph as { images: { url: string }[] })
      .images;
    expect(image?.url).toContain("abc123");
  });

  // covers: AC-Y7 (spec 0020.4): page image, then site default, then the art
  it("shares the art only when the CMS has no image at all", () => {
    const imageOf = (overrides: Parameters<typeof build>[0]) => {
      const metadata = build(overrides);
      const { images } = metadata.openGraph as {
        images: { url: string; width: number; height: number; alt: string }[];
      };
      expect(images).toHaveLength(1);
      expect(metadata.twitter).toMatchObject({ images });
      return images[0];
    };
    const noDefault = {
      ...settings,
      defaultSeo: { ...settings.defaultSeo, image: null },
    };
    const noImage = { ...seo, image: null };
    const base = "https://futurevision.example/api/share";

    expect(imageOf({ shareKind: "built" })?.url).toContain("own999");
    expect(imageOf({ shareKind: "built", seo: noImage })?.url).toContain(
      "abc123",
    );
    expect(imageOf({ seo: noImage, settings: noDefault })).toEqual({
      url: `${base}/default?l=en&v=${SHARE_ART_VERSION}`,
      width: 1200,
      height: 630,
      alt: "Built to work.",
    });
    // The Saudi edition shares its language's art; the door picks the kind.
    expect(
      imageOf({
        edition: "sa",
        shareKind: "seen",
        seo: { ...seo, image: { asset: null } },
        settings: { ...settings, defaultSeo: null },
      })?.url,
    ).toBe(`${base}/seen?l=ar&v=${SHARE_ART_VERSION}`);
  });

  // covers: AC-1
  it("marks an article with its dates", () => {
    const metadata = build({
      type: "article",
      publishedTime: "2026-01-01T00:00:00Z",
      modifiedTime: "2026-02-01T00:00:00Z",
    });
    expect(metadata.openGraph).toMatchObject({
      type: "article",
      publishedTime: "2026-01-01T00:00:00Z",
      modifiedTime: "2026-02-01T00:00:00Z",
    });
  });

  // covers: AC-4
  it("adds noindex, nofollow when not indexable", () => {
    expect(build({ indexable: false }).robots).toEqual({
      index: false,
      follow: false,
    });
  });
});

describe("pageMetadata", () => {
  beforeAll(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://futurevision.example");
  });
  afterEach(() => {
    getSiteSettings.mockReset();
    vi.unstubAllEnvs();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://futurevision.example");
  });

  // covers: AC-1 (the Saudi edition reads its own settings, with its override)
  it("reads published settings for the page's edition", async () => {
    getEdition.mockResolvedValue({ edition: "sa", ...editions.sa });
    getSiteSettings.mockResolvedValue(settings);
    vi.stubEnv("VERCEL_ENV", "production");
    const metadata = await pageMetadata({ path: "", seo });
    expect(getSiteSettings).toHaveBeenCalledWith("ar", "sa");
    expect(metadata.alternates?.canonical).toBe("/sa");
    expect(metadata.robots).toBeUndefined();
  });

  // covers: AC-4
  it("is noindex outside Production", async () => {
    getEdition.mockResolvedValue({ edition: "en", ...editions.en });
    getSiteSettings.mockResolvedValue(settings);
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await pageMetadata({ path: "", seo })).robots).toEqual({
      index: false,
      follow: false,
    });
  });

  // covers: AC-1
  it("throws when site settings cannot be read, so the build fails", async () => {
    getEdition.mockResolvedValue({ edition: "ar", ...editions.ar });
    getSiteSettings.mockResolvedValue(null);
    await expect(pageMetadata({ path: "", seo })).rejects.toThrow(
      /Site settings could not be read/,
    );
  });
});
