import { prerender } from "react-dom/static";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { editionKeys, editions } from "@/lib/i18n/editions";

import { bareService, fullService, pageProps } from "../shared/fixture";
import { idsIn, outlineFaults } from "../shared/outline";
import type { ServicePageProps } from "../types";
import { bayOrder, fieldNames, firstParts, partNames } from "./machine-state";
import { rowPlan, tally } from "./rows";
import { systemWords } from "./words";

// The whole page as the server sends it (spec 0023.5).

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

const { CustomSystemsPage } = await import("./custom-systems-page");

async function render(props?: Partial<ServicePageProps>): Promise<string> {
  const { prelude } = await prerender(
    <CustomSystemsPage {...pageProps(props)} />,
  );
  return new Response(prelude).text();
}

const onEdition = (
  edition: (typeof editionKeys)[number],
): Partial<ServicePageProps> => ({
  edition,
  locale: editions[edition].locale,
});

/** The words without tags. A sentence with a number in it stays whole. */
const textOf = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<!--.*?-->/g, "")
    .replace(/<[^>]+>/g, "")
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
  // covers: AC-4, AC-C10 (spec 0023.5)
  it("has a sound outline, every id once and every section named", async () => {
    expect(outlineFaults(await render(props))).toEqual([]);
  });
});

describe.each(editionKeys)("the server's page on %s", (edition) => {
  const { locale } = editions[edition];
  const words = systemWords[locale];
  const { machine } = words.stage;

  // covers: AC-4, AC-C1, AC-C7, AC-C8, AC-C9
  it("holds every field, part, row and connection", async () => {
    const text = textOf(await render(onEdition(edition)));
    const { clinic } = machine.fields;
    const expected = [
      words.stage.quote,
      machine.try,
      machine.note,
      machine.print,
      clinic.event,
      ...clinic.roles,
      ...fieldNames.map((name) => machine.fields[name].name),
      ...partNames.flatMap((part) => [clinic[part].name, machine.about[part]]),
      ...words.how,
      ...words.sheet.columns,
      ...words.sheet.rows.flatMap(({ raw, clean }) => [...raw, ...clean]),
      ...Object.values(words.sheet.states),
      ...Object.values(words.sheet.tally),
      words.sheet.say.done,
      ...words.fields.columns,
      ...words.fields.rows.flat(),
      words.links.text,
      ...words.links.items.flatMap(({ title, text }) => [title, text]),
    ];
    expect(expected.filter((part) => !text.includes(part))).toEqual([]);
    expect(words.fields.rows).toHaveLength(6);
    expect(words.links.items).toHaveLength(6);
  });

  // covers: AC-C1
  it("shows a clinic with its first three parts running", async () => {
    const html = await render(onEdition(edition));
    const inputs = [...html.matchAll(/<input[^>]*>/g)].map(([input]) => input);
    const chosen = inputs
      .filter((input) => /\schecked/.test(input))
      .map((input) => /value="(\w+)"/.exec(input)?.[1])
      .filter((value) => value !== undefined);
    expect(chosen).toEqual(["clinic", ...firstParts]);
    const full = [...html.matchAll(/<li[^>]*class="cs-bay"[^>]*>/g)]
      .map(([bay]) => bay)
      .filter((bay) => bay.includes("data-full"))
      .map((bay) => /data-part="(\w+)"/.exec(bay)?.[1]);
    expect(full).toEqual(bayOrder.filter((part) => firstParts.includes(part)));
  });
});

describe("the page", () => {
  // covers: AC-C7
  it("counts the finished list, as a page without code shows it", async () => {
    const html = await render();
    const counts = [
      ...html.matchAll(/<li data-state="(\w+)"[^>]*><b[^>]*>(\d+)/g),
    ].map(([, state, count]) => [state, Number(count)]);
    expect(Object.fromEntries(counts)).toEqual(tally(rowPlan.length));
  });

  // covers: AC-C1, AC-C12
  it("loads the machine at once, and what is further down when near", async () => {
    const html = await render();
    const images = [...html.matchAll(/<img[^>]*>/g)].map(([image]) => image);
    const now = images.filter((image) => !image.includes('loading="lazy"'));
    expect(now.some((image) => image.includes("/art/systems/machine"))).toBe(
      true,
    );
    for (const image of now) expect(image).not.toMatch(/dial|needle|roller/);
    // One machine for each window, and a browser takes the one that fits.
    expect(html.match(/<picture class="cs-body"/g)).toHaveLength(1);
  });

  // covers: AC-C8, AC-C10
  it("keeps the order of the spec, and names each part one time", async () => {
    const order = [
      "service-title",
      "cs-sheet",
      "cs-fields",
      "cs-links",
      "web-compare",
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
  });

  // covers: AC-C10
  it("leaves nothing empty for a service that has only a title", async () => {
    const ids = idsIn(await render({ service: bareService }));
    for (const id of ["compare", "receive", "cost", "steps", "work", "faq"])
      expect(ids).not.toContain(`web-${id}`);
    // The examples need nothing from the dashboard.
    expect(ids).toEqual(expect.arrayContaining(["cs-sheet", "cs-links"]));
  });

  // covers: AC-C10
  it("takes from one stage to eight, with a stud for up to six", async () => {
    const [first] = fullService.process;
    for (const count of [1, 2, 6, 7, 8]) {
      const process = Array.from({ length: count }, (_, i) => ({
        ...first,
        key: `step-${i}`,
        title: `Stage number ${i}`,
      })) as typeof fullService.process;
      const html = await render({ service: { ...fullService, process } });
      const list = html.slice(html.indexOf('class="cs-stages"'));
      expect(list.match(/<h3[^>]*>Stage number/g)).toHaveLength(count);
      const dial = list.slice(0, list.indexOf("<ol"));
      expect(dial.match(/<button/g) ?? []).toHaveLength(count > 6 ? 0 : count);
    }
  });

  // covers: AC-C5, AC-C6
  it("holds no message and no address of the sheet before it is printed", async () => {
    const html = await render();
    expect(html).not.toContain("cs-paper");
    expect(html).not.toMatch(/[?&](text|body)=[^"]*Field/);
  });
});
