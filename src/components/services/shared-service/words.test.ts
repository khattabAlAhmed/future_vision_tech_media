import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { wordsFor } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

const [arabic, english] = [textsIn(wordsFor("ar")), textsIn(wordsFor("en"))];

describe("the words", () => {
  // covers: AC-I1 (spec 0023.9)
  it("are never blank, and never the same in both languages", () => {
    for (const text of [...arabic, ...english]) expect(text.trim()).toBe(text);
    expect([...arabic, ...english]).not.toContain("");
    expect(arabic).toHaveLength(english.length);
    expect(arabic.filter((text) => english.includes(text))).toEqual([]);
  });

  // covers: AC-I5
  it("leave a place for the stage's number, the count and the title", () => {
    for (const locale of ["ar", "en"] as const)
      for (const place of ["{n}", "{m}", "{title}"])
        expect(wordsFor(locale).stage.now).toContain(place);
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
    ).toEqual(["shared-service-page.tsx"]);
  });
});
