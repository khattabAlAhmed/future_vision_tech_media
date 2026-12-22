import { afterEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";

import { isIndexable } from "./indexable";

// Spec 0006, AC-4, AC-5.
describe("robots.txt", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // covers: AC-5
  it("on Production welcomes every crawler, AI ones included, and lists the sitemap", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://futurevision.example");
    expect(robots()).toEqual({
      rules: {
        userAgent: "*",
        allow: ["/", "/api/share/"],
        disallow: ["/studio", "/api/"],
      },
      sitemap: "https://futurevision.example/sitemap.xml",
    });
  });

  // covers: AC-4
  it.each([undefined, "preview", "development"])(
    "disallows everything with no sitemap when VERCEL_ENV is %j",
    (value) => {
      vi.stubEnv("VERCEL_ENV", value);
      expect(isIndexable()).toBe(false);
      expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    },
  );
});
