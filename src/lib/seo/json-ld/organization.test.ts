import { describe, expect, it } from "vitest";

// Spec 0006, AC-8. urlFor() reads the Sanity env at import.
process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = "proj";
process.env.NEXT_PUBLIC_SANITY_DATASET = "development";
process.env.NEXT_PUBLIC_SANITY_API_VERSION = "2026-10-01";
process.env.NEXT_PUBLIC_SANITY_STUDIO_URL = "/studio";

const { organizationNode, websiteNode, graph, orgId } = await import(".");
const { ar } = await import("@/lib/i18n/dictionaries/ar");
const { en } = await import("@/lib/i18n/dictionaries/en");

const origin = "https://futurevision.example";

/** schema-dts nodes are wide unions; tests read them as plain objects. */
function plain(node: unknown): Record<string, unknown> {
  return node as Record<string, unknown>;
}
const facts = {
  brandShort: "Future Vision | Tech & Media",
  brandFull: "Future Vision for Tech & Media Services",
  foundedYear: 2021,
  logo: {
    asset: { _type: "reference" as const, _ref: "image-logo1-512x512-png" },
  },
  address: {
    streetAddress: "Al Zubairi Street",
    locality: "Sanaa",
    region: null,
    postalCode: null,
  },
  email: "hello@futurevision.example",
  phone: "+967700000000",
  whatsapp: "+967700000001",
  saPhone: "+966500000000",
  saWhatsapp: null,
  sameAs: ["https://www.instagram.com/example", null],
  description: "Default description.",
  stats: {
    projects: 12,
    yearsExperience: 5,
    clients: 9,
    markets: 2,
    teamSize: 6,
  },
};

describe("organizationNode", () => {
  // covers: AC-8
  it("builds the company from site settings", () => {
    const node = plain(organizationNode(facts, "en", origin, en));
    expect(node).toMatchObject({
      "@type": "Organization",
      "@id": `${origin}/#organization`,
      name: "Future Vision | Tech & Media",
      legalName: "Future Vision for Tech & Media Services",
      url: `${origin}/en`,
      foundingDate: "2021",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Al Zubairi Street",
        addressLocality: "Sanaa",
        addressCountry: "YE",
      },
      areaServed: [
        { "@type": "Country", name: "Yemen" },
        { "@type": "Country", name: "Saudi Arabia" },
      ],
      email: "hello@futurevision.example",
      sameAs: ["https://www.instagram.com/example"],
      description: "Default description.",
    });
    expect(node.address).not.toHaveProperty("addressRegion");
    expect(node.address).not.toHaveProperty("postalCode");
    const logo = node.logo as { "@type": string; url: string };
    expect(logo["@type"]).toBe("ImageObject");
    expect(Object.fromEntries(new URL(logo.url).searchParams)).toMatchObject({
      w: "512",
      h: "512",
      fit: "max",
      fm: "png",
    });
  });

  // covers: AC-8
  it("lists the Saudi phone as a second contact line only when it is filled", () => {
    const both = plain(organizationNode(facts, "sa", origin, ar)) as {
      contactPoint: unknown[];
    };
    expect(both.contactPoint).toEqual([
      {
        "@type": "ContactPoint",
        telephone: "+967700000000",
        areaServed: { "@type": "Country", name: "اليمن" },
        contactType: "customer service",
        availableLanguage: ["ar", "en"],
      },
      expect.objectContaining({
        telephone: "+966500000000",
        areaServed: { "@type": "Country", name: "السعودية" },
      }),
    ]);
    const one = plain(
      organizationNode({ ...facts, saPhone: null }, "ar", origin, ar),
    ) as { contactPoint: unknown[] };
    expect(one.contactPoint).toHaveLength(1);
  });

  // covers: AC-8 (the four editions differ only in language)
  it("states the same facts on every edition", () => {
    const pick = (node: unknown) => {
      const { foundingDate, contactPoint, email, sameAs } = node as Record<
        string,
        unknown
      >;
      return {
        foundingDate,
        phones: (contactPoint as { telephone: string }[]).map(
          (p) => p.telephone,
        ),
        email,
        sameAs,
      };
    };
    const enNode = organizationNode(facts, "en", origin, en);
    for (const edition of ["ar", "sa", "sa-en"] as const) {
      const dictionary = edition === "sa-en" ? en : ar;
      const node = organizationNode(facts, edition, origin, dictionary);
      expect(pick(node)).toEqual(pick(enNode));
      expect((node as { "@id": string })["@id"]).toBe(orgId(origin));
    }
  });

  // covers: AC-8
  it("leaves out a missing logo, address or founding year without throwing", () => {
    const node = organizationNode(
      { ...facts, logo: null, address: null, foundedYear: null },
      "en",
      origin,
      en,
    );
    expect(node).not.toHaveProperty("logo");
    expect(node).not.toHaveProperty("address");
    expect(node).not.toHaveProperty("foundingDate");
    expect(
      organizationNode(
        { ...facts, address: { ...facts.address, locality: null } },
        "en",
        origin,
        en,
      ),
    ).not.toHaveProperty("address");
  });
});

describe("websiteNode", () => {
  // covers: AC-8
  it("names the edition's site and points to the company", () => {
    expect(websiteNode(facts, "sa-en", origin)).toEqual({
      "@type": "WebSite",
      "@id": `${origin}/sa-en#website`,
      url: `${origin}/sa-en`,
      name: "Future Vision | Tech & Media",
      inLanguage: "en-SA",
      publisher: { "@id": `${origin}/#organization` },
    });
  });
});

describe("graph", () => {
  it("wraps nodes in one schema.org graph", () => {
    expect(graph(websiteNode(facts, "ar", origin))).toMatchObject({
      "@context": "https://schema.org",
      "@graph": [{ "@type": "WebSite" }],
    });
  });
});
