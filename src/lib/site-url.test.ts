import { afterEach, describe, expect, it, vi } from "vitest";

import { getSiteUrl } from "./site-url";

describe("getSiteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // covers: AC-9 (absolute URLs come from NEXT_PUBLIC_SITE_URL)
  it("returns the configured origin as a URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://futurevision.example");
    expect(getSiteUrl().origin).toBe("https://futurevision.example");
  });

  it.each([undefined, ""])(
    "throws a clear error when the value is %j",
    (value) => {
      vi.stubEnv("NEXT_PUBLIC_SITE_URL", value);
      expect(() => getSiteUrl()).toThrow(
        "Missing environment variable: NEXT_PUBLIC_SITE_URL. See .env.example.",
      );
    },
  );

  it("reads the value on each call, not at import", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://a.example");
    expect(getSiteUrl().host).toBe("a.example");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://b.example");
    expect(getSiteUrl().host).toBe("b.example");
  });
});
