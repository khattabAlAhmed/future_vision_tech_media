import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { askNames } from "./showroom";
import { agentWords } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

describe("the words", () => {
  // covers: AC-A1 (spec 0023.4)
  it("are never blank, and never the same sentence in both languages", () => {
    const [ar, en] = [textsIn(agentWords.ar), textsIn(agentWords.en)];
    for (const text of [...ar, ...en]) expect(text.trim()).toBe(text);
    expect([...ar, ...en]).not.toContain("");
    // An English page shows each message as its customer wrote it, too.
    const messages = askNames.map(
      (name) => agentWords.ar.desk.example.asks[name].text,
    );
    expect(ar.filter((text) => en.includes(text)).toSorted()).toEqual(
      messages.toSorted(),
    );
    expect(ar).toHaveLength(en.length - messages.length);
  });

  // covers: AC-A6
  it("say that the example is made up and written in advance", () => {
    expect(agentWords.ar.desk.example.note).toMatch(/مثال توضيحي.*مسبقًا/);
    expect(agentWords.en.desk.example.note).toMatch(/made up.*in advance/);
  });

  // covers: AC-A8, AC-A9, AC-A10
  it("have as many limits and points in both languages", () => {
    const shape = ({ limits, conversations, how }: typeof agentWords.ar) => ({
      limits: limits.lists.map(({ items }) => items.length),
      points: conversations.points.length,
      how: how.length,
    });
    expect(shape(agentWords.ar)).toEqual(shape(agentWords.en));
    expect(shape(agentWords.en)).toEqual({
      limits: [4, 4, 4],
      points: 5,
      how: 3,
    });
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
    ).toEqual(["ai-agents-page.tsx"]);
  });
});
