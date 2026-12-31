import { evaluate, parse } from "groq-js";
import { describe, expect, it } from "vitest";

import {
  loadSeed,
  placeholderAssetRef,
  type SeedDocument,
} from "../../../seed/load-seed";
import type {
  LlmsServicesQueryResult,
  NavServicesQueryResult,
  OrganizationQueryResult,
  ServicePageQueryResult,
  ServiceSlugsQueryResult,
  ServicesListQueryResult,
  SiteSettingsQueryResult,
  TestimonialsListQueryResult,
  WorkListQueryResult,
} from "../types";
import { listParams } from "./params";
import {
  llmsServicesQuery,
  navServicesQuery,
  organizationQuery,
  servicePageQuery,
  serviceSlugsQuery,
  servicesListQuery,
  siteSettingsQuery,
  testimonialsListQuery,
  workListQuery,
} from "./queries";

// Spec 0002. Runs the real queries with groq-js against the seed documents
// (see the verify.md "Commands" steps), the same data `npm run seed` imports.

type Params = Record<string, unknown>;

async function run<T>(
  query: string,
  params: Params,
  dataset: SeedDocument[] = loadSeed(),
): Promise<T> {
  const tree = parse(query, { params });
  const result = await evaluate(tree, { dataset, params });
  return (await result.get()) as T;
}

const base = { locale: "en", market: "ye", includeHidden: false };
const services = { ...base, side: null };

function edit(
  id: string,
  change: Record<string, unknown>,
  dataset = loadSeed(),
): SeedDocument[] {
  return dataset.map((doc) => (doc._id === id ? { ...doc, ...change } : doc));
}

describe("servicesListQuery", () => {
  // covers: AC-4
  it("on ye returns only items for all or ye (the sa cloud service is left out)", async () => {
    const result = await run<ServicesListQueryResult>(
      servicesListQuery,
      services,
    );
    expect(result.map((service) => service.title)).toEqual([
      "[Test] Web development",
      "[Test] Video production",
    ]);
  });

  // covers: AC-4
  it("on sa puts Saudi items first, ahead of the drag order", async () => {
    const result = await run<ServicesListQueryResult>(servicesListQuery, {
      ...services,
      locale: "ar",
      market: "sa",
    });
    expect(result.map((service) => service.slug)).toEqual([
      "test-cloud-hosting",
      "test-web-development",
      "test-video-production",
    ]);
  });

  it("follows the drag order within the same market group", async () => {
    const result = await run<ServicesListQueryResult>(
      servicesListQuery,
      services,
      edit("seed-service-web", { orderRank: "0|300000:" }),
    );
    expect(result.map((service) => service.slug)).toEqual([
      "test-video-production",
      "test-web-development",
    ]);
  });

  // covers: AC-4
  it("filters by side, and a null side returns both", async () => {
    const built = await run<ServicesListQueryResult>(servicesListQuery, {
      ...services,
      market: "sa",
      side: "built",
    });
    expect(built.map((service) => service.slug)).toEqual([
      "test-cloud-hosting",
      "test-web-development",
    ]);

    const both = await run<ServicesListQueryResult>(servicesListQuery, {
      ...services,
      market: "sa",
    });
    expect(both.map((service) => service.side).sort()).toEqual([
      "built",
      "built",
      "seen",
    ]);
  });

  // covers: AC-5
  it("leaves out hidden items unless includeHidden is on", async () => {
    const dataset = edit(
      "seed-service-video",
      { visible: false },
      edit("seed-service-web", { visible: false }),
    );
    const hidden = await run<ServicesListQueryResult>(
      servicesListQuery,
      services,
      dataset,
    );
    expect(hidden).toEqual([]);

    const draft = await run<ServicesListQueryResult>(
      servicesListQuery,
      { ...services, includeHidden: true },
      dataset,
    );
    expect(draft).toHaveLength(2);
  });

  it("picks every text field in the page language", async () => {
    const [service] = await run<ServicesListQueryResult>(servicesListQuery, {
      ...services,
      locale: "ar",
    });
    expect(service?.title).toBe("[تجربة] تطوير المواقع");
    expect(service?.summary).toBe("[تجربة] مواقع سريعة ثنائية اللغة.");
    expect(service?.coverImage?.alt).toBe("[تجربة] صورة الغلاف");
  });

  // covers: AC-6
  it("falls back to the item title, summary and the site share image when it has no SEO or cover", async () => {
    const result = await run<ServicesListQueryResult>(servicesListQuery, {
      ...services,
      market: "sa",
    });
    const video = result.find((service) => service.side === "seen");
    expect(video?.seo).toEqual({
      title: "[Test] Video production",
      description: "[Test] Films for companies.",
      image: {
        asset: { _type: "reference", _ref: placeholderAssetRef },
        hotspot: null,
        crop: null,
      },
    });
  });

  // covers: AC-2 (spec 0006)
  it("keeps the share image hotspot and crop, and skips an emptied image field", async () => {
    const hotspot = { x: 0.3, y: 0.4, height: 0.5, width: 0.5 };
    const withHotspot = edit("seed-service-web", {
      seo: {
        shareImage: {
          asset: { _type: "reference", _ref: "image-share" },
          hotspot,
        },
      },
    });
    const [kept] = await run<ServicesListQueryResult>(
      servicesListQuery,
      services,
      withHotspot,
    );
    expect(kept?.seo.image).toEqual({
      asset: { _type: "reference", _ref: "image-share" },
      hotspot,
      crop: null,
    });

    const emptied = edit("seed-service-web", {
      seo: { shareImage: { _type: "image" } },
    });
    const [skipped] = await run<ServicesListQueryResult>(
      servicesListQuery,
      services,
      emptied,
    );
    expect(skipped?.seo.image?.asset?._ref).toBe(placeholderAssetRef);
  });

  // covers: AC-6
  it("prefers the item's own SEO when it is filled", async () => {
    const dataset = edit("seed-service-web", {
      seo: {
        title: { ar: "عنوان", en: "SEO title" },
        description: { ar: "وصف", en: "SEO description" },
        shareImage: { asset: { _type: "reference", _ref: "image-share" } },
      },
    });
    const [service] = await run<ServicesListQueryResult>(
      servicesListQuery,
      services,
      dataset,
    );
    expect(service?.seo).toEqual({
      title: "SEO title",
      description: "SEO description",
      image: {
        asset: { _type: "reference", _ref: "image-share" },
        hotspot: null,
        crop: null,
      },
    });
  });

  // covers: AC-6
  it("uses the site default description when the item has no summary", async () => {
    const dataset = edit("seed-service-web", { summary: undefined });
    const [service] = await run<ServicesListQueryResult>(
      servicesListQuery,
      services,
      dataset,
    );
    expect(service?.seo.description).toBe(
      "[Test] Default description for testing.",
    );
  });
});

