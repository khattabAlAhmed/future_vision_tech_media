import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { identityWords } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

const [ar, en] = [textsIn(identityWords.ar), textsIn(identityWords.en)];

describe("the words", () => {
  // covers: AC-B1 (spec 0023.6)
  it("are never blank, and as many in both languages", () => {
    for (const text of [...ar, ...en]) {
      expect(text).not.toBe("");
      expect(text.trim()).toBe(text);
    }
    expect(ar).toHaveLength(en.length);
  });

  it("are never the same in both languages, but for the name of a format", () => {
    expect(ar.filter((text) => en.includes(text))).toEqual(["SVG"]);
  });

  it("have the same places to fill in both languages", () => {
    const places = (text = "") => text.match(/\{\w+\}/g)?.toSorted() ?? [];
    ar.forEach((text, i) => expect(places(text)).toEqual(places(en[i])));
  });

  // covers: AC-B6
  it("say that Lawza is a sample and an invented shop", () => {
    expect(identityWords.ar.room.bench.note).toMatch(/مثال توضيحي.*غير حقيقي/);
    expect(identityWords.en.room.bench.note).toMatch(/sample.*invented/i);
  });

  // Everything but the page itself may be loaded in the browser. It gets its
  // words as props, so nobody downloads both languages.
  it("are read by the page alone; the other files import only types", () => {
    const folder = new URL("./", import.meta.url);
    const reads = /import\s+(?!type\b)[^;]*?from\s+["']\.\/words["']/;
    expect(
      readdirSync(folder)
        .filter((name) => /\.tsx?$/.test(name) && !name.includes(".test."))
        .filter((name) =>
          reads.test(readFileSync(new URL(name, folder), "utf8")),
        ),
    ).toEqual(["brand-identity-page.tsx"]);
  });
});
