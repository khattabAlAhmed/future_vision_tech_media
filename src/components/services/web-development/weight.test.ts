import { describe, expect, it } from "vitest";

import { pageBudget, weigh } from "../shared/weigh";

describe("the page's own files", () => {
  // covers: AC-W16 (spec 0023.1)
  it("are at most 30 KB of code and 12 KB of styles, compressed", async () => {
    const { parts, code, styles } = await weigh(import.meta.url);
    expect(parts).toBeGreaterThan(5);
    expect(code).toBeGreaterThan(0);
    expect(code).toBeLessThanOrEqual(pageBudget.code);
    expect(styles).toBeGreaterThan(0);
    expect(styles).toBeLessThanOrEqual(pageBudget.styles);
  }, 30_000);
});