describe("workListQuery", () => {
  // covers: AC-4
  it("shows Saudi work on ye too (work has no market filter)", async () => {
    const result = await run<WorkListQueryResult>(workListQuery, base);
    expect(result.map((item) => item.slug)).toEqual([
      "test-portal-and-launch-film",
      "test-charity-campaign-film",
    ]);
  });

  // covers: AC-12
  it("derives tech and media from its visible linked services", async () => {
    const [item] = await run<WorkListQueryResult>(workListQuery, base);
    expect(item?.sides).toEqual(["built", "seen"]);
  });

  // covers: AC-12
  it("drops a side when its only service is hidden", async () => {
    const dataset = edit("seed-service-video", { visible: false });
    const [item] = await run<WorkListQueryResult>(workListQuery, base, dataset);
    expect(item?.sides).toEqual(["built"]);
  });

  // covers: AC-4, AC-5
  it("drops hidden sectors, and shows them with includeHidden", async () => {
    const [publicItem] = await run<WorkListQueryResult>(workListQuery, base);
    expect(publicItem?.sectors).toEqual([]);

    const [draftItem] = await run<WorkListQueryResult>(workListQuery, {
      ...base,
      includeHidden: true,
    });
    expect(draftItem?.sectors).toEqual([
      { slug: "test-health", title: "[Test] Health" },
    ]);
  });

  // covers: AC-15, AC-16
  it("shows the client name but no logo until the logo is approved", async () => {
    const [item] = await run<WorkListQueryResult>(workListQuery, base);
    expect(item?.client).toEqual({
      name: "[Test] Sample Company",
      country: "SA",
      logo: null,
      logoAlt: "[Test] Sample Company",
    });
  });

  // covers: AC-15, AC-16
  it("returns the logo once approved, with the client name as alt in the page language", async () => {
    const dataset = edit("seed-client-acme", { logoApproved: true });
    const [item] = await run<WorkListQueryResult>(
      workListQuery,
      { ...base, locale: "ar" },
      dataset,
    );
    expect(item?.client?.logo).toEqual({
      _type: "reference",
      _ref: placeholderAssetRef,
    });
    expect(item?.client?.logoAlt).toBe("[تجربة] شركة النموذج");
  });

  // covers: AC-20
  it("returns plain strings for text fields, never language pairs", async () => {
    const [item] = await run<WorkListQueryResult>(workListQuery, base);
    expect(typeof item?.title).toBe("string");
    expect(typeof item?.summary).toBe("string");
    expect(typeof item?.coverImage?.alt).toBe("string");
  });
});

