import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { editionKeys } from "@/lib/i18n/editions";

import {
  firstMonths,
  goals,
  lengths,
  measures,
  messageBoxes,
  tones,
} from "./plan";
import { wordsFor } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

const [ar, en, sa, saEn] = (["ar", "en", "sa", "sa-en"] as const).map(wordsFor);

describe("the words", () => {
  // covers: AC-H1 (spec 0023.8)
  it("are never blank, and never the same in both languages", () => {
    const [arabic, english] = [textsIn(ar), textsIn(en)];
    for (const text of [...arabic, ...english]) expect(text.trim()).toBe(text);
    expect([...arabic, ...english]).not.toContain("");
    expect(arabic).toHaveLength(english.length);
    expect(arabic.filter((text) => english.includes(text))).toEqual([]);
  });

  // covers: AC-H7
  it("say that the scene is drawn and the shop is invented", () => {
    expect(ar!.stage.note).toMatch(/مرسوم بالحاسوب.*غير حقيقي/);
    expect(en!.stage.note).toMatch(/computer.*invented/i);
    expect(ar!.report.text).toContain("غير حقيقية");
    expect(en!.report.text).toMatch(/invented/i);
  });

  // covers: AC-H2
  it("have a sentence for each of the 15 posts of each month", () => {
    for (const edition of editionKeys)
      for (const goal of goals) {
        const sentences = wordsFor(edition).months[goal];
        expect(sentences).toHaveLength(firstMonths[goal].length);
        expect(new Set(sentences).size).toBe(15);
      }
  });

  // covers: AC-H11
  it("have an answer for every message, except the one we hide", () => {
    for (const { mail } of [ar!, en!]) {
      expect(mail.messages).toHaveLength(messageBoxes.length);
      mail.messages.forEach(({ answer, why }, i) => {
        expect(why).toBeTruthy();
        expect(answer === null).toBe(messageBoxes[i] === "hide");
      });
    }
  });

  // covers: AC-H12
  it("leave a place for the day in every finding that has one", () => {
    for (const { report } of [ar!, en!])
      for (const measure of measures) {
        expect(report.facts[measure].best).toContain("{n}");
        expect(report.facts[measure].lowest).toContain("{n}");
        expect(report.facts[measure].change).not.toContain("{");
      }
  });

  // covers: AC-H14
  it("speak the market's own dialect in the local tone, and only there", () => {
    for (const length of lengths)
      expect(sa!.post.text.local[length]).not.toBe(ar!.post.text.local[length]);
    for (const tone of tones.filter((name) => name !== "local"))
      expect(sa!.post.text[tone]).toEqual(ar!.post.text[tone]);
    expect({ ...sa, post: null }).toEqual({ ...ar, post: null });
    expect(saEn).toEqual(en);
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
    ).toEqual(["social-media-page.tsx"]);
  });
});
