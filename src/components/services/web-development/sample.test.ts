import { describe, expect, it } from "vitest";

import { locales, markets } from "@/lib/i18n/editions";

import { samples, type Sample } from "./sample";
import { benchFacts, sampleFacts } from "./sample-parts";

const versions = markets.flatMap((market) =>
  locales.map((locale) => ({
    market,
    locale,
    sample: samples[market][locale],
  })),
);
const claimsOf = (sample: Sample) =>
  sample.questions.flatMap(({ answer }) =>
    answer.flatMap((piece) => (typeof piece === "string" ? [] : [piece])),
  );
const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

describe.each(versions)("the roastery in $locale for $market", (version) => {
  const { market, locale, sample } = version;

  // covers: AC-W9, AC-W14 (spec 0023.1)
  it("takes every claim from a fact on its own page", () => {
    const claims = claimsOf(sample);
    expect(claims.length).toBeGreaterThan(0);
    for (const { from, text } of claims) {
      expect(sample.site.facts[from].text, from).toBeTruthy();
      expect(text).toBeTruthy();
    }
    // One wire for each fact, so no answer names the same one twice.
    for (const { answer } of sample.questions) {
      const named = answer.flatMap((piece) =>
        typeof piece === "string" ? [] : [piece.from],
      );
      expect(new Set(named).size).toBe(named.length);
    }
    expect(new Set(claims.map(({ from }) => from))).toEqual(
      new Set(sampleFacts),
    );
  });

  // covers: AC-W14
  it("delivers to the place that its first question names", () => {
    const place = {
      ye: { ar: "عدن", en: "Aden" },
      sa: { ar: "الرياض", en: "Riyadh" },
    }[market][locale];
    const time = {
      ye: { ar: "خلال ثلاثة أيام", en: "within three days" },
      sa: { ar: "خلال خمسة أيام", en: "within five days" },
    }[market][locale];
    const [first] = sample.questions;
    const claim = claimsOf(sample).find(({ from }) => from === "ship");
    expect(first.question).toContain(place);
    expect(first.unread).toContain(place);
    expect(claim?.text).toContain(place);
    expect(claim?.text).toContain(time);
    expect(sample.site.facts.ship.text).toContain(time);
  });

  // covers: AC-W14
  it("roasts and receives visitors in Sana'a, in both markets", () => {
    const city = { ar: "صنعاء", en: "Sana'a" }[locale];
    expect(sample.site.seasons.usual.text).toContain(city);
    expect(sample.site.facts.visit.text).toContain(city);
    // Only the delivery may name a Saudi city, so none reads as a branch.
    const saudi = /الرياض|جدة|السعودية|Riyadh|Jeddah|Saudi/;
    const naming = textsIn(sample).filter((text) => saudi.test(text));
    const [first] = sample.questions;
    const allowed = [
      sample.site.facts.ship.text,
      first.question,
      first.unread,
      claimsOf(sample).find(({ from }) => from === "ship")?.text,
    ];
    expect(naming.filter((text) => !allowed.includes(text))).toEqual([]);
    if (market === "ye") expect(naming).toEqual([]);
  });
});

it("changes only the delivery from market to market", () => {
  for (const locale of locales) {
    const [ye, sa] = [samples.ye[locale], samples.sa[locale]];
    expect(
      sampleFacts.filter(
        (fact) => ye.site.facts[fact].text !== sa.site.facts[fact].text,
      ),
    ).toEqual(["ship"]);
    expect(ye.site.seasons).toEqual(sa.site.seasons);
    expect(ye.questions.slice(1)).toEqual(sa.questions.slice(1));
  }
});

it("shows the first facts of the page on the bench", () => {
  expect(sampleFacts.slice(0, benchFacts.length)).toEqual(benchFacts);
});