describe("testimonialsListQuery", () => {
  // covers: AC-4
  it("on ye leaves out the Saudi testimonial", async () => {
    expect(await run(testimonialsListQuery, base)).toEqual([]);
  });

  // covers: AC-14
  it("marks the quote as translated only when the page language differs", async () => {
    const [english] = await run<TestimonialsListQueryResult>(
      testimonialsListQuery,
      { ...base, market: "sa" },
    );
    expect(english?.quote).toBe("[Test] Great and fast work.");
    expect(english?.isTranslated).toBe(true);

    const [arabic] = await run<TestimonialsListQueryResult>(
      testimonialsListQuery,
      { ...base, market: "sa", locale: "ar" },
    );
    expect(arabic?.quote).toBe("[تجربة] عمل رائع وسريع.");
    expect(arabic?.isTranslated).toBe(false);
  });

  // covers: AC-15
  it("never returns an unapproved client logo", async () => {
    const [item] = await run<TestimonialsListQueryResult>(
      testimonialsListQuery,
      { ...base, market: "sa" },
    );
    expect(item?.client?.logo).toBeNull();
  });
});

describe("siteSettingsQuery", () => {
  // covers: AC-9
  it("on sa uses the filled Saudi overrides and falls back for empty ones", async () => {
    const result = await run<SiteSettingsQueryResult>(siteSettingsQuery, {
      locale: "en",
      market: "sa",
    });
    expect(result?.headline).toBe("[Test] Saudi version headline");
    expect(result?.phone).toBe("+966500000000");
    expect(result?.whatsapp).toBe("+966500000001");
    expect(result?.supportingLine).toBe(
      "[Test] Supporting line for testing only.",
    );
  });

  // covers: AC-9
  it("on ye ignores the Saudi overrides", async () => {
    const result = await run<SiteSettingsQueryResult>(siteSettingsQuery, {
      locale: "ar",
      market: "ye",
    });
    expect(result?.headline).toBe("نصنع ما يُبنى… وما يُرى");
    expect(result?.phone).toBe("+967700000000");
  });

  // covers: AC-9
  it("on sa shows the default headline when the Saudi headline is empty", async () => {
    const [settings, ...rest] = loadSeed();
    const dataset = [{ ...settings!, sa: { phone: "+966500000000" } }, ...rest];
    const result = await run<SiteSettingsQueryResult>(
      siteSettingsQuery,
      { locale: "en", market: "sa" },
      dataset,
    );
    expect(result?.headline).toBe("Built to work. Made to be seen.");
  });

  // covers: AC-M6 (spec 0020.3)
  it("gives the map's words per market, and shows it unless switched off", async () => {
    const read = (market: string, dataset?: SeedDocument[]) =>
      run<SiteSettingsQueryResult>(
        siteSettingsQuery,
        { locale: "en", market },
        dataset,
      );
    const ye = await read("ye");
    const saudi = await read("sa");
    expect(ye?.countryMap.show).toBe(true);
    expect(ye?.countryMap.heading).toBe("[Test] We work on your city's time");
    expect(saudi?.countryMap.heading).toContain("Saudi Arabia");
    expect(saudi?.countryMap.intro).not.toBe(ye?.countryMap.intro);

    const [settings, ...rest] = loadSeed();
    const bare = [
      { ...settings!, countryMap: undefined, sa: undefined },
      ...rest,
    ];
    expect((await read("sa", bare))?.countryMap).toEqual({
      show: true,
      heading: null,
      intro: null,
    });
    const off = [{ ...settings!, countryMap: { show: false } }, ...rest];
    expect((await read("ye", off))?.countryMap.show).toBe(false);
  });

  // covers: AC-7, AC-8
  it("returns the shared numbers, the same in both languages", async () => {
    const ar = await run<SiteSettingsQueryResult>(siteSettingsQuery, {
      locale: "ar",
      market: "ye",
    });
    const en = await run<SiteSettingsQueryResult>(siteSettingsQuery, {
      locale: "en",
      market: "ye",
    });
    expect(en?.stats).toEqual({
      projects: 12,
      yearsExperience: 5,
      clients: 9,
      markets: 2,
      teamSize: 6,
    });
    expect(ar?.stats).toEqual(en?.stats);
  });

  it("returns the short brand name in the page language", async () => {
    const result = await run<SiteSettingsQueryResult>(siteSettingsQuery, {
      locale: "en",
      market: "ye",
    });
    expect(result?.brandShort).toBe("Future Vision | Tech & Media");
  });

  // covers: AC-16 (spec 0009)
  it("returns the door intros, the logo and the city in the page language", async () => {
    const ar = await run<SiteSettingsQueryResult>(siteSettingsQuery, {
      locale: "ar",
      market: "sa",
    });
    expect(ar?.doors).toEqual({
      built: "[تجربة] مواقع وتطبيقات وأنظمة تُبنى لتعمل.",
      seen: "[تجربة] أفلام وهوية ومحتوى صُنع ليُرى.",
    });
    expect(ar?.city).toBe("صنعاء");
    expect(ar?.logo?.asset?._ref).toBe(placeholderAssetRef);

    const en = await run<SiteSettingsQueryResult>(siteSettingsQuery, {
      locale: "en",
      market: "ye",
    });
    expect(en?.doors.built).toBe(
      "[Test] Sites, apps and systems built to work.",
    );
    expect(en?.city).toBe("Sanaa");
  });

  // covers: AC-16 (spec 0009)
  it("gives a null door intro on an older document without doors", async () => {
    const [settings, ...rest] = loadSeed();
    const older: SeedDocument = { ...settings! };
    delete older.doors;
    const result = await run<SiteSettingsQueryResult>(
      siteSettingsQuery,
      { locale: "en", market: "ye" },
      [older, ...rest],
    );
    expect(result?.doors).toEqual({ built: null, seen: null });
  });

  it("reads only the document with the fixed siteSettings id", async () => {
    const [settings, ...rest] = loadSeed();
    const dataset = [{ ...settings!, _id: "drafts.other" }, ...rest];
    const result = await run(
      siteSettingsQuery,
      { locale: "en", market: "ye" },
      dataset,
    );
    expect(result).toBeNull();
  });
});

