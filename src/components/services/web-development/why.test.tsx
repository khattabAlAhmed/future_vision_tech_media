import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { ComponentType } from "react";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";

import { contrastRatio } from "@/components/ui/resolve-tokens";
import {
  locales,
  markets,
  type Locale,
  type Market,
} from "@/lib/i18n/editions";

import { samples } from "./sample";
import { benchFacts, sampleAddress, sampleFacts } from "./sample-parts";
import { technologies } from "./technologies";
import { webWords } from "./words";

// The App Router's version of this module is only there in a Next.js build.
vi.mock("next/dynamic", async () => {
  const { lazy } = await import("react");
  type Loaded = ComponentType<Record<string, unknown>>;
  return {
    default: (load: () => Promise<Loaded>) =>
      lazy(async () => ({ default: await load() })),
  };
});

const { Why } = await import("./why");

/** The section as a visitor without JavaScript gets it. */
async function render(locale: Locale, market: Market): Promise<string> {
  const { prelude } = await prerender(
    <Why
      locale={locale}
      words={webWords[locale].why}
      samples={samples[market]}
    />,
  );
  return new Response(prelude).text();
}

const escaped = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("'", "&#x27;");

const versions = markets.flatMap((market) =>
  locales.map((locale) => ({ market, locale })),
);

describe.each(versions)("why us in $locale for $market", (version) => {
  const { market, locale } = version;
  const words = webWords[locale].why;
  const { site, questions } = samples[market][locale];

  // covers: AC-4 (spec 0023), AC-W9, AC-W11 (spec 0023.1)
  it("has every question, answer, fact and note in the server's HTML", async () => {
    const html = await render(locale, market);
    for (const text of [
      ...questions.flatMap(({ question, answer, unread }) => [
        question,
        unread,
        ...answer.map((piece) =>
          typeof piece === "string" ? piece : piece.text,
        ),
      ]),
      ...sampleFacts.flatMap((fact) => [
        site.facts[fact].name,
        site.facts[fact].text,
      ]),
      ...Object.values(site.seasons).flatMap((season) => Object.values(season)),
      ...site.nav,
      sampleAddress,
      words.bench.note,
      words.assistant.note,
      ...words.assistant.does.list.flatMap(({ title, text }) => [title, text]),
      ...technologies.flatMap((name) => [name, words.plate.uses[name]]),
    ])
      expect(html).toContain(escaped(text));
  });

  // covers: AC-W9
  it("joins each claim to a fact on the sheet beside it", async () => {
    const html = await render(locale, market);
    const named = (attribute: string) =>
      [...html.matchAll(new RegExp(`data-${attribute}="(\\w+)"`, "g"))].map(
        (match) => match[1],
      );
    expect(named("fact")).toEqual([...sampleFacts]);
    const claims = questions.flatMap(({ answer }) =>
      answer.flatMap((piece) => (typeof piece === "string" ? [] : piece.from)),
    );
    expect(named("claim")).toEqual(claims);
    // The first question is the open one: a wire for each claim in it.
    expect(html.match(/<circle/g)).toHaveLength(
      questions[0].answer.filter((piece) => typeof piece !== "string").length,
    );
  });

  // covers: AC-W14
  it("never names the other market's city", async () => {
    const html = await render(locale, market);
    const [own, other] = {
      ye: [/عدن|Aden/, /الرياض|جدة|السعودي|Riyadh|Jeddah|Saudi/],
      sa: [/الرياض|Riyadh/, /عدن|Aden/],
    }[market] as [RegExp, RegExp];
    expect(html).toMatch(own);
    expect(html).not.toMatch(other);
  });

  // covers: AC-W8, AC-W15
  it("starts in the page's language, as one picture with a name", async () => {
    const html = await render(locale, market);
    const other = samples[market][locale === "ar" ? "en" : "ar"].site;
    expect(html).not.toContain(escaped(other.seasons.usual.title));
    // Only the day picture is asked for, and none before it is near.
    expect(html).toContain("/coffee-day-");
    expect(html).not.toMatch(/coffee-(night|ramadan)-/);
    expect(html.match(/<img/g)).toHaveLength(
      html.match(/loading="lazy"/g)?.length ?? 0,
    );

    const picture = html.slice(
      html.indexOf('role="img"'),
      html.indexOf('class="ww-edge"'),
    );
    for (const fact of benchFacts) {
      expect(picture).toContain(escaped(site.facts[fact].text));
    }
    expect(picture).not.toMatch(/<(h[1-6]|a|button|nav|header|input)\b/);
    const name = /role="img" aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(name).toBeTruthy();
    expect(html).toContain(`id="${name}"`);
  });
});

// The roastery's colours are its own, so the site's contrast test does not
// know them.
describe("the sample's themes", () => {
  const css = readFileSync(join(import.meta.dirname, "why.css"), "utf8");

  // covers: AC-W15
  it.each([
    ["day", ".ww-skin {"],
    ["night", '.ww-skin[data-skin="night"] {'],
    ["ramadan", '.ww-skin[data-skin="ramadan"] {'],
  ])("%s has text of 4.5 to 1 or more", (_, selector) => {
    const block = css.slice(css.indexOf(selector)).split("}")[0] ?? "";
    const color = (name: string) =>
      new RegExp(`--ww-${name}: (#\\w+);`).exec(block)?.[1] ?? "missing";
    for (const text of ["ink", "quiet"]) {
      expect(contrastRatio(color(text), color("ground"))).toBeGreaterThan(4.5);
    }
    expect(contrastRatio(color("on-accent"), color("accent"))).toBeGreaterThan(
      4.5,
    );
  });
});
