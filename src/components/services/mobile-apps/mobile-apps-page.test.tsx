import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { editionKeys, editions, locales } from "@/lib/i18n/editions";

import { bareService, pageProps } from "../shared/fixture";
import { idsIn, outlineFaults } from "../shared/outline";
import type { ServicePageProps } from "../types";
import { appsWords } from "./words";

// The whole page as the server sends it (spec 0023.3).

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

const { MobileAppsPage } = await import("./mobile-apps-page");

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const { prelude } = await prerender(<MobileAppsPage {...pageProps(props)} />);
  return new Response(prelude).text();
}
/** As a reader sees it: without tags, and with plain quotes. */
const textOf = (html: string) =>
  html
    .replace(/<!--.*?-->|<[^>]+>/g, "")
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&");

const pages: [string, Partial<ServicePageProps>][] = [
  ...editionKeys.map((edition): [string, Partial<ServicePageProps>] => [
    `the full page on ${edition}`,
    { edition, locale: editions[edition].locale },
  ]),
  ["a page with only a title and a summary", { service: bareService }],
  ["a page with no way to ask for a quote", { contact: {} }],
];

describe.each(pages)("%s", (_, props) => {
  // covers: AC-M10, AC-M12 (spec 0023.3)
  it("has a sound outline, every id once and every section named", async () => {
    expect(outlineFaults(await render(props))).toEqual([]);
  });
});

describe("the page", () => {
  // covers: AC-M10
  it("keeps the order of the spec", async () => {
    const order = [
      "service-title",
      "ma-systems",
      "ma-route",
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

  // covers: AC-M1, AC-M6
  it.each(locales)("has the whole stage in its HTML in %s", async (locale) => {
    const html = await render({ locale });
    const { stage, how } = appsWords[locale];
    const text = textOf(html);
    for (const words of [
      stage.try,
      stage.note,
      stage.messages.start,
      stage.center.title,
      stage.center.empty,
      stage.app.name,
      ...Object.values(stage.app.services).map(({ name }) => name),
      ...how,
    ])
      expect(text).toContain(words);
    expect(html).toMatch(/role="switch" aria-checked="true"/);
    expect(html).toContain("garage-dark");
    expect(html).toContain("garage-light");
    // The dark one waits until the page has loaded, and no clock is read.
    expect(html).not.toContain("garage-off");
    expect(html).toContain("<time></time>");
  });

  // covers: AC-M7
  it.each(locales)(
    "draws one screen for both systems in %s",
    async (locale) => {
      const html = await render({ locale });
      const text = textOf(html);
      const { systems } = appsWords[locale];
      for (const words of [...systems.list.flatMap(Object.values)])
        expect(text).toContain(words);
      expect(text.split(systems.screen.title)).toHaveLength(3);
      expect(html).toMatch(/<input type="range"[^>]*value="50"/);
    },
  );

  // covers: AC-M8, AC-M9
  it.each(locales)("lists the route to both stores in %s", async (locale) => {
    const text = textOf(await render({ locale }));
    const { route } = appsWords[locale];
    const stops = [
      route.start,
      ...route.stores.a.stops,
      ...route.stores.b.stops,
      route.live,
      ...route.updates,
    ];
    for (const { title, text: line } of stops) {
      expect(text).toContain(title);
      expect(text).toContain(line);
    }
    expect(text).toContain(route.note);
  });
});