describe("navServicesQuery", () => {
  const nav = { locale: "en", market: "ye" };

  // covers: AC-16 (spec 0009)
  it("projects only what the shell needs", async () => {
    const [first] = await run<NavServicesQueryResult>(navServicesQuery, nav);
    expect(Object.keys(first ?? {}).sort()).toEqual([
      "coverImage",
      "side",
      "slug",
      "summary",
      "title",
    ]);
    expect(first?.title).toBe("[Test] Web development");
  });

  // covers: AC-16 (spec 0009)
  it("filters by market and puts Saudi items first on sa", async () => {
    const ye = await run<NavServicesQueryResult>(navServicesQuery, nav);
    expect(ye.map((service) => service.slug)).toEqual([
      "test-web-development",
      "test-video-production",
    ]);
    const sa = await run<NavServicesQueryResult>(navServicesQuery, {
      ...nav,
      market: "sa",
    });
    expect(sa.map((service) => service.slug)).toEqual([
      "test-cloud-hosting",
      "test-web-development",
      "test-video-production",
    ]);
  });

  // covers: AC-6, AC-16 (spec 0009)
  it("leaves out hidden services and services with no side", async () => {
    const dataset = edit(
      "seed-service-video",
      { visible: false },
      edit("seed-service-web", { side: null }),
    );
    const result = await run<NavServicesQueryResult>(
      navServicesQuery,
      nav,
      dataset,
    );
    expect(result).toEqual([]);
  });

  // covers: AC-16 (spec 0009)
  it("follows the drag order", async () => {
    const result = await run<NavServicesQueryResult>(
      navServicesQuery,
      nav,
      edit("seed-service-web", { orderRank: "0|300000:" }),
    );
    expect(result.map((service) => service.slug)).toEqual([
      "test-video-production",
      "test-web-development",
    ]);
  });
});

