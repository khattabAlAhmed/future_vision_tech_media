import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { UiProvider } from "@/components/ui/ui-provider";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionKeys, editions } from "@/lib/i18n/editions";

import { bareService, fullService, pageProps } from "../shared/fixture";
import { idsIn, outlineFaults } from "../shared/outline";
import type { ServicePageProps } from "../types";
import { postNames } from "./pictures";
import {
  dayCount,
  goals,
  kinds,
  lengths,
  measures,
  places,
  printNames,
  tones,
} from "./plan";
import { wordsFor } from "./words";

// The whole page as the server sends it (spec 0023.8).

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

const { SocialMediaPage } = await import("./social-media-page");

const seen = { side: "seen", page: "social-media" } as const;
const full = { ...fullService, ...seen } as ServicePageProps["service"];
const bare = { ...bareService, ...seen } as ServicePageProps["service"];

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const page = pageProps({ service: full, ...props });
  const { prelude } = await prerender(
    <UiProvider locale="en" text={dictionaryFor(page.locale).ui}>
      <SocialMediaPage {...page} />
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

const pages: [string, Partial<ServicePageProps>][] = [
  ...editionKeys.map((edition): [string, Partial<ServicePageProps>] => [
    `the full page on ${edition}`,
    onEdition(edition),
  ]),
  ["a page with only a title and a summary", { service: bare }],
  ["a page with no way to ask for a quote", { contact: {} }],
];

describe.each(pages)("%s", (_, props) => {
  // covers: AC-4, AC-H15 (spec 0023.8)
  it("has a sound outline, every id once and every section named", async () => {
    expect(outlineFaults(await render(props))).toEqual([]);
  });
});

describe.each(editionKeys)("the server's page on %s", (edition) => {
  const { stage, plan, months, how, post, mail, report } = wordsFor(edition);

  // covers: AC-4, AC-H1, AC-H2, AC-H10, AC-H11, AC-H12
  it("holds every post, message and finding", async () => {
    const text = textOf(await render(onEdition(edition)));
    const expected = [
      stage.quote,
      stage.note,
      stage.hint,
      ...goals.flatMap((goal) => [stage.goals[goal], ...months[goal]]),
      ...kinds.map((kind) => plan.kinds[kind]),
      ...how,
      ...tones.flatMap((tone) => [post.tones[tone], post.text[tone].full]),
      ...lengths.map((length) => post.lengths[length]),
      ...printNames.map((name) => post.pictures[name]),
      ...places.map((place) => post.places[place]),
      ...mail.messages.flatMap(({ text, answer, why }) => [
        text,
        answer ?? "",
        why,
      ]),
      ...Object.values(mail.boxes),
      ...measures.flatMap((measure) => [
        report.measures[measure],
        report.about[measure],
        report.facts[measure].change,
      ]),
    ];
    expect(expected.filter((part) => !text.includes(part))).toEqual([]);
    // No place is left with its name in braces.
    expect(text).not.toMatch(/\{\w+\}/);
  });

  // covers: AC-H15
  it("names all thirty windows, with one tab stop", async () => {
    const html = await render(onEdition(edition));
    const house = html.slice(html.indexOf('role="group"'));
    const windows = [...house.matchAll(/<button[^>]*data-day="\d+"[^>]*>/g)];
    expect(windows).toHaveLength(dayCount);
    const names = windows.map(
      ([tag]) => /aria-label="([^"]+)"/.exec(tag)?.[1] ?? "",
    );
    expect(new Set(names).size).toBe(dayCount);
    expect(windows.filter(([tag]) => tag.includes("data-lit"))).toHaveLength(
      15,
    );
    expect(
      windows.filter(([tag]) => tag.includes('tabindex="0"')),
    ).toHaveLength(1);
  });
});

describe("the page", () => {
  // covers: AC-H1, AC-H16
  it("shows its house before all else, and a phone its own", async () => {
    const html = await render();
    const scene = html.slice(html.indexOf('class="sm-scene"'));
    const picture = scene.slice(0, scene.indexOf("</picture>"));
    expect(picture).toContain('fetchPriority="high"');
    expect(picture).toMatch(/media="[^"]+"[^>]*stage-phone\.avif/);
    expect(picture).toContain("/art/social/stage.webp");
  });

  // covers: AC-H16
  it("loads only the first screen's picture at once", async () => {
    const images = [...(await render()).matchAll(/<img[^>]*>/g)]
      .map(([image]) => image)
      .filter((image) => !image.includes('loading="lazy"'));
    expect(images).toHaveLength(1);
    expect(images[0]).toContain("/art/social/stage");
  });

  // covers: AC-H5, AC-H16
  it("asks for a post's picture only when its window is near", async () => {
    const html = await render();
    const shown = postNames.filter((name) => html.includes(`/post-${name}.`));
    expect(shown.toSorted()).toEqual(printNames.toSorted());
  });

  // covers: AC-H10, AC-H11, AC-H12, AC-H13
  it("keeps the order of the spec", async () => {
    const order = [
      "service-title",
      "sm-approve",
      "sm-mail",
      "sm-report",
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

  // covers: AC-H13
  it("leaves nothing empty for a service that has only a title", async () => {
    const html = await render({ service: bare });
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
    expect(ids).toContain("sm-report");
  });

  // covers: AC-H13
  it("numbers the steps, from one to eight", async () => {
    const [step] = fullService.process;
    for (const count of [1, 6, 8]) {
      const process = Array.from({ length: count }, (_, i) => ({
        ...step,
        key: `step-${i}`,
        title: `Stage number ${i}`,
      })) as typeof fullService.process;
      const html = await render({ service: { ...full, process } });
      const list = html.slice(html.indexOf('class="sm-list"'));
      expect(list.slice(0, list.indexOf("</ol>")).match(/<li/g)).toHaveLength(
        count,
      );
    }
  });
});
