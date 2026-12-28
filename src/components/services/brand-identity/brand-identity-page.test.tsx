import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { editionKeys, editions } from "@/lib/i18n/editions";

import { bareService, fullService, pageProps } from "../shared/fixture";
import { idsIn, outlineFaults } from "../shared/outline";
import type { ServicePageProps } from "../types";
import { firstIdentity, glassNames, groups } from "./glass";
import { facts } from "./letters-state";
import { useNames } from "./logo-uses";
import { people } from "./people";
import { roomViews, windowNames } from "./pictures";
import { identityWords } from "./words";

// The whole page as the server sends it (spec 0023.6).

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

const { BrandIdentityPage } = await import("./brand-identity-page");

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const { prelude } = await prerender(
    <BrandIdentityPage {...pageProps(props)} />,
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
    .replace(/<!--.*?-->|<\/?bdi[^>]*>/g, "")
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
  // covers: AC-4 (spec 0023), AC-B10 (spec 0023.6)
  it("has a sound outline, every id once and every section named", async () => {
    expect(outlineFaults(await render(props))).toEqual([]);
  });
});

describe.each(editionKeys)("the server's page on %s", (edition) => {
  const { locale, market } = editions[edition];
  const { room, how, letters, logo, files } = identityWords[locale];

  // covers: AC-4, AC-B1, AC-B6
  it("holds every glass, shape, fact, use and file", async () => {
    const text = textOf(await render(onEdition(edition)));
    const { bench } = room;
    const expected = [
      room.quote,
      bench.invite,
      bench.note,
      bench.say.start,
      ...glassNames.map((name) => bench.glass[name]),
      ...windowNames.map((name) => bench.shapes[name]),
      ...groups.map((name) => bench.groups[name]),
      ...how,
      ...facts.map((name) => letters.facts[name]),
      ...Object.values(logo.parts).flatMap(({ title, text: line }) => [
        title,
        line,
      ]),
      ...useNames.flatMap((name) => Object.values(logo.uses[name])),
      ...people.flatMap((name) => Object.values(files.people[name])),
    ];
    expect(expected.filter((part) => !text.includes(part))).toEqual([]);
    // Nobody knows yet whether the picture can change, so not these.
    expect(text).not.toContain(bench.still.invite);
  });

  // covers: AC-B1, AC-B2
  it("starts from one window, one colour to change and its three glasses", async () => {
    const html = await render(onEdition(edition));
    const chosen = [...html.matchAll(/<input[^>]*>/g)]
      .map(([input]) => input)
      .filter((input) => input.includes("checked"))
      .map((input) => /value="([^"]+)"/.exec(input)?.[1]);
    expect(chosen).toEqual([firstIdentity.shape, "a", "drawn", people[0]]);
    expect(html.match(/data-glass=/g)).toHaveLength(glassNames.length);
  });

  // covers: AC-B1, AC-B11
  it("shows the finished room in its own language, one file for each screen", async () => {
    const html = await render(onEdition(edition));
    const [picture = ""] = /<picture>.*?<\/picture>/.exec(html) ?? [];
    const { wide, phone } = roomViews;
    for (const { src } of [
      ...Object.values(wide.still[locale]),
      ...Object.values(phone.still[locale]),
    ])
      expect(picture).toContain(src);
    expect(picture).toContain('fetchPriority="high"');
    expect(picture.match(/media="/g)).toHaveLength(2);
    // The light is asked for by the engine and never by the page.
    expect(html).not.toMatch(/\/(base|tint|light-\w+)(-phone)?\.webp/);
  });

  // covers: AC-B8
  it("shows the front page of its own market", async () => {
    const html = await render(onEdition(edition));
    const fronts = [...html.matchAll(/\/art\/hero\/([\w-]+)\.webp/g)].map(
      ([, name]) => name,
    );
    const world = market === "sa" ? "saudi" : "yemen";
    const side = locale === "ar" ? "rtl" : "ltr";
    expect(new Set(fronts)).toEqual(
      new Set([`${world}-dark-${side}`, `${world}-light-${side}`]),
    );
  });
});

describe("the page", () => {
  // covers: AC-B12
  it("loads only the room at once", async () => {
    const html = await render();
    const now = [...html.matchAll(/<img[^>]*>/g)]
      .map(([image]) => image)
      .filter((image) => !image.includes('loading="lazy"'));
    expect(now).toHaveLength(1);
    expect(now[0]).toContain("/stage-en.webp");
  });

  // covers: AC-B10
  it("keeps the order of the spec", async () => {
    const order = [
      "service-title",
      "bi-letters",
      "bi-logo",
      "bi-files",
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

  // covers: AC-B10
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
    expect(ids).toContain("bi-files");
  });

  // covers: AC-B10
  it("lights the whole window, and has a button on a pane only for six stages", async () => {
    const [step] = fullService.process;
    for (const count of [1, 5, 6, 8]) {
      const process = Array.from({ length: count }, (_, i) => ({
        ...step,
        key: `step-${i}`,
        title: `Stage number ${i}`,
      })) as typeof fullService.process;
      const html = await render({ service: { ...fullService, process } });
      expect(html.match(/>Stage number/g)).toHaveLength(count);
      expect(html.match(/aria-label="Stage number/g) ?? []).toHaveLength(
        count === 6 ? 6 : 0,
      );
      expect(html.match(/class="bi-lamp" data-lit/g)).toHaveLength(6);
    }
  });
});
