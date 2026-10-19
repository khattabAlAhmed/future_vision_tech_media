import { describe, expect, it } from "vitest";

import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";

import { buildLlmsTxt, type LlmsInput } from "./llms";
import { seoRoutes, type SeoRoute } from "./routes";
import type { SeoRoutesData } from "./sitemap";

// Spec 0006, AC-11.

const origin = "https://futurevision.example";
const stats = {
  projects: 12,
  yearsExperience: 5,
  clients: 9,
  markets: 2,
  teamSize: 6,
};
const shared = {
  foundedYear: 2021,
  logo: null,
  email: "hello@futurevision.example",
  phone: "+967700000000",
  whatsapp: "+967700000001",
  saPhone: "+966500000000",
  saWhatsapp: "+966500000002",
  sameAs: [],
  stats,
};
const facts: LlmsInput["facts"] = {
  ar: {
    ...shared,
    brandShort: "فيوتشر فيجن | تقنية وإعلام",
    brandFull: "فيوتشر فيجن للخدمات التقنية والإعلامية",
    address: {
      streetAddress: null,
      locality: "صنعاء",
      region: null,
      postalCode: null,
    },
    description: "وصف عربي.",
  },
  en: {
    ...shared,
    brandShort: "Future Vision | Tech & Media",
    brandFull: "Future Vision for Tech & Media Services",
    address: {
      streetAddress: null,
      locality: "Sanaa",
      region: null,
      postalCode: null,
    },
    description: "English description.",
  },
};

const services: SeoRoute = {
  kind: "content",
  page: "services/[slug]/page.tsx",
  type: "service",
  titleField: "title",
  summaryField: "summary",
  path: (slug) => `/services/${slug}`,
  llmsSection: "services",
};
const work: SeoRoute = {
  kind: "content",
  page: "work/[slug]/page.tsx",
  type: "work",
  titleField: "title",
  summaryField: "summary",
  path: (slug) => `/work/${slug}`,
  llmsSection: "work",
};

function routesData(locale: "ar" | "en"): SeoRoutesData {
  const t = (arText: string, enText: string) =>
    locale === "ar" ? arText : enText;
  return {
    fixed: [],
    listings: null,
    items: {
      service: [
        {
          slug: "web",
          market: "all",
          _updatedAt: "",
          title: t("تطوير المواقع", "Web development"),
          summary: t("مواقع سريعة.", "Fast sites."),
        },
        {
          slug: "app",
          market: "ye",
          _updatedAt: "",
          title: t("تطبيقات", "Apps"),
          summary: null,
        },
        {
          slug: "video",
          market: "sa",
          _updatedAt: "",
          title: t("إنتاج الفيديو", "Video production"),
          summary: t("أفلام.", "Films."),
        },
      ],
      work: [
        {
          slug: "portal",
          market: "sa",
          _updatedAt: "",
          title: t("بوابة", "Portal"),
          summary: t("بوابة سريعة.", "A fast portal."),
        },
      ],
    },
  };
}

const input: LlmsInput = {
  origin,
  routes: [...seoRoutes, services, work],
  facts,
  data: { ar: routesData("ar"), en: routesData("en") },
  dictionaries: { ar, en },
};

