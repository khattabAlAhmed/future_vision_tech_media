import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { editionKeys, editions } from "@/lib/i18n/editions";

import type { ServicePageProps } from "../types";
import { bareService, fullService, pageProps } from "./fixture";

// The whole page as the server sends it (spec 0023.1, AC-W15).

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

const { WebDevelopmentPage } = await import("./web-development-page");

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const { prelude } = await prerender(
    <WebDevelopmentPage {...pageProps(props)} />,
  );
  return new Response(prelude).text();
}

const all = (html: string, pattern: RegExp) =>
  [...html.matchAll(pattern)].map((match) => match[1] ?? "");

/** Every id the page has, and every id one part names in another. */
const idsIn = (html: string) => all(html, /\sid="([^"]+)"/g);
const namedIn = (html: string) =>
  all(
    html,
    /\s(?:aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g,
  )
    .flatMap((ids) => ids.split(" "))
    .concat(all(html, /href="#([^"]+)"/g));

const pages: [string, Partial<ServicePageProps>][] = [
  ...editionKeys.map((edition): [string, Partial<ServicePageProps>] => [
    `the full page on ${edition}`,
    { edition, locale: editions[edition].locale },
  ]),
  ["a page with only a title and a summary", { service: bareService }],
  ["a page with no way to ask for a quote", { contact: {} }],
];

describe.each(pages)("%s", (_, props) => {
  // covers: AC-4, AC-W15 (spec 0023.1)
  it("has one h1 and headings that skip no level", async () => {
    const levels = all(await render(props), /<h([1-6])[\s>]/g).map(Number);
    expect(levels[0]).toBe(1);
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    const jumps = levels.filter((level, i) => level > (levels[i - 1] ?? 0) + 1);
    expect(jumps).toEqual([]);
  });

  // covers: AC-W13, AC-W15
  it("has every id once, and names or links to none that is missing", async () => {
    const html = await render(props);
    const ids = idsIn(html);
    expect(ids).toEqual([...new Set(ids)]);
    expect(namedIn(html).filter((id) => !ids.includes(id))).toEqual([]);
  });

  // covers: AC-W15
  it("names every section, and leaves the main landmark to the route", async () => {
    const html = await render(props);
    const sections = all(html, /<section([^>]*)>/g);
    expect(sections.length).toBeGreaterThan(3);
    for (const attributes of sections)
      expect(attributes).toMatch(/aria-label(ledby)?="[^"]+"/);
    expect(html).not.toMatch(/<main[\s>]/);
  });
});

describe("the page", () => {
  // covers: AC-W13
  it("keeps the order of the spec", async () => {
    const order = [
      "web-kinds",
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
    expect(ids.indexOf("web-why")).toBeLessThan(ids.indexOf("web-kinds"));
  });

  // covers: AC-W13
  it("shows no list of kinds that has fewer than two", async () => {
    const service = { ...fullService, kinds: fullService.kinds.slice(0, 1) };
    expect(await render({ service })).not.toContain("web-kinds");
  });
});
