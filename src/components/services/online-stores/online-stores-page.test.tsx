import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { editionKeys, editions } from "@/lib/i18n/editions";

import { bareService, fullService, pageProps } from "../shared/fixture";
import { idsIn, outlineFaults } from "../shared/outline";
import type { ServicePageProps } from "../types";
import { goods } from "./goods";
import { goodNames } from "./pictures";
import { storeWords } from "./words";

// The whole page as the server sends it (spec 0023.2).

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

const { OnlineStoresPage } = await import("./online-stores-page");

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const { prelude } = await prerender(
    <OnlineStoresPage {...pageProps(props)} />,
  );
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
    .replace(/<!--.*?-->/g, "")
    .replace(/<[^>]+>/g, "\n")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");

const pages: [string, Partial<ServicePageProps>][] = [
  ...editionKeys.map((edition): [string, Partial<ServicePageProps>] => [
    `the full page on ${edition}`,
    onEdition(edition),
  ]),
  ["a page with only a title and a summary", { service: bareService }],
  ["a page with no way to ask for a quote", { contact: {} }],
];

describe.each(pages)("%s", (_, props) => {
  // covers: AC-4, AC-S9 (spec 0023.2)
  it("has a sound outline, every id once and every section named", async () => {
    expect(outlineFaults(await render(props))).toEqual([]);
  });
});

describe.each(editionKeys)("the server's page on %s", (edition) => {
  const { locale, market } = editions[edition];
  const words = storeWords[locale];
  const { shop } = words.counter;

  // covers: AC-4, AC-S1, AC-S7, AC-S8
  it("holds every product, method, country and reason", async () => {
    const text = textOf(await render(onEdition(edition)));
    const { pays, ships, items } = shop;
    const expected = [
      words.counter.invite,
      words.counter.note,
      shop.empty,
      shop.noOrders,
      ...goodNames.flatMap((name) => [items[name].name, items[name].size]),
      ...[pays, ships].flatMap(({ ye, sa }) => [...ye, ...sa]),
      ...words.how,
      ...words.lands.rows,
      ...Object.values(words.lands.lands).flatMap(({ name, cells }) => [
        name,
        ...cells.flat(),
      ]),
      ...Object.values(words.scale.sides),
      ...Object.values(words.scale.reasons).flat(),
    ];
    expect(expected.filter((part) => !text.includes(part))).toEqual([]);
    for (const name of goodNames)
      expect(text).toContain(goods[name].price[market].toLocaleString("en-US"));
  });

  // covers: AC-S5, AC-S7
  it("starts with its own country", async () => {
    const html = await render(onEdition(edition));
    const chosen = [...html.matchAll(/<input[^>]*>/g)]
      .map(([input]) => input)
      .filter((input) => /value="(ye|sa)"/.test(input))
      .filter((input) => input.includes("checked"));
    expect(chosen).toHaveLength(1);
    expect(chosen[0]).toContain(`value="${market}"`);
    const { lands } = words.lands;
    const table = html.slice(html.indexOf('id="os-lands"'));
    const heads = [...table.matchAll(/<th[^>]*scope="col"[^>]*>([^<]*)</g)];
    expect(heads.slice(0, 2).map((head) => head[1])).toEqual([
      lands[market].name,
      lands[market === "ye" ? "sa" : "ye"].name,
    ]);
  });
});

describe("the page", () => {
  // covers: AC-S1
  it("loads only the first screen's pictures at once", async () => {
    const html = await render();
    const images = [...html.matchAll(/<img[^>]*>/g)].map(([image]) => image);
    const now = images.filter((image) => !image.includes('loading="lazy"'));
    expect(now.length).toBeGreaterThan(0);
    for (const image of now) expect(image).not.toMatch(/scale-|weight-/);
  });

  // covers: AC-S8, AC-S9
  it("keeps the order of the spec, and compares once", async () => {
    const order = [
      "service-title",
      "os-lands",
      "os-scale",
      "web-receive",
      "web-cost",
      "web-steps",
      "web-work",
      "web-faq",
      "web-quote",
      "web-others",
    ];
    const html = await render();
    expect(idsIn(html).filter((id) => order.includes(id))).toEqual(order);
    expect(idsIn(html)).not.toContain("web-compare");
    expect(html.match(/<table/g)).toHaveLength(2);
  });

  // covers: AC-S8, AC-S9
  it("leaves nothing empty for a service that has only a title", async () => {
    const html = await render({ service: bareService });
    const ids = idsIn(html);
    for (const id of ["web-receive", "web-cost", "web-steps", "web-faq"])
      expect(ids).not.toContain(id);
    // The balance needs nothing from the dashboard; the table does.
    expect(ids).toContain("os-scale");
    expect(html.match(/<table/g)).toHaveLength(1);
  });

  // covers: AC-S9
  it("takes from one step to eight", async () => {
    const [first] = fullService.process;
    for (const count of [1, 2, 7, 8]) {
      const process = Array.from({ length: count }, (_, i) => ({
        ...first,
        key: `step-${i}`,
        title: `Step number ${i}`,
      })) as typeof fullService.process;
      const html = await render({ service: { ...fullService, process } });
      expect(html.match(/Step number/g)).toHaveLength(count);
      expect(html.includes("data-down")).toBe(count > 6);
    }
  });
});
