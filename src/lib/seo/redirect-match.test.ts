import { afterEach, describe, expect, it, vi } from "vitest";

import {
  matchRedirect,
  parseRedirects,
  type RedirectEntry,
} from "./redirect-match";

// Spec 0006, AC-13.

const origin = "https://futurevision.example";
const at = (path: string) => new URL(path, origin);

const list: RedirectEntry[] = [
  { from: "/old-home", exact: false, to: "/", permanent: true },
  { from: "/about-us", exact: true, to: "/ar", permanent: true },
  {
    from: "/services/old",
    exact: false,
    to: "/services/new",
    permanent: false,
  },
  { from: "/خدمات", exact: false, to: "/services/تصميم", permanent: true },
  { from: "/en/promo", exact: true, to: "/en/services/new", permanent: true },
  { from: "/promo", exact: false, to: "/services/old", permanent: true },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("matchRedirect", () => {
  // covers: AC-13
  it("keeps the edition for a non exact entry, and / is the edition home", () => {
    expect(matchRedirect(list, at("/en/old-home"))).toEqual({
      location: `${origin}/en`,
      status: 308,
    });
    expect(matchRedirect(list, at("/sa-en/services/old"))?.location).toBe(
      `${origin}/sa-en/services/new`,
    );
  });

  // covers: AC-13
  it("matches an exact entry on the whole path and keeps the visitor's query", () => {
    expect(matchRedirect(list, at("/about-us?x=1"))).toEqual({
      location: `${origin}/ar?x=1`,
      status: 308,
    });
  });

  // covers: AC-13
  it("lets an exact entry win over a non exact one", () => {
    expect(matchRedirect(list, at("/en/promo"))?.location).toBe(
      `${origin}/en/services/new`,
    );
  });

  // covers: AC-13
  it("lowercases Latin letters, removes one trailing slash and decodes", () => {
    expect(matchRedirect(list, at("/ar/OLD-HOME/"))?.location).toBe(
      `${origin}/ar`,
    );
    expect(
      matchRedirect(list, at("/ar/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA"))?.location,
    ).toBe(`${origin}/ar/services/%D8%AA%D8%B5%D9%85%D9%8A%D9%85`);
  });

  it("compares an undecodable path as it came", () => {
    expect(matchRedirect(list, at("/ar/%E0%A4%A"))).toBeNull();
  });

  // covers: AC-13
  it("answers 307 for a short term redirect and 308 for a permanent one", () => {
    expect(matchRedirect(list, at("/ar/services/old"))?.status).toBe(307);
    expect(matchRedirect(list, at("/ar/old-home"))?.status).toBe(308);
  });

  // covers: AC-13
  it("needs a valid edition for a non exact entry", () => {
    expect(matchRedirect(list, at("/old-home"))).toBeNull();
    expect(matchRedirect(list, at("/fr/old-home"))).toBeNull();
    expect(matchRedirect(list, at("/ar"))).toBeNull();
  });

  // covers: AC-13 (one hop: /promo goes to /services/old, never on to /services/new)
  it("never matches the target again", () => {
    expect(matchRedirect(list, at("/ar/promo"))?.location).toBe(
      `${origin}/ar/services/old`,
    );
  });

  // covers: AC-13
  it("ignores and logs a target that leaves the site or points to itself", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const unsafe: RedirectEntry[] = [
      { from: "/evil", exact: true, to: "//evil.example", permanent: true },
      { from: "/back", exact: true, to: "/\\evil.example", permanent: true },
      {
        from: "/scheme",
        exact: true,
        to: "https://evil.example",
        permanent: true,
      },
      { from: "/loop", exact: false, to: "/loop", permanent: true },
    ];
    for (const path of ["/evil", "/back", "/scheme", "/ar/loop"]) {
      expect(matchRedirect(unsafe, at(path))).toBeNull();
    }
    expect(log).toHaveBeenCalledTimes(4);
  });

  it("skips incomplete entries", () => {
    const partial: RedirectEntry[] = [
      { from: null, exact: true, to: "/ar", permanent: true },
      { from: "/x", exact: true, to: null, permanent: true },
    ];
    expect(matchRedirect(partial, at("/x"))).toBeNull();
  });
});

describe("parseRedirects", () => {
  it("narrows the /api/redirects body", () => {
    expect(
      parseRedirects({
        redirects: [{ from: "/a", exact: 1, to: "/b", permanent: true }],
      }),
    ).toEqual([{ from: "/a", exact: null, to: "/b", permanent: true }]);
  });

  it("throws on any other shape", () => {
    expect(() => parseRedirects("<html>")).toThrow();
    expect(() => parseRedirects({ redirects: "x" })).toThrow();
  });
});
