import { readFileSync } from "node:fs";
import { prerender } from "react-dom/static";
import type { ComponentType, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { formatNumber } from "@/lib/i18n/format";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionKeys, editions, type Edition } from "@/lib/i18n/editions";
import { serviceNode } from "@/lib/seo/json-ld";
import { fullTitle } from "@/lib/seo/metadata";

import type { ServicePageProps } from "../types";
import { bareService, pageProps } from "../shared/fixture";
import { PageStateProvider } from "./page-state-provider";
import { stageLayers } from "./pose";
import { searchData } from "./search-data";

// The stage, the editor and the loading numbers as the server sends them
// (spec 0023.1, AC-W1 to AC-W6).

process.env.NEXT_PUBLIC_SITE_URL = "https://site.test";
vi.mock("server-only", () => ({}));
vi.mock("@/sanity/env", () => ({
  projectId: "proj",
  dataset: "test",
  offlineApiHost: undefined,
}));
vi.mock("@/sanity/lib/site-settings", () => ({ getSiteSettings: vi.fn() }));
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

const { Stage, kit } = await import("./stage");
const { Editor } = await import("./editor");
const { Speed } = await import("./speed");
const { webWords } = await import("./words");

const real = bareService.bothLanguages ?? { title: { ar: "", en: "" } };

/** The server's HTML, once every lazy part and async button is in it. */
async function render(node: ReactNode): Promise<string> {
  const { prelude } = await prerender(
    <PageStateProvider titles={real.title}>{node}</PageStateProvider>,
  );
  return new Response(prelude).text();
}

/** What a reader gets: no tags, and the characters HTML had to escape. */
const textOf = (html: string) =>
  html
    .replace(/<!--.*?-->|<[^>]+>/g, "")
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

const propsOn = (edition: Edition, props: Partial<ServicePageProps> = {}) => {
  const { locale } = editions[edition];
  return pageProps({
    service: {
      ...bareService,
      title: real.title[locale],
      summary: bareService.bothLanguages?.summary[locale] ?? null,
      seo: {
        title: `${real.title[locale]} +`,
        description: "For search engines.",
      },
    },
    edition,
    locale,
    ...props,
  });
};
const stage = (
  edition: Edition,
  props: Partial<ServicePageProps> = {},
  brandShort: string | null = "The brand",
) => {
  const page = propsOn(edition, props);
  const words = webWords[page.locale].stage;
  return render(<Stage {...page} words={words} brandShort={brandShort} />);
};

describe.each(editionKeys)("the stage on %s", (edition) => {
  const { locale } = editions[edition];
  const words = webWords[locale].stage;

  // covers: AC-W1, AC-4
  it("is the finished page, with its path, headline and picture", async () => {
    const html = await stage(edition);
    const { ui } = dictionaryFor(locale);
    expect(html).toMatch(
      new RegExp(
        `<h1[^>]*id="service-title"[^>]*>${real.title[locale]}(?:<!-- -->)?</h1>`,
      ),
    );
    expect(html).toContain(`href="/${edition}"`);
    expect(html).toContain(`href="/${edition}/built"`);
    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*>/);
    for (const text of [ui.shell.home, ui.shell.door.built.name]) {
      expect(textOf(html)).toContain(text);
    }
    // One picture is asked for first, with real words for who cannot see it.
    const images = html.match(/<img[^>]*>/g) ?? [];
    expect(images.filter((tag) => tag.includes(words.search.alt))).toHaveLength(
      1,
    );
    expect(images.find((tag) => tag.includes(words.search.alt))).toMatch(
      /fetchpriority="high"/i,
    );
    expect(images.filter((tag) => /fetchpriority/i.test(tag))).toHaveLength(1);
    expect(html).toContain('type="image/avif"');
  });

  // covers: AC-W3, AC-4
  it("explains every layer in the page's own text", async () => {
    const text = textOf(await stage(edition));
    for (const layer of stageLayers) {
      expect(text).toContain(words.layers[layer].title);
      expect(text).toContain(words.layers[layer].text);
    }
    for (const own of [
      words.pull,
      words.back,
      words.panel,
      words.live,
      ...Object.values(words.fields),
      words.search.result,
      words.search.data,
    ]) {
      expect(text).toContain(own);
    }
  });

  // covers: AC-W3
  it("keeps the dashboard's fields out of reach while the page is whole", async () => {
    const html = await stage(edition);
    expect(html).toMatch(/<div class="ws-plate ws-plate-dashboard"[^>]*inert/);
    expect(html).not.toMatch(/<div class="ws-say"[^>]*inert/);
  });

  // covers: AC-W3
  it("shows the very data that search engines get", async () => {
    const page = propsOn(edition);
    const text = textOf(await stage(edition));
    expect(text).toContain(
      fullTitle(page.service.seo.title ?? "", "The brand"),
    );
    expect(text).toContain("For search engines.");
    const node = JSON.parse(
      JSON.stringify(
        serviceNode(
          {
            name: real.title[locale],
            description: "",
            path: "/services/web-development",
            side: "built",
            markets: page.service.markets,
          },
          edition,
          "https://site.test",
          dictionaryFor(locale),
        ),
      ),
    );
    const list = node.areaServed.map((area: { name: string }) => area.name);
    for (const line of [
      `"@type": "Service"`,
      `"name": "${node.name}"`,
      `"serviceType": "${node.serviceType}"`,
      `"areaServed": ["${list.join('", "')}"]`,
      `"provider": "${node.provider["@id"]}"`,
      `"url": "${node.url}"`,
    ]) {
      expect(text).toContain(line);
    }
  });
});

