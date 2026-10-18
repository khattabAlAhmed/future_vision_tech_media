import { describe, expect, it } from "vitest";

import { editionKeys } from "@/lib/i18n/editions";

import { config } from "./proxy";

describe("proxy matcher", () => {
  // covers: AC-2, AC-14
  it("repeats exactly the edition list, so valid pages skip the proxy", () => {
    const pagePaths = config.matcher.at(-1) ?? "";
    const list = /\(\?!\(\?:([^)]+)\)/.exec(pagePaths)?.[1];
    expect(list?.split("|")).toEqual(editionKeys);
  });

  it("keeps the bare domain and the reserved paths", () => {
    expect(config.matcher).toContain("/");
    expect(config.matcher).toContain("/:edition/not-found/:rest*");
  });
});
