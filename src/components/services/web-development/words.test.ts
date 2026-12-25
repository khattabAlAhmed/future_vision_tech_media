import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { locales } from "@/lib/i18n/editions";

import { planNames } from "./plans";
import { technologies } from "./technologies";
import { webWords } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

describe("the words", () => {
  // covers: AC-W14 (spec 0023.1)
  it("are never blank, and never the same sentence in both languages", () => {
    const [ar, en] = [textsIn(webWords.ar), textsIn(webWords.en)];
    for (const text of [...ar, ...en]) expect(text.trim()).toBe(text);
    expect([...ar, ...en]).not.toContain("");
    const names = new Set([
      ...technologies,
      ...Object.values(webWords.en.why.bench.languages.options),
      webWords.en.stage.faces.headline,
      webWords.en.stage.letters,
    ] as string[]);
    expect(ar.filter((text) => en.includes(text) && !names.has(text))).toEqual(
      [],
    );
  });

  // covers: AC-W11
  it("count the kinds of site for every number the dashboard allows", () => {
    for (const locale of locales) {
      const { textFor } = webWords[locale].kinds;
      const sentences = [2, 3, 4, 5, 6].map((count) => textFor[count]);
      expect(sentences.every(Boolean)).toBe(true);
      expect(new Set(sentences).size).toBe(sentences.length);
    }
    expect(planNames).toHaveLength(6);
  });

  // covers: AC-W12
  it("describe each technology on the plate once", () => {
    for (const locale of locales)
      expect(Object.keys(webWords[locale].why.plate.uses)).toEqual([
        ...technologies,
      ]);
  });

  // Everything but the page itself is loaded in the browser (main-pages.ts). It
  // gets its words as props, so nobody downloads both languages and markets.
  it("are read by the page alone; the other files import only types", () => {
    const folder = new URL("./", import.meta.url);
    const reads = /import\s+(?!type\b)[^;]*?from\s+["']\.\/(words|sample)["']/;
    expect(
      readdirSync(folder)
        .filter((name) => /\.tsx?$/.test(name) && !name.includes(".test."))
        .filter((name) =>
          reads.test(readFileSync(new URL(name, folder), "utf8")),
        )
        .filter((name) => name !== "web-development-page.tsx"),
    ).toEqual([]);
    expect(reads.test('import { webWords } from "./words";')).toBe(true);
    expect(reads.test('import type { WhyWords } from "./words";')).toBe(false);
  });
});