describe("the quote button", () => {
  // covers: AC-W1, AC-W13
  it("leads to the quote section, in the page and in its code", async () => {
    const html = await stage("ar");
    expect(html).toContain('href="#quote"');
    expect(textOf(html)).toContain('<a href="#quote">');
  });

  // covers: AC-W1, AC-W13
  it("leads to the contact page when there is no quote section", async () => {
    for (const edition of editionKeys) {
      const html = await stage(edition, {
        contact: { whatsapp: " ", email: null },
      });
      expect(html).not.toContain("#quote");
      expect(html).toContain(`href="/${edition}/contact"`);
      expect(textOf(html)).toContain(`<a href="/${edition}/contact">`);
    }
  });
});

describe("a service with little to say", () => {
  // covers: AC-W1, AC-W13
  it("leaves out the introduction in every layer", async () => {
    const service = { ...bareService, summary: null };
    const html = await stage("en", { service });
    expect(html).not.toContain('data-part="intro"');
    expect(html).not.toContain('data-at="intro"><code');
    expect(textOf(html)).not.toContain(webWords.en.stage.fields.intro);
  });

  // covers: AC-W3
  it("shows its headline as the search title, and never the brand twice", () => {
    const read = (title: string | null, brand: string) =>
      searchData(
        {
          service: { ...bareService, seo: { title, description: " " } },
          edition: "en",
        },
        "Web development",
        brand,
        "https://site.test",
        dictionaryFor("en"),
      );
    expect(read(null, "Brand")).toMatchObject({
      title: null,
      suffix: " | Brand",
      description: null,
      address: "site.test › en › services › web-development",
    });
    for (const title of ["Sites", "Brand", "Sites | Brand"]) {
      const data = read(title, "Brand");
      expect(`${data.title}${data.suffix}`).toBe(fullTitle(title, "Brand"));
    }
  });
});

describe("the colours of the design layer", () => {
  // covers: AC-W3
  it("are the brand's own", () => {
    const css = readFileSync("src/app/(site)/globals.css", "utf8");
    for (const { token, code } of kit) {
      expect(css).toContain(`${token}: #${code.toLowerCase()};`);
    }
  });
});

describe.each(["ar", "en"] as const)("the editor in %s", (locale) => {
  const words = webWords[locale].editor;
  const quote = { ar: webWords.ar.stage.quote, en: webWords.en.stage.quote };
  const editor = (service = propsOn(locale).service) =>
    render(
      <Editor service={service} locale={locale} words={words} quote={quote} />,
    );

  // covers: AC-W5, AC-4
  it("has every word, and a small page in each language", async () => {
    const html = await editor();
    const text = textOf(html);
    for (const own of [
      words.title,
      words.text,
      words.headline.ar,
      words.headline.en,
      words.ground,
      words.publish,
      words.clean,
    ]) {
      expect(text).toContain(own);
    }
    expect(html).toMatch(/role="status"/);
    for (const [language, dir] of [
      ["ar", "rtl"],
      ["en", "ltr"],
    ] as const) {
      expect(html).toContain(`<div lang="${language}" dir="${dir}"`);
      expect(text).toContain(real.title[language]);
      expect(text).toContain(quote[language]);
    }
  });

  // covers: AC-W5
  it("leaves out a missing introduction and a missing language", async () => {
    const service = propsOn(locale).service;
    const noArabic = await editor({
      ...service,
      bothLanguages: { ...real, summary: { ar: null, en: "Only English." } },
    });
    expect(noArabic).toContain("Only English.");
    expect(noArabic.match(/class="ws-page-title"/g)).toHaveLength(2);
    expect(noArabic).not.toMatch(/<p><\/p>/);

    const one = await editor({ ...service, bothLanguages: null });
    expect(one.match(/class="ws-page-title"/g)).toHaveLength(1);
    expect(one).toContain(`<div lang="${locale}"`);
  });
});

describe.each(["ar", "en"] as const)("the numbers in %s", (locale) => {
  // covers: AC-W6, AC-4
  it("have their names and reasons, and no number of the server's own", async () => {
    const words = webWords[locale].speed;
    const html = await render(<Speed words={words} />);
    const text = textOf(html);
    for (const own of [
      words.title,
      words.text,
      words.firstText,
      words.largest,
      words.files,
      ...words.reasons.flatMap(({ title, text: reason }) => [title, reason]),
    ]) {
      expect(text).toContain(own);
    }
    const values = [...html.matchAll(/<dd[^>]*>(.*?)<\/dd>/g)].map((m) => m[1]);
    expect(values).toEqual(["…", "…", "…"]);
  });

  // covers: AC-W6
  it("group their digits alike in both languages", () => {
    expect(formatNumber(locale, 12_345)).toBe("12,345");
  });
});
