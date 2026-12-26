import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { systemWords } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

/** The client's own list stands as it came, with its blanks and its slips. */
function wordsOf(locale: "ar" | "en") {
  const { sheet, ...others } = systemWords[locale];
  const { rows, ...ours } = sheet;
  return textsIn([others, ours, rows.map(({ clean }) => clean)]);
}

/** Phone numbers and dates in digits are the same everywhere. */
const hasWords = (text: string) => /\p{L}/u.test(text);

describe("the words", () => {
  // covers: AC-C1 (spec 0023.5)
  it("are never blank, and never the same sentence in both languages", () => {
    const [ar, en] = [wordsOf("ar"), wordsOf("en")];
    for (const text of [...ar, ...en]) expect(text.trim()).toBe(text);
    expect([...ar, ...en]).not.toContain("");
    expect(ar.filter((text) => hasWords(text) && en.includes(text))).toEqual(
      [],
    );
    expect(ar).toHaveLength(en.length);
  });

  // covers: AC-C5
  it("have nothing left from the prototype", () => {
    const all = [...wordsOf("ar"), ...wordsOf("en")].join("\n");
    expect(all).not.toMatch(/نموذج أولي للمراجعة|prototype for review|demo/i);
    expect(all).not.toMatch(/[—–]/);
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
    ).toEqual(["custom-systems-page.tsx"]);
  });
});