describe("buildLlmsTxt", () => {
  const text = buildLlmsTxt(input);

  // covers: AC-11
  it("opens with both short names and both descriptions", () => {
    expect(
      text.startsWith(
        "# فيوتشر فيجن | تقنية وإعلام / Future Vision | Tech & Media\n\n> وصف عربي.\n>\n> English description.\n",
      ),
    ).toBe(true);
  });

  // covers: AC-11
  it("orders the sections: Arabic, English, Saudi Arabia, Contact, Optional", () => {
    const headings = text.split("\n").filter((line) => line.startsWith("## "));
    expect(headings).toEqual([
      "## العربية",
      "## English",
      "## Saudi Arabia",
      "## Contact",
      "## Optional",
    ]);
  });

  // covers: AC-11 (registry order, then items in query order)
  it("lists the Yemen market items under each language, Saudi only items under Saudi Arabia", () => {
    const english = text.slice(
      text.indexOf("## English"),
      text.indexOf("## Saudi Arabia"),
    );
    expect(english).toBe(
      [
        "## English",
        "",
        `- [Home](${origin}/en)`,
        "",
        "### Services",
        "",
        `- [Web development](${origin}/en/services/web): Fast sites.`,
        `- [Apps](${origin}/en/services/app)`,
        "",
        "### Work",
        "",
        `- [Portal](${origin}/en/work/portal): A fast portal.`,
        "",
        "",
      ].join("\n"),
    );
    const saudi = text.slice(
      text.indexOf("## Saudi Arabia"),
      text.indexOf("## Contact"),
    );
    expect(saudi).toContain(`- [الرئيسية · النسخة السعودية](${origin}/sa)`);
    expect(saudi).toContain(`- [Home · Saudi Arabia version](${origin}/sa-en)`);
    expect(saudi).toContain(
      `- [إنتاج الفيديو](${origin}/sa/services/video): أفلام.`,
    );
    expect(saudi).toContain(
      `- [Video production](${origin}/sa-en/services/video): Films.`,
    );
    expect(saudi).not.toContain("portal");
    expect(text.slice(0, text.indexOf("## Saudi Arabia"))).not.toContain(
      "video",
    );
  });

  // covers: AC-11 (every number equals stats)
  it("states the facts with the shared numbers in both languages", () => {
    expect(text).toContain(
      "Future Vision | Tech & Media was founded in 2021 in Sanaa, Yemen. It serves Yemen and Saudi Arabia. 12+ projects delivered, 5 years of experience, 9 clients.",
    );
    expect(text).toContain(
      "تأسست فيوتشر فيجن | تقنية وإعلام عام 2021 في صنعاء، اليمن.",
    );
    expect(text).toContain("سنوات الخبرة: 5 · العملاء: 9");
  });

  // covers: AC-11
  it("links contact as mailto, wa.me digits and tel, with the Saudi lines when filled", () => {
    const contact = text.slice(
      text.indexOf("## Contact"),
      text.indexOf("## Optional"),
    );
    expect(contact).toContain("(mailto:hello@futurevision.example)");
    expect(contact).toContain("(https://wa.me/967700000001)");
    expect(contact).toContain("(tel:+967700000000)");
    expect(contact).toContain("(https://wa.me/966500000002)");
    expect(contact).toContain("(tel:+966500000000)");
    const without = buildLlmsTxt({
      ...input,
      facts: {
        ar: { ...facts.ar, saPhone: null, saWhatsapp: null },
        en: { ...facts.en, saPhone: null, saWhatsapp: null },
      },
    });
    expect(without).not.toContain("966");
  });

  // covers: AC-11
  it("ends with the sitemap and uses only absolute or contact links, none empty", () => {
    expect(
      text
        .trimEnd()
        .endsWith(`- [خريطة الموقع / Sitemap](${origin}/sitemap.xml)`),
    ).toBe(true);
    const targets = [...text.matchAll(/\]\(([^)]*)\)/g)].map(
      (match) => match[1] ?? "",
    );
    expect(targets.length).toBeGreaterThan(10);
    for (const target of targets) {
      expect(target).toMatch(/^(https:\/\/|mailto:|tel:\+)\S+$/);
    }
  });

  // covers: AC-11 (honesty: no price wording)
  it("never mentions a price", () => {
    expect(text).not.toMatch(/price|\$|سعر|ريال/i);
  });

  it("leaves out the founding sentence when the year or city is missing", () => {
    const partial = buildLlmsTxt({
      ...input,
      facts: {
        ar: { ...facts.ar, foundedYear: null },
        en: { ...facts.en, address: null },
      },
    });
    expect(partial).not.toContain("founded");
    expect(partial).not.toContain("تأسست");
    expect(partial).toContain("It serves Yemen and Saudi Arabia.");
  });
});
