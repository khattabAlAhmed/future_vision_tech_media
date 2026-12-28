import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { UiProvider } from "@/components/ui/ui-provider";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionKeys, editions } from "@/lib/i18n/editions";

import { bareService, fullService, pageProps } from "../shared/fixture";
import { idsIn, outlineFaults } from "../shared/outline";
import type { ServicePageProps } from "../types";
import { lightNames } from "./light";
import { lensNames } from "./pictures";
import { shotSeconds } from "./road-state";
import { lookNames, placeNames } from "./shot-state";
import { videoWords } from "./words";

// The whole page as the server sends it (spec 0023.7).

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

const { VideoProductionPage } = await import("./video-production-page");

const seen = { side: "seen", page: "video-production" } as const;
const full = { ...fullService, ...seen } as ServicePageProps["service"];
const bare = { ...bareService, ...seen } as ServicePageProps["service"];

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const page = pageProps({ service: full, ...props });
  const { prelude } = await prerender(
    <UiProvider locale="en" text={dictionaryFor(page.locale).ui}>
      <VideoProductionPage {...page} />
    </UiProvider>,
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

const video = {
  title: "Our reel",
  url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
} as NonNullable<ServicePageProps["service"]["reel"]>;

const pages: [string, Partial<ServicePageProps>][] = [
  ...editionKeys.map((edition): [string, Partial<ServicePageProps>] => [
    `the full page on ${edition}`,
    onEdition(edition),
  ]),
  ["a page with only a title and a summary", { service: bare }],
  ["a page with a video of its own", { service: { ...full, reel: video } }],
  ["a page with no way to ask for a quote", { contact: {} }],
];

describe.each(pages)("%s", (_, props) => {
  // covers: AC-4, AC-V13 (spec 0023.7)
  it("has a sound outline, every id once and every section named", async () => {
    expect(outlineFaults(await render(props))).toEqual([]);
  });
});

describe.each(editionKeys)("the server's page on %s", (edition) => {
  const { stage, how, road, kinds, day } = videoWords[editions[edition].locale];

  // covers: AC-4, AC-V1, AC-V7, AC-V8, AC-V9, AC-V10
  it("holds every shot, type and hour, and what each control does", async () => {
    const text = textOf(await render(onEdition(edition)));
    const expected = [
      stage.note,
      stage.quote,
      ...placeNames.flatMap((name) => [stage.places[name], stage.say[name]]),
      ...lightNames.map((name) => stage.say[name]),
      ...lensNames.flatMap((name) => [
        stage.lenses[name],
        stage.say.lens[name],
      ]),
      ...lookNames.flatMap((name) => [stage.looks[name], stage.say.look[name]]),
      ...how,
      ...road.stages,
      ...road.shots.flatMap(({ name, where, see, read }) => [
        name,
        where,
        see,
        read,
      ]),
      ...kinds.rows.flat(),
      ...day.rows.flat(),
    ];
    expect(expected.filter((part) => !text.includes(part))).toEqual([]);
  });
});

describe("the page", () => {
  // covers: AC-V1, AC-V14
  it("shows its first frame before all else, and a phone its own", async () => {
    const html = await render();
    const monitor = html.slice(html.indexOf('class="vp-monitor"'));
    const picture = monitor.slice(0, monitor.indexOf("</picture>"));
    expect(picture).toContain('fetchPriority="high"');
    expect(picture).toMatch(/media="[^"]+"[^>]*stage-phone\.avif/);
    expect(picture).toContain("/art/film/stage.webp");
    // The layers of the live frame are for the browser to ask for.
    expect(html).not.toMatch(/\/art\/film\/(base|lamp)-\d/);
  });

  // covers: AC-V14
  it("loads only the first screen's pictures at once", async () => {
    const images = [...(await render()).matchAll(/<img[^>]*>/g)]
      .map(([image]) => image)
      .filter((image) => !image.includes('loading="lazy"'));
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) expect(image).toMatch(/\/(stage|plan|lamp)/);
  });

  // covers: AC-V8, AC-V13
  it("plays nothing by itself and has no sound", async () => {
    const html = await render();
    expect(html).not.toMatch(/<video|<audio|autoplay|data-playing/i);
    expect(html.match(/name="vp-shot"/g)).toHaveLength(shotSeconds.length);
  });

  // covers: AC-V8, AC-V9, AC-V10, AC-V11, AC-V12
  it("keeps the order of the spec", async () => {
    const order = [
      "service-title",
      "vp-road-title",
      "vp-kinds",
      "vp-reel",
      "vp-day",
      "web-compare",
      "web-receive",
      "web-cost",
      "web-steps",
      "web-work",
      "web-faq",
      "web-quote",
      "web-others",
    ];
    const ids = idsIn(await render({ service: { ...full, reel: video } }));
    expect(ids.filter((id) => order.includes(id))).toEqual(order);
  });

  // covers: AC-V11
  it("shows a reel only when the dashboard has a whole one", async () => {
    const withReel = (reel: typeof video | null) =>
      render({ service: { ...full, reel } });
    expect(idsIn(await withReel(video))).toContain("vp-reel");
    for (const reel of [
      null,
      { ...video, title: null },
      { ...video, url: "https://example.com/film" },
    ])
      expect(await withReel(reel as typeof video | null)).not.toContain(
        "vp-reel",
      );
  });

  // covers: AC-V12
  it("leaves nothing empty for a service that has only a title", async () => {
    const html = await render({ service: bare });
    const ids = idsIn(html);
    for (const id of [
      "vp-reel",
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
    expect(ids).toContain("vp-road-title");
  });

  // covers: AC-V12
  it("has a frame in the gate for every stage, from one to eight", async () => {
    const [step] = fullService.process;
    for (const count of [1, 6, 8]) {
      const process = Array.from({ length: count }, (_, i) => ({
        ...step,
        key: `step-${i}`,
        title: `Stage number ${i}`,
      })) as typeof fullService.process;
      const html = await render({ service: { ...full, process } });
      expect(html.match(/Stage number/g)).toHaveLength(count);
      const gate = html.slice(html.indexOf('class="vp-gate"'));
      const strip = gate.slice(0, gate.indexOf("</ol>"));
      expect(strip.match(/<b>/g)).toHaveLength(count);
      expect(strip.match(/<li/g)).toHaveLength(count + 4);
    }
  });
});