describe("organizationQuery", () => {
  // covers: AC-8 (spec 0006)
  it("reads both phone numbers and the same facts in either language", async () => {
    const ar = await run<OrganizationQueryResult>(organizationQuery, {
      locale: "ar",
    });
    const en = await run<OrganizationQueryResult>(organizationQuery, {
      locale: "en",
    });
    expect(en).toMatchObject({
      brandShort: "Future Vision | Tech & Media",
      brandFull: "Future Vision for Tech & Media Services",
      foundedYear: 2021,
      phone: "+967700000000",
      saPhone: "+966500000000",
      saWhatsapp: "+966500000001",
      sameAs: ["https://www.instagram.com/example"],
      address: { locality: "Sanaa", postalCode: null },
    });
    expect(ar?.address?.locality).toBe("صنعاء");
    for (const key of [
      "foundedYear",
      "phone",
      "saPhone",
      "email",
      "stats",
    ] as const) {
      expect(ar?.[key]).toEqual(en?.[key]);
    }
  });
});

describe("listParams", () => {
  it("hides hidden items on the published site", () => {
    expect(listParams("ar", "ye", "published")).toEqual({
      locale: "ar",
      market: "ye",
      includeHidden: false,
    });
  });

  it("shows hidden items in draft mode", () => {
    expect(listParams("en", "sa", "drafts").includeHidden).toBe(true);
    expect(listParams("en", "sa", ["drafts"]).includeHidden).toBe(true);
  });
});

// Spec 0008: the service page gate and its static params.
describe("serviceSlugsQuery", () => {
  // covers: AC-3 (spec 0008)
  it("lists the visible services whose market fits, Saudi first on sa", async () => {
    expect(
      await run<ServiceSlugsQueryResult>(serviceSlugsQuery, { market: "ye" }),
    ).toEqual(["test-web-development", "test-video-production"]);
    expect(
      await run<ServiceSlugsQueryResult>(serviceSlugsQuery, { market: "sa" }),
    ).toEqual([
      "test-cloud-hosting",
      "test-web-development",
      "test-video-production",
    ]);
  });

  // covers: AC-3, AC-4 (spec 0008)
  it("leaves out a hidden service, and is empty when none is left", async () => {
    const dataset = edit("seed-service-web", { visible: false });
    expect(
      await run<ServiceSlugsQueryResult>(
        serviceSlugsQuery,
        { market: "ye" },
        dataset,
      ),
    ).toEqual(["test-video-production"]);
    const none = edit("seed-service-video", { visible: false }, dataset);
    expect(
      await run<ServiceSlugsQueryResult>(
        serviceSlugsQuery,
        { market: "ye" },
        none,
      ),
    ).toEqual([]);
  });
});

describe("servicePageQuery", () => {
  const page = (params: Params, dataset?: SeedDocument[]) =>
    run<ServicePageQueryResult>(
      servicePageQuery,
      { ...base, ...params },
      dataset,
    );

  // covers: AC-1 (spec 0008)
  it("returns the service in the page language", async () => {
    const service = await page({ locale: "ar", slug: "test-web-development" });
    expect(service?.title).toBe("[تجربة] تطوير المواقع");
    expect(service?.summary).toBe("[تجربة] مواقع سريعة ثنائية اللغة.");
    expect(service?.side).toBe("built");
    expect(service?.body?.[0]?._type).toBe("block");
    expect(service?.coverImage?.image?.asset?._ref).toBe(placeholderAssetRef);
  });

  // covers: AC-2 (spec 0008)
  it("is null for an unknown slug, a hidden service, or one out of market", async () => {
    expect(await page({ slug: "test-old-web" })).toBeNull();
    expect(
      await page(
        { slug: "test-web-development" },
        edit("seed-service-web", { visible: false }),
      ),
    ).toBeNull();
    expect(await page({ slug: "test-cloud-hosting" })).toBeNull();
    expect(
      (await page({ market: "sa", slug: "test-cloud-hosting" }))?.title,
    ).toBe("[Test] Cloud hosting");
  });

  // covers: AC-16 (spec 0008)
  it("returns a hidden service only with includeHidden (draft mode)", async () => {
    const service = await page(
      { slug: "test-web-development", includeHidden: true },
      edit("seed-service-web", { visible: false }),
    );
    expect(service?.slug).toBe("test-web-development");
  });

  // covers: AC-13 (spec 0008)
  it("falls back to the title, summary and cover for SEO", async () => {
    const service = await page({ slug: "test-web-development" });
    expect(service?.seo.title).toBe("[Test] Web development");
    expect(service?.seo.description).toBe("[Test] Fast bilingual websites.");
    expect(service?.seo.image?.asset?._ref).toBe(placeholderAssetRef);
  });
});

