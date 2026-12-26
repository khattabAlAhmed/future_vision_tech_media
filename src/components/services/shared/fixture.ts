import type { WorldServicePage } from "@/components/worlds/service-parts";

import type { ServicePageProps } from "../types";
import type { AnswersWords } from "./words";

// For the tests of every main page: a service that fills every part of the page, and one
// that has nothing but its title and summary.

const step = (name: string) => ({
  key: name,
  title: `${name} title`,
  text: `${name} text`,
});
const line = (text: string) => ({ key: text, text });
const answer = (text: string) => [
  {
    _type: "block",
    _key: text,
    children: [{ _type: "span", _key: "a", text }],
  },
];
const other = (slug: string, layer: string | null, glyph: string | null) => ({
  slug,
  title: `The ${slug} service`,
  summary: null,
  layer,
  glyph,
  coverImage: null,
});

export const bareService: WorldServicePage = {
  slug: "web-development",
  side: "built",
  page: "web-development",
  markets: ["ye", "sa"],
  updatedAt: "2026-12-25T00:00:00Z",
  seo: { title: "Web development", description: "Sites." },
  title: "Web development",
  summary: "We build sites.",
  bothLanguages: {
    title: { ar: "تطوير المواقع", en: "Web development" },
    summary: { ar: "نبني المواقع.", en: "We build sites." },
  },
  body: null,
  coverImage: null,
  layer: "interfaces",
  glyph: "web",
  specs: [],
  deliverables: [],
  stills: [],
  reel: null,
  doorServices: [],
  process: [],
  costFactors: [],
  needs: [],
  comparison: null,
  kinds: [],
  relatedWork: [],
  faq: [],
};

export const fullService: WorldServicePage = {
  ...bareService,
  deliverables: ["Site", "Dashboard"].map(step),
  process: ["Talk", "Scope", "Design", "Build", "Review", "Launch"].map(step),
  costFactors: ["Pages", "Languages"].map(line),
  needs: ["A logo", "One person who decides"].map(line),
  comparison: {
    intro: "A template is enough for some.",
    other: "Template",
    ours: "Custom",
    rows: ["Suits", "Design", "Arabic"].map((label) => ({
      key: label,
      label,
      other: `${label} of a template`,
      ours: `${label} of ours`,
    })),
  },
  kinds: (["company", "booking", "event"] as const).map((plan) => ({
    key: plan,
    plan,
    title: `A ${plan} site`,
    text: `What a ${plan} site does.`,
    parts: ["one", "two", "three", "four", "five"].map(
      (part) => `${plan} ${part}`,
    ) as [string, string, string, string, string],
  })),
  relatedWork: [
    {
      slug: "a-school",
      title: "A school",
      year: 2026,
      clientName: "The school",
      serviceTitles: ["Web development"],
      coverImage: null,
    },
  ],
  faq: ["How long", "Who owns it"].map((question) => ({
    id: question,
    question: `${question}?`,
    answer: answer(`The answer to ${question}.`),
  })),
  doorServices: [
    other("web-development", "interfaces", "web"),
    other("system", "logic", "system"),
    other("hosting", "ground", null),
    other("store", "interfaces", "store"),
  ],
};

export const pageProps = (
  props: Partial<ServicePageProps> = {},
): ServicePageProps => ({
  service: fullService,
  contact: { whatsapp: "+967 700000001", email: "test@example.com" },
  brandShort: "The brand",
  edition: "en",
  locale: "en",
  ...props,
});

const title = (name: string) => ({ title: `The ${name} heading` });
const note = (name: string) => ({ ...title(name), text: `About ${name}` });

export const answersWords: AnswersWords = {
  compare: title("comparison"),
  receive: title("receive"),
  cost: { cost: note("cost"), needs: note("needs") },
  steps: title("steps"),
  work: title("work"),
  faq: title("questions"),
  quote: { ...note("quote"), whatsapp: "WhatsApp", email: "Email" },
  others: title("others"),
};
