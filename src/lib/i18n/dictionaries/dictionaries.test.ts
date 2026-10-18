import { describe, expect, it } from "vitest";

import { ar } from "./ar";
import { en } from "./en";

const numbers = { projects: 12, years: 5, clients: 9 };

function keyPaths(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, item]) =>
    item !== null && typeof item === "object"
      ? keyPaths(item, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe("dictionaries", () => {
  // covers: AC-11
  it("have the same keys in both languages", () => {
    expect(keyPaths(ar).sort()).toEqual(keyPaths(en).sort());
  });

  it("have no empty text", () => {
    for (const dictionary of [ar, en]) {
      for (const path of keyPaths(dictionary)) {
        const value = path
          .split(".")
          .reduce<unknown>(
            (item, key) => (item as Record<string, unknown>)[key],
            dictionary,
          );
        if (typeof value === "string") expect(value.trim(), path).not.toBe("");
      }
    }
  });

  // covers: AC-7 (market names in the page language)
  it("name both markets in the page language", () => {
    expect(ar.market).toEqual({ ye: "اليمن", sa: "السعودية" });
    expect(en.market).toEqual({ ye: "Yemen", sa: "Saudi Arabia" });
  });

  // covers: AC-11 (proof line labels live in the dictionaries)
  it("build the proof line from the shared numbers", () => {
    expect(ar.proofLine(numbers)).toBe(
      "المشاريع: ⁦+12⁩ · سنوات الخبرة: 5 · العملاء: 9",
    );
    expect(en.proofLine(numbers)).toBe("12+ projects · 5 years · 9 clients");
  });

  it("show Latin digits in Arabic and group large numbers", () => {
    const large = { projects: 1200, years: 10, clients: 3500 };
    expect(ar.proofLine(large)).toBe(
      "المشاريع: ⁦+1,200⁩ · سنوات الخبرة: 10 · العملاء: 3,500",
    );
    expect(en.proofLine(large)).toBe(
      "1,200+ projects · 10 years · 3,500 clients",
    );
  });

  // covers: AC-12 (each not found page links to the other language home)
  it("label the other language home in that language", () => {
    expect(ar.notFound.otherLanguage).toBe("English home");
    expect(en.notFound.otherLanguage).toBe("الرئيسية بالعربية");
  });
});
