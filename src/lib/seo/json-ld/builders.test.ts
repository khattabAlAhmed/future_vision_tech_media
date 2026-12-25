import { describe, expect, it } from "vitest";

// Spec 0006, AC-9. urlFor() reads the Sanity env at import.
process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = "proj";
process.env.NEXT_PUBLIC_SANITY_DATASET = "development";
process.env.NEXT_PUBLIC_SANITY_API_VERSION = "2026-10-01";
process.env.NEXT_PUBLIC_SANITY_STUDIO_URL = "/studio";

const {
  breadcrumbNode,
  aboutPageNode,
  creativeWorkNode,
  faqPageNode,
  graph,
  itemListNode,
  organizationNode,
  personNode,
  serviceNode,
  servicePageNode,
  servicePageNodes,
  websiteNode,
} = await import(".");
const { ar } = await import("@/lib/i18n/dictionaries/ar");
const { en } = await import("@/lib/i18n/dictionaries/en");

const origin = "https://futurevision.example";
const company = { "@id": `${origin}/#organization` };

describe("breadcrumbNode", () => {
  // covers: AC-9
  it("starts at the edition home and keeps every URL in the same edition", () => {
    expect(
      breadcrumbNode(
        [
          { name: "الخدمات", path: "/services" },
          { name: "تطوير المواقع", path: "/services/web" },
        ],
        "sa",
        origin,
        ar,
      ),
    ).toEqual({
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "الرئيسية",
          item: `${origin}/sa`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "الخدمات",
          item: `${origin}/sa/services`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "تطوير المواقع",
          item: `${origin}/sa/services/web`,
        },
      ],
    });
  });
});

describe("serviceNode", () => {
  // covers: AC-9
  it("names the side and the markets in the page language and points to the company", () => {
    expect(
      serviceNode(
        {
          name: "Video production",
          description: "Films for companies.",
          path: "/services/video",
          side: "seen",
          markets: ["sa"],
        },
        "sa-en",
        origin,
        en,
      ),
    ).toEqual({
      "@type": "Service",
      "@id": `${origin}/sa-en/services/video#service`,
      name: "Video production",
      description: "Films for companies.",
      url: `${origin}/sa-en/services/video`,
      serviceType: "Media services",
      areaServed: [{ "@type": "Country", name: "Saudi Arabia" }],
      provider: company,
    });
  });
});

// Spec 0023, AC-5.
describe("servicePageNode", () => {
  it("states the language and the last change, and is about the service by @id", () => {
    expect(
      servicePageNode(
        {
          name: "تطوير المواقع",
          path: "/services/web",
          updatedAt: "2026-12-25T10:00:00Z",
        },
        "sa",
        origin,
      ),
    ).toEqual({
      "@type": "WebPage",
      "@id": `${origin}/sa/services/web#webpage`,
      name: "تطوير المواقع",
      url: `${origin}/sa/services/web`,
      inLanguage: "ar-SA",
      dateModified: "2026-12-25T10:00:00Z",
      about: { "@id": `${origin}/sa/services/web#service` },
    });
  });
});

describe("servicePageNodes", () => {
  const facts = {
    name: "Web development",
    description: "Sites.",
    path: "/services/web",
    side: "built" as const,
    markets: ["ye", "sa"] as const,
    updatedAt: "2026-12-25T10:00:00Z",
    faq: [{ question: "How long?", answer: "It depends." }],
  };
  const nodes = (change: Partial<typeof facts> = {}) =>
    servicePageNodes(
      { ...facts, ...change },
      "en",
      origin,
      en,
    ) as unknown as (Record<string, unknown> & { "@type": string })[];

  it("holds the service, the page, the path and the questions", () => {
    expect(nodes().map((node) => node["@type"])).toEqual([
      "Service",
      "WebPage",
      "BreadcrumbList",
      "FAQPage",
    ]);
  });

  it("leaves the questions out when the page shows none", () => {
    expect(nodes({ faq: [] }).map((node) => node["@type"])).toEqual([
      "Service",
      "WebPage",
      "BreadcrumbList",
    ]);
  });

  it("points the page at the service in the same graph", () => {
    const [service, page] = nodes();
    expect(page?.about).toEqual({ "@id": service?.["@id"] });
  });

  it("goes Home, side, service, naming the side as the site does", () => {
    const trail = (side: "built" | "seen") =>
      (
        servicePageNodes(
          { ...facts, side },
          "sa",
          origin,
          ar,
        )[2] as unknown as {
          itemListElement: { name: string; item: string }[];
        }
      ).itemListElement.map(({ name, item }) => [name, item]);
    expect(trail("built")).toEqual([
      ["الرئيسية", `${origin}/sa`],
      ["ما يُبنى", `${origin}/sa/built`],
      ["Web development", `${origin}/sa/services/web`],
    ]);
    expect(trail("seen")[1]).toEqual(["ما يُرى", `${origin}/sa/seen`]);
  });
});

describe("faqPageNode", () => {
  // covers: AC-9
  it("lists each question with a plain text answer", () => {
    expect(
      faqPageNode([
        { question: "Do you work in Saudi Arabia?", answer: "Yes, remotely." },
      ]),
    ).toEqual({
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Do you work in Saudi Arabia?",
          acceptedAnswer: { "@type": "Answer", text: "Yes, remotely." },
        },
      ],
    });
  });
});

// Honesty rule: no prices, offers, ratings or reviews, ever. Every builder
// (and every future one, such as creativeWorkNode and articleNode) joins this.
const forbiddenKeys = [
  "offers",
  "price",
  "priceRange",
  "priceSpecification",
  "aggregateRating",
  "review",
];

