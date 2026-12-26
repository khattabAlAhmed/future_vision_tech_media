import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { storeWords } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

describe("the words", () => {
  // covers: AC-S1 (spec 0023.2)
  it("are never blank, and never the same sentence in both languages", () => {
    const [ar, en] = [textsIn(storeWords.ar), textsIn(storeWords.en)];
    for (const text of [...ar, ...en]) expect(text.trim()).toBe(text);
    expect([...ar, ...en]).not.toContain("");
    // Its maker writes it one way everywhere.
    expect(ar.filter((text) => en.includes(text))).toEqual(["Apple Pay"]);
    expect(ar).toHaveLength(en.length);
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
    ).toEqual(["online-stores-page.tsx"]);
  });
});
