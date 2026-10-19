import { describe, expect, it } from "vitest";

import { fromRule, toRule } from "./redirect";

// Spec 0006, AC-12. The uniqueness and chain checks query the dataset in the
// Studio; these are the rules that need no data.

describe("fromRule", () => {
  // covers: AC-12
  it("takes a path after the language", () => {
    expect(fromRule("/services/old-name", false)).toBe(true);
    expect(fromRule("/خدمات", false)).toBe(true);
  });

  // covers: AC-12
  it.each(["", "old", "/with space", "/a?b", "/a#b", "/Capital"])(
    "blocks %j",
    (value) => {
      expect(fromRule(value, false)).not.toBe(true);
    },
  );

  // covers: AC-12
  it("blocks an edition first segment unless exact", () => {
    expect(fromRule("/ar/old", false)).toContain("after the language");
    expect(fromRule("/sa-en", false)).toContain("after the language");
    expect(fromRule("/ar/old", true)).toBe(true);
    expect(fromRule("/about-us", true)).toBe(true);
  });
});

describe("toRule", () => {
  // covers: AC-12
  it("takes a path after the language, or / for the home page", () => {
    expect(toRule("/services/new", false, "/services/old")).toBe(true);
    expect(toRule("/", false, "/old-home")).toBe(true);
  });

  // covers: AC-12
  it.each([
    "",
    "//evil.example",
    "/a\\b",
    "/a b",
    "/a?b",
    "/a#b",
    "/New",
    "https://x.example",
  ])("blocks %j", (value) => {
    expect(toRule(value, false, "/old")).not.toBe(true);
  });

  // covers: AC-12
  it("needs an edition when exact, and none otherwise", () => {
    expect(toRule("/ar", true, "/about-us")).toBe(true);
    expect(toRule("/services", true, "/about-us")).toContain("full path");
    expect(toRule("/en/services", false, "/old")).toContain(
      "after the language",
    );
  });

  // covers: AC-12
  it("blocks a target equal to the old path", () => {
    expect(toRule("/same", false, "/same")).toContain("same as the old path");
  });
});
