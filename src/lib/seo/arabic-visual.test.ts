import { describe, expect, it } from "vitest";

import { visualText } from "./arabic-visual";

/** The drawn line without its zero width separators. */
const line = (text: string) => visualText(text).text.replaceAll("\0", "");

describe("visualText", () => {
  // covers: AC-Y7 (spec 0020.4)
  it("joins the letters and puts the words in right to left order", () => {
    // meem initial, alef final, space, yeh initial, reh final, alef maksura.
    expect(line("ما يرى")).toBe("\ufeef\ufeae\ufef3\u00a0\ufe8e\ufee3");
  });

  it("draws lam with alef as one shape, joined or not", () => {
    expect(line("إعلام")).toBe("\ufee1\ufefc\ufecb\ufe87");
    expect(line("الإعلامية")).toBe(
      "\ufe94\ufef4\ufee3\ufefc\ufecb\ufef9\ufe8d",
    );
  });

  it("closes a final noon and alef maksura into one bowl", () => {
    expect(line("يبنى")).toBe("\ufc8e\ufe92\ufef3");
    // Not mid word.
    expect(line("تقنية")).toBe("\ufe94\ufef4\ufee8\ufed8\ufe97");
  });

  it("returns a vowel mark apart, with what sits to its left", () => {
    const { text, marks } = visualText("ما يُرى");
    expect(text).not.toContain("\u064f");
    expect(marks).toHaveLength(1);
    expect(marks[0]?.mark).toBe("\u064f");
    expect(marks[0]?.before.replaceAll("\0", "")).toBe("\ufeef\ufeae");
  });

  it("keeps a Latin run left to right inside Arabic", () => {
    expect(line("من Tech & Media")).toBe("Tech & Media\u00a0\ufee6\ufee3");
  });

  it("leaves Latin text alone, with no break inside the line", () => {
    expect(visualText("Tech & Media")).toEqual({
      text: "Tech\u00a0&\u00a0Media",
      marks: [],
    });
  });
});
