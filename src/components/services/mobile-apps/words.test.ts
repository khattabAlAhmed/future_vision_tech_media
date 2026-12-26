import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { locales } from "@/lib/i18n/editions";

import { appsWords } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

describe("the words", () => {
  // covers: AC-M12 (spec 0023.3)
  it("are never blank, and never the same sentence in both languages", () => {
    const [ar, en] = [textsIn(appsWords.ar), textsIn(appsWords.en)];
    expect(ar).toHaveLength(en.length);
    for (const text of [...ar, ...en]) expect(text.trim()).toBe(text);
    expect([...ar, ...en]).not.toContain("");
    const names = ["iPhone", "Android", "App Store", "Google Play"];
    names.push("TestFlight");
    expect(
      ar.filter((text) => en.includes(text) && !names.includes(text)),
    ).toEqual([]);
  });

  // covers: AC-M6
  it("say on the stage that the app is a sample and sends nothing", () => {
    expect(appsWords.ar.stage.note).toMatch(/تجريبي.*لا تُرسل/);
    expect(appsWords.en.stage.note).toMatch(/sample.*not sent/);
  });

  // covers: AC-M9
  it("promise no acceptance and name no price", () => {
    for (const locale of locales) {
      const { note } = appsWords[locale].route;
      expect(note).toMatch(/Apple/);
      expect(note).toMatch(/Google/);
      for (const text of textsIn(appsWords[locale]))
        expect(text).not.toMatch(/\$|دولار|ريال|USD|SAR|\bguarantee/i);
    }
  });

  // Everything but the page itself is loaded in the browser (main-pages.ts).
  // It gets its words as props, so nobody downloads both languages.
  it("are read by the page alone; the other files import only types", () => {
    const folder = new URL("./", import.meta.url);
    const reads = /import\s+(?!type\b)[^;]*?from\s+["']\.\/words["']/;
    expect(
      readdirSync(folder)
        .filter((name) => /\.tsx?$/.test(name) && !name.includes(".test."))
        .filter((name) =>
          reads.test(readFileSync(new URL(name, folder), "utf8")),
        ),
    ).toEqual(["mobile-apps-page.tsx"]);
  });
});
