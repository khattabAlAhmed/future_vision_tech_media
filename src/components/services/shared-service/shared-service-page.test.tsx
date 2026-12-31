import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { UiProvider } from "@/components/ui/ui-provider";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionKeys, editions } from "@/lib/i18n/editions";

import { bareService, fullService, pageProps } from "../shared/fixture";
import { idsIn, outlineFaults } from "../shared/outline";
import type { ServicePageProps } from "../types";
import { wordsFor } from "./words";

// The whole page as the server sends it (spec 0023.9).

process.env.NEXT_PUBLIC_SITE_URL = "https://site.test";
vi.mock("@/sanity/env", () => ({
  projectId: "proj",
  dataset: "test",
  offlineApiHost: undefined,
}));
// The App Router's version of this module is only there in a Next.js build.
vi.mock("next/dynamic", async () => {
  const { lazy } = await import("react");
  type Loaded = ComponentType<Record<string, unknown>>;
  return {
    default: (load: () => Promise<Loaded>) =>
      lazy(async () => ({ default: await load() })),
  };
});
// The buttons read the edition from the route, which only a page has.
vi.mock("next/root-params", () => ({ edition: async () => "en" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

const { SharedServicePage } = await import("./shared-service-page");

type Service = ServicePageProps["service"];

const own = { page: null, glyph: "design", kinds: [] };
const full: Service = { ...fullService, ...own };
const seen: Service = { ...full, side: "seen", glyph: "motion" };
const [step] = fullService.process;
const steps = (count: number): Service["process"] =>
  Array.from({ length: count }, (_, i) => ({
    ...step!,
    key: `step-${i}`,
    title: `Stage number ${i + 1}`,
  }));
/** Only what the dashboard asks for, and the side's own steps. */
const bare: Service = {
  ...bareService,
  page: null,
  glyph: null,
  process: steps(3),
};
const rich: Service = {
  ...full,
  body: full.faq[0]!.answer,
  specs: [{ key: "s", label: "Format", value: "Figma" }],
  reel: {
    url: "https://www.youtube.com/watch?v=aaaaaaaaaaa",
    title: "The reel",
  } as Service["reel"],
};

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const page = pageProps({ service: full, ...props });
  const { prelude } = await prerender(
    <UiProvider locale="en" text={dictionaryFor(page.locale).ui}>
      <SharedServicePage {...page} />
    </UiProvider>,
  );
  return new Response(prelude).text();
}

const pages: [string, Partial<ServicePageProps>][] = [
  ...editionKeys.map((edition): [string, Partial<ServicePageProps>] => [
    `the full page on ${edition}`,
    { edition, locale: editions[edition].locale },
  ]),
  ["a Seen page", { service: seen }],
  ["a page with details and a video", { service: rich }],
  ["a page with only a title, a summary and steps", { service: bare }],
  ["a page with no way to ask for a quote", { contact: {} }],
];

describe.each(pages)("%s", (_, props) => {
  // covers: AC-I1, AC-I13 (spec 0023.9)
  it("has a sound outline and nothing empty or unfilled", async () => {
    const html = await render(props);
    expect(outlineFaults(html)).toEqual([]);
    // The line a screen reader hears is empty until a stage is chosen.
    const said = html.replace('<p role="status" class="sr-only"></p>', "");
    expect(said).not.toMatch(/<(ul|ol|dl|p|h2|h3)[^>]*><\/\1>/);
    expect(html).not.toMatch(/undefined|NaN|\[object|\{\w+\}/);
  });
});

describe("the sections", () => {
  const order = [
    "service-title",
    "web-steps",
    "web-receive",
    "web-compare",
    "sv-overview",
    "sv-specs",
    "sv-reel",
    "sv-stills",
    "web-work",
    "web-faq",
    "web-quote",
    "web-cost",
    "web-others",
  ];
  const sectionsOf = async (props: Partial<ServicePageProps>) =>
    idsIn(await render(props)).filter((id) => order.includes(id));

  // covers: AC-I1, AC-I10
  it("stand in the order of the spec", async () => {
    const without = ["sv-stills", "web-cost"];
    expect(await sectionsOf({ service: rich })).toEqual(
      order.filter((id) => !without.includes(id)),
    );
  });

  // covers: AC-I13
  it("are left out when the dashboard has nothing for them", async () => {
    expect(await sectionsOf({ service: bare })).toEqual([
      "service-title",
      "web-steps",
      "web-quote",
    ]);
  });

  // covers: AC-I13
  it("list the points instead when nobody can be asked", async () => {
    const ids = await sectionsOf({ contact: {} });
    expect(ids).toContain("web-cost");
    expect(ids).not.toContain("web-quote");
  });

  // covers: AC-I10
  it("name both choices over the comparison", async () => {
    expect(await render()).toMatch(/Template or Custom<\/h2>/);
  });
});

describe("the first screen", () => {
  const listOf = (html: string) =>
    /<ol[^>]*class="sv-list"[\s\S]*?<\/ol>/.exec(html)?.[0] ?? "";

  // covers: AC-I4, AC-I6
  it("holds every stage as text, from three to eight", async () => {
    for (const count of [3, 6, 8]) {
      const process = steps(count);
      const list = listOf(await render({ service: { ...full, process } }));
      expect(list.match(/<li/g)).toHaveLength(count);
      for (const { title } of process) expect(list).toContain(title);
    }
  });

  // covers: AC-I5, AC-I9
  it("has a track and buttons only for a piece with a film", async () => {
    const filmed = await render();
    expect(filmed).toContain('type="range"');
    expect(listOf(filmed).match(/<button/g)).toHaveLength(6);
    for (const glyph of ["integrations", null]) {
      const still = await render({ service: { ...full, glyph } });
      expect(still).not.toContain('type="range"');
      expect(listOf(still)).not.toContain("<button");
      expect(still).toMatch(/<img[^>]*src="\/art\//);
    }
  });

  // covers: AC-I14
  it("links the home page and the page of its side, in the edition", async () => {
    const html = await render({ service: seen, edition: "sa", locale: "ar" });
    expect(html).toMatch(/href="\/sa"/);
    expect(html).toMatch(/href="\/sa\/seen"/);
  });
});

describe("the request", () => {
  const { paper } = wordsFor("en").request;

  // covers: AC-I12
  it("has a field for each point and a box for each need", async () => {
    const html = await render();
    expect(html.match(/<input[^>]*type="text"/g)).toHaveLength(2);
    expect(html.match(/<input[^>]*type="checkbox"/g)).toHaveLength(2);
    // Without code the same points stand as a list.
    for (const text of ["Pages", "Languages", "A logo"])
      expect(html).toMatch(new RegExp(`<li>${text}</li>`));
  });

  // covers: AC-I12
  it("sends the service's name before any answer", async () => {
    const hrefs = [...(await render()).matchAll(/href="([^"]+)"/g)].map(
      ([, href]) => (href ?? "").replaceAll("&amp;", "&"),
    );
    const message = `${paper.title}\n${paper.service}: ${full.title}`;
    const whatsapp = hrefs.find((href) => href.startsWith("https://wa.me/"));
    expect(new URL(whatsapp ?? "").searchParams.get("text")).toBe(message);
    const email = hrefs.find((href) => href.startsWith("mailto:"));
    expect(new URL(email ?? "").searchParams.get("subject")).toBe(
      `${paper.title}: ${full.title}`,
    );
  });
});