function keysIn(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(keysIn);
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) => [
    key,
    ...keysIn(child),
  ]);
}

describe("creativeWorkNode", () => {
  it("names the company as creator by @id and links the services", () => {
    const node = creativeWorkNode(
      {
        name: "Film",
        description: "A film.",
        path: "/work/film",
        year: 2024,
        services: [{ name: "Video", path: "/services/video" }],
      },
      "ar",
      origin,
    );
    expect(node).toEqual({
      "@type": "CreativeWork",
      name: "Film",
      description: "A film.",
      url: `${origin}/ar/work/film`,
      dateCreated: "2024",
      creator: { "@id": `${origin}/#organization` },
      about: [
        {
          "@type": "Service",
          name: "Video",
          url: `${origin}/ar/services/video`,
        },
      ],
    });
  });

  it("leaves out the image, year and services it does not have", () => {
    const node = creativeWorkNode(
      { name: "X", description: "", path: "/work/x", services: [] },
      "en",
      origin,
    );
    expect(Object.keys(node).sort()).toEqual(
      ["@type", "creator", "description", "name", "url"].sort(),
    );
  });
});

describe("aboutPageNode and personNode", () => {
  it("is about the company by @id, in the edition", () => {
    expect(
      aboutPageNode(
        { name: "About", description: "Who we are.", path: "/about" },
        "sa-en",
        origin,
      ),
    ).toEqual({
      "@type": "AboutPage",
      name: "About",
      description: "Who we are.",
      url: `${origin}/sa-en/about`,
      about: company,
    });
  });

  it("names a team member who works for the company", () => {
    expect(personNode({ name: "Sara", jobTitle: "Producer" }, origin)).toEqual({
      "@type": "Person",
      name: "Sara",
      jobTitle: "Producer",
      worksFor: company,
    });
  });
});

describe("itemListNode", () => {
  it("lists the entries in order, each with its full edition URL", () => {
    const node = itemListNode(
      "Seen",
      [
        { name: "Video", path: "/services/video" },
        { name: "Ads", path: "/services/ads" },
      ],
      "sa",
      origin,
    );
    expect(node).toMatchObject({
      "@type": "ItemList",
      name: "Seen",
      numberOfItems: 2,
      itemListElement: [
        {
          position: 1,
          name: "Video",
          url: `${origin}/sa/services/video`,
        },
        { position: 2, name: "Ads", url: `${origin}/sa/services/ads` },
      ],
    });
  });
});

describe("forbidden keys", () => {
  const facts = {
    brandShort: "Future Vision | Tech & Media",
    brandFull: "Future Vision for Tech & Media Services",
    foundedYear: 2021,
    logo: {
      asset: { _type: "reference" as const, _ref: "image-logo1-512x512-png" },
    },
    address: {
      streetAddress: "Street",
      locality: "Sanaa",
      region: "Region",
      postalCode: "0000",
    },
    email: "hello@futurevision.example",
    phone: "+967700000000",
    whatsapp: "+967700000001",
    saPhone: "+966500000000",
    saWhatsapp: "+966500000001",
    sameAs: ["https://www.instagram.com/example"],
    description: "Description.",
    stats: {
      projects: 12,
      yearsExperience: 5,
      clients: 9,
      markets: 2,
      teamSize: 6,
    },
  };
  const outputs = {
    organizationNode: organizationNode(facts, "ar", origin, ar),
    websiteNode: websiteNode(facts, "ar", origin),
    breadcrumbNode: breadcrumbNode(
      [{ name: "Services", path: "/services" }],
      "en",
      origin,
      en,
    ),
    serviceNode: serviceNode(
      {
        name: "Web",
        description: "Sites.",
        path: "/services/web",
        side: "built",
        markets: ["ye", "sa"],
      },
      "en",
      origin,
      en,
    ),
    servicePageNode: servicePageNode(
      {
        name: "Web",
        path: "/services/web",
        updatedAt: "2026-12-25T10:00:00Z",
      },
      "en",
      origin,
    ),
    faqPageNode: faqPageNode([{ question: "Q?", answer: "A." }]),
    creativeWorkNode: creativeWorkNode(
      {
        name: "Portal",
        description: "A portal.",
        path: "/work/portal",
        image: "https://example.com/cover.jpg",
        year: 2025,
        services: [{ name: "Web", path: "/services/web" }],
      },
      "en",
      origin,
    ),
    aboutPageNode: aboutPageNode(
      { name: "About", description: "Us.", path: "/about" },
      "en",
      origin,
    ),
    personNode: personNode(
      {
        name: "Sara",
        jobTitle: "Producer",
        image: "https://example.com/s.jpg",
      },
      origin,
    ),
    itemListNode: itemListNode(
      "Built: technology services",
      [{ name: "Web", path: "/services/web" }],
      "en",
      origin,
    ),
  };

  // covers: AC-9
  it.each(Object.entries(outputs))(
    "%s never states a price, offer, rating or review",
    (_, node) => {
      const found = keysIn(graph(node)).filter((key) =>
        forbiddenKeys.includes(key),
      );
      expect(found).toEqual([]);
    },
  );

  // covers: AC-9 (only the Organization carries the company's facts)
  it("refers to the company only by @id outside the Organization", () => {
    for (const node of [
      outputs.websiteNode,
      outputs.serviceNode,
      outputs.servicePageNode,
      outputs.creativeWorkNode,
    ]) {
      const refs = keysIn(node).filter(
        (key) => key === "legalName" || key === "address",
      );
      expect(refs).toEqual([]);
    }
  });
});
