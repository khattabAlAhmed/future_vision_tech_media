import { describe, expect, it } from "vitest";

import { cn } from "./cn";

describe("cn", () => {
  // covers: AC-2, AC-7 (spec 0004)
  it("keeps a color and a type size side by side", () => {
    expect(cn("text-ink", "text-display-1")).toBe("text-ink text-display-1");
  });

  it("keeps only the last of two colors", () => {
    expect(cn("text-ink", "text-ink-muted")).toBe("text-ink-muted");
  });

  it("keeps only the last of two type sizes", () => {
    expect(cn("text-body", "text-small")).toBe("text-small");
  });

  it("merges brand spacing and container tokens", () => {
    expect(cn("px-4", "px-gutter")).toBe("px-gutter");
    expect(cn("max-w-site", "max-w-(--container-prose)")).toBe(
      "max-w-(--container-prose)",
    );
  });

  it("drops falsy values", () => {
    expect(cn("bg-surface", false, undefined, "border-line")).toBe(
      "bg-surface border-line",
    );
  });
});