// Spec 0023: the fields of a service with a main page.
const text = (ar: string, en: string) => ({ ar, en });
const mainPageFields = {
  page: "web-development",
  deliverables: [
    { _key: "d1", title: text("لوحة", "Dashboard"), text: text("نص", "Text") },
  ],
  steps: [{ _key: "s1", title: text("تصميم", "Design"), text: text("أ", "A") }],
  costFactors: [{ _key: "c1", ...text("عدد الصفحات", "Number of pages") }],
  needs: [{ _key: "n1", ...text("الشعار", "Your logo") }],
  comparison: {
    intro: text("مقدمة", "Intro"),
    other: text("قالب", "Template"),
    ours: text("مخصص", "Custom"),
    rows: [
      {
        _key: "r1",
        label: text("الشكل", "Look"),
        other: text("مشترك", "Shared"),
        ours: text("خاص", "Yours"),
      },
    ],
  },
  kinds: [
    {
      _key: "k1",
      plan: "company",
      title: text("شركة", "Company"),
      text: text("نص", "Text"),
      parts: [{ _key: "p1", ...text("الفريق", "Team") }],
    },
  ],
};

describe("servicePageQuery, main page fields", () => {
  const read = async (locale: string, dataset?: SeedDocument[]) =>
    run<ServicePageQueryResult>(
      servicePageQuery,
      { ...base, locale, slug: "test-web-development" },
      dataset,
    );

  it("reads every new field in the page language", async () => {
    const service = await read("ar", edit("seed-service-web", mainPageFields));
    expect(service).toMatchObject({
      page: "web-development",
      bothLanguages: {
        title: {
          ar: "[تجربة] تطوير المواقع",
          en: "[Test] Web development",
        },
        summary: {
          ar: "[تجربة] مواقع سريعة ثنائية اللغة.",
          en: "[Test] Fast bilingual websites.",
        },
      },
      steps: [{ _key: "s1", title: "تصميم", text: "أ" }],
      costFactors: [{ _key: "c1", text: "عدد الصفحات" }],
      needs: [{ _key: "n1", text: "الشعار" }],
      comparison: {
        intro: "مقدمة",
        other: "قالب",
        ours: "مخصص",
        rows: [{ _key: "r1", label: "الشكل", other: "مشترك", ours: "خاص" }],
      },
      kinds: [
        {
          _key: "k1",
          plan: "company",
          title: "شركة",
          text: "نص",
          parts: [{ _key: "p1", text: "الفريق" }],
        },
      ],
    });
  });

  it("is null for each one an older document does not have", async () => {
    expect(await read("en")).toMatchObject({
      page: null,
      bothLanguages: null,
      steps: null,
      costFactors: null,
      needs: null,
      comparison: null,
      kinds: null,
    });
  });
});

describe("llmsServicesQuery", () => {
  const read = (dataset?: SeedDocument[]) =>
    run<LlmsServicesQueryResult>(llmsServicesQuery, { locale: "en" }, dataset);

  // covers: AC-6 (spec 0023)
  it("lists every visible service, with a page of its own or not, with titles alone", async () => {
    const web = async (fields: Record<string, unknown>) =>
      (await read(edit("seed-service-web", fields))).find(
        ({ slug }) => slug === "test-web-development",
      );
    const facts = {
      slug: "test-web-development",
      receives: ["Dashboard"],
      costFactors: ["Number of pages"],
    };
    expect(await web(mainPageFields)).toEqual(facts);
    expect(await web({ ...mainPageFields, page: null })).toEqual(facts);
    expect(await web({ ...mainPageFields, visible: false })).toBeUndefined();
  });
});
