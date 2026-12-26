import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { editionKeys, editions } from "@/lib/i18n/editions";

import { bareService, fullService, pageProps } from "../shared/fixture";
import { idsIn, outlineFaults } from "../shared/outline";
import type { ServicePageProps } from "../types";
import { channelNames, systemNames } from "./board-names";
import {
  askNames,
  asksFor,
  fixedPaper,
  livePaper,
  paperNames,
} from "./showroom";
import { agentWords } from "./words";

// The whole page as the server sends it (spec 0023.4).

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

const { AiAgentsPage } = await import("./ai-agents-page");

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const { prelude } = await prerender(<AiAgentsPage {...pageProps(props)} />);
  return new Response(prelude).text();
}

const onEdition = (
  edition: (typeof editionKeys)[number],
): Partial<ServicePageProps> => ({
  edition,
  locale: editions[edition].locale,
});

/** What a reader gets: no tags, and no marks between two texts. */
const textOf = (html: string) =>
  html
    .replace(/<!--.*?-->|<\/?bdi[^>]*>/g, "")
    .replace(/<[^>]+>/g, "\n")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");

/** The part of the page from one mark to the next. */
const cut = (html: string, from: string, to: string) => {
  const rest = html.slice(html.indexOf(from));
  return rest.slice(0, rest.indexOf(to));
};

const pages: [string, Partial<ServicePageProps>][] = [
  ...editionKeys.map((edition): [string, Partial<ServicePageProps>] => [
    `the full page on ${edition}`,
    onEdition(edition),
  ]),
  ["a page with only a title and a summary", { service: bareService }],
  ["a page with no way to ask for a quote", { contact: {} }],
];

describe.each(pages)("%s", (_, props) => {
  // covers: AC-4, AC-A12 (spec 0023.4)
  it("has a sound outline, every id once and every section named", async () => {
    expect(outlineFaults(await render(props))).toEqual([]);
  });
});

describe.each(editionKeys)("the server's page on %s", (edition) => {
  const { locale, market } = editions[edition];
  const { desk, how, board, limits, conversations } = agentWords[locale];
  const { example } = desk;
  const [first] = asksFor(market);

  // covers: AC-4, AC-A1, AC-A6, AC-A8, AC-A9, AC-A10
  it("holds every message, reply, paper, channel and system", async () => {
    const text = textOf(await render(onEdition(edition)));
    const expected = [
      example.note,
      ...askNames.flatMap((name) => {
        const { text: message, original, tongue, reply } = example.asks[name];
        return [message, original ?? message, tongue, reply];
      }),
      ...paperNames.flatMap((name) => [
        example.sheets[name].name,
        ...example.sheets[name].lines,
      ]),
      ...how,
      ...Object.values(board.sides),
      ...channelNames.flatMap((name) => {
        const { name: channel, when, note } = board.channels[name];
        // Alone, the first half of a sentence ends open.
        return [channel, when.replace(/[,،]$/, "…"), note];
      }),
      ...systemNames.flatMap((name) => Object.values(board.systems[name])),
      ...limits.lists.flatMap(({ title, items }) => [title, ...items]),
      limits.mistakes,
      ...conversations.points.flatMap((point) => [point.title, point.text]),
    ];
    expect(expected.filter((part) => !text.includes(part))).toEqual([]);
  });

  // covers: AC-A1, AC-A2, AC-A7
  it("shows its first message answered, with its source", async () => {
    const html = await render(onEdition(edition));
    const radios = [...html.matchAll(/<input[^>]*name="aa-ask"[^>]*>/g)]
      .map(([input]) => input)
      .map((input) => ({
        name: /value="([^"]+)"/.exec(input)?.[1],
        isChosen: input.includes("checked"),
      }));
    expect(radios.map(({ name }) => name)).toEqual([...asksFor(market)]);
    expect(radios.filter(({ isChosen }) => isChosen)).toEqual([
      { name: first, isChosen: true },
    ]);
    const slip = textOf(cut(html, 'class="aa-slip"', 'class="aa-status"'));
    expect(slip).toContain(example.asks[first].reply);
    expect(slip).toContain(example.source);
    expect(html.match(/data-marked/g)?.length).toBeGreaterThan(0);
    expect(textOf(cut(html, 'class="aa-tape"', "</ol>"))).toContain(
      example.asks[first].gist,
    );
  });
});

describe("the page", () => {
  // covers: AC-A3
  it("lets every paper be taken but the fixed instructions", async () => {
    const html = await render();
    expect(html.match(/class="aa-take"/g)).toHaveLength(paperNames.length - 1);
    const papers = html.slice(html.indexOf('class="aa-papers"'));
    const fixed = cut(papers, `"${fixedPaper}"`, `"${livePaper}"`);
    expect(fixed).not.toContain("aa-take");
    expect(textOf(fixed)).toContain(agentWords.en.desk.example.fixed);
  });

  // covers: AC-A6
  it("has nothing to type into and sends nothing", async () => {
    const html = await render();
    expect(html).not.toMatch(/<form|<textarea|type="text"/);
  });

  // covers: AC-A13
  it("loads only the first screen's pictures at once", async () => {
    const html = await render();
    const images = [...html.matchAll(/<img[^>]*>/g)].map(([image]) => image);
    const now = images.filter((image) => !image.includes('loading="lazy"'));
    expect(now.length).toBeGreaterThan(0);
    for (const image of now) expect(image).not.toMatch(/jack|plug|pendant/);
  });

  // covers: AC-A9, AC-A10, AC-A11
  it("keeps the order of the spec", async () => {
    const order = [
      "service-title",
      "aa-links",
      "aa-limits",
      "aa-data",
      "web-compare",
      "web-receive",
      "web-cost",
      "web-steps",
      "web-work",
      "web-faq",
      "web-quote",
      "web-others",
    ];
    const ids = idsIn(await render());
    expect(ids.filter((id) => order.includes(id))).toEqual(order);
  });

  // covers: AC-A11
  it("leaves nothing empty for a service that has only a title", async () => {
    const html = await render({ service: bareService });
    const ids = idsIn(html);
    for (const id of [
      "web-compare",
      "web-receive",
      "web-cost",
      "web-steps",
      "web-work",
      "web-faq",
      "web-others",
    ])
      expect(ids).not.toContain(id);
    expect(html).not.toMatch(/<(ul|ol|p|h2|h3)[^>]*><\/\1>/);
    // The example needs nothing from the dashboard.
    expect(ids).toContain("aa-links");
  });

  // covers: AC-A11
  it("takes from one stage to eight", async () => {
    const [step] = fullService.process;
    for (const count of [1, 2, 6, 7, 8]) {
      const process = Array.from({ length: count }, (_, i) => ({
        ...step,
        key: `step-${i}`,
        title: `Stage number ${i}`,
      })) as typeof fullService.process;
      const html = await render({ service: { ...fullService, process } });
      expect(html.match(/Stage number/g)).toHaveLength(count);
      expect(html.includes("data-down")).toBe(count > 6);
    }
  });
});
