import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { editionKeys } from "@/lib/i18n/editions";

import { config, proxy } from "./proxy";

const origin = "http://localhost:3000";

function request(
  path: string,
  init?: ConstructorParameters<typeof NextRequest>[1],
) {
  return new NextRequest(`${origin}${path}`, init);
}

function locationPath(response: Response): string {
  const url = new URL(response.headers.get("location") ?? "", origin);
  return url.pathname + url.search;
}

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

  // covers: AC-5
  it("runs on the /sa/en typo paths", () => {
    expect(config.matcher).toContain("/sa/en/:path*");
    for (const url of ["/sa/en", "/sa/en/services"]) {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    }
  });

  // covers: AC-2, AC-4, AC-14
  it.each([
    "/",
    "/fr",
    "/AR",
    "/ye",
    "/fr/about",
    "/sa-english",
    "/arabic/x",
    "/icons",
    "/apple-icon/x",
    "/ar/not-found",
    "/sa-en/not-found/bilingual",
  ])("runs on %s", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
  });

  it.each([
    "/ar",
    "/en/services/web",
    "/sa",
    "/sa-en/work/a",
    "/_next/static/chunk.js",
    "/api/revalidate",
    "/studio",
    "/studio/structure",
    "/favicon.ico",
    "/icon.svg",
    "/icon/192",
    "/icon/maskable",
    "/apple-icon",
    "/manifest.webmanifest",
    "/api/share/built",
    "/robots.txt",
  ])("skips %s", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
  });
});

describe("proxy on the bare domain", () => {
  // covers: AC-4
  it("redirects with a 307 to the browser language", async () => {
    const response = await proxy(
      request("/", { headers: { "accept-language": "en-US,en;q=0.9" } }),
    );
    expect(response.status).toBe(307);
    expect(locationPath(response)).toBe("/en");
  });

  it("goes to Arabic when no language matches or there is no header", async () => {
    for (const headers of <HeadersInit[]>[{ "accept-language": "fr" }, {}]) {
      const response = await proxy(request("/", { headers }));
      expect(locationPath(response)).toBe("/ar");
    }
  });

  it("keeps the query string and marks the redirect private", async () => {
    const response = await proxy(request("/?utm_source=wa&x=1"));
    expect(locationPath(response)).toBe("/ar?utm_source=wa&x=1");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("vary")).toBe("Accept-Language, Cookie");
  });

  it("answers HEAD with the same redirect", async () => {
    const response = await proxy(
      request("/", { method: "HEAD", headers: { "accept-language": "en" } }),
    );
    expect(response.status).toBe(307);
    expect(locationPath(response)).toBe("/en");
  });

  it.each(["ar", "en", "sa", "sa-en"])(
    "a remembered %s edition wins over the browser language",
    async (edition) => {
      const response = await proxy(
        request("/", {
          headers: {
            cookie: `fv_edition=${edition}`,
            "accept-language": edition.includes("en") ? "ar" : "en",
          },
        }),
      );
      expect(locationPath(response)).toBe(`/${edition}`);
    },
  );

  // Security: the cookie is checked against the fixed list, never echoed.
  it.each(["//evil.com", "https://evil.com", "SA", "ye", "", "sa%2Fx"])(
    "ignores the invalid cookie %j",
    async (value) => {
      const response = await proxy(
        request("/", {
          headers: { cookie: `fv_edition=${value}`, "accept-language": "en" },
        }),
      );
      expect(locationPath(response)).toBe("/en");
      expect(response.headers.get("location")).toBe(`${origin}/en`);
    },
  );

  it("never reads location headers", async () => {
    const response = await proxy(
      request("/", {
        headers: {
          "accept-language": "en",
          "x-vercel-ip-country": "SA",
          "cf-ipcountry": "SA",
        },
      }),
    );
    expect(locationPath(response)).toBe("/en");
  });
});

describe("proxy on other paths", () => {
  const page = "<!doctype html><html><body>reserved page</body></html>";
  const fetchMock = vi.fn<typeof fetch>();
  const redirects = [
    { from: "/old-home", exact: false, to: "/", permanent: true },
    { from: "/about-us", exact: true, to: "/ar", permanent: true },
    { from: "/brief", exact: true, to: "/en", permanent: false },
  ];
  const isListFetch = (input: unknown) =>
    String(input) === `${origin}/api/redirects`;
  const pageFetches = () =>
    fetchMock.mock.calls.filter(([input]) => !isListFetch(input));

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockImplementation(async (input) =>
      isListFetch(input) ? Response.json({ redirects }) : new Response(page),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  // covers: AC-2
  it("answers an unknown first segment with the bilingual 404", async () => {
    const response = await proxy(request("/fr/about"));
    expect(response.status).toBe(404);
    expect(await response.text()).toBe(page);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      `${origin}/ar/not-found/bilingual`,
    );
  });

  // covers: AC-14
  it("answers a direct request for a reserved page with its 404", async () => {
    const response = await proxy(request("/sa/not-found"));
    expect(response.status).toBe(404);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(`${origin}/sa/not-found`);
  });

  it("answers HEAD on an unknown segment without a body or a page fetch", async () => {
    const response = await proxy(request("/fr", { method: "HEAD" }));
    expect(response.status).toBe(404);
    expect(response.body).toBeNull();
    expect(pageFetches()).toEqual([]);
  });

  // covers: AC-13 (spec 0006)
  it("redirects a path with no edition when an exact redirect matches, keeping the query", async () => {
    const response = await proxy(request("/about-us?x=1"));
    expect(response.status).toBe(308);
    expect(locationPath(response)).toBe("/ar?x=1");
    expect((await proxy(request("/brief", { method: "HEAD" }))).status).toBe(
      307,
    );
  });

  // covers: AC-13
  it("starts the redirect list and the 404 page fetches together, with the preview headers", async () => {
    await proxy(
      request("/nowhere", {
        headers: { cookie: "_vercel_jwt=abc; other=1" },
      }),
    );
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls).toEqual([
      `${origin}/ar/not-found/bilingual`,
      `${origin}/api/redirects`,
    ]);
    const init = fetchMock.mock.calls[1]?.[1];
    expect(new Headers(init?.headers).get("cookie")).toBe("_vercel_jwt=abc");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  // covers: AC-13
  it("never redirects a non exact entry without an edition, and 404s when the list fails", async () => {
    expect((await proxy(request("/old-home"))).status).toBe(404);

    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockImplementation(async (input) =>
      isListFetch(input)
        ? new Response("down", { status: 500 })
        : new Response(page),
    );
    const response = await proxy(request("/about-us"));
    expect(response.status).toBe(404);
    expect(await response.text()).toBe(page);
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });

  // covers: AC-13 (a reserved page request with an edition never checks redirects)
  it("checks no redirects for an edition's own not found page", async () => {
    await proxy(request("/en/not-found"));
    expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual([
      `${origin}/en/not-found`,
    ]);
  });

  it("lets its own internal fetch through", async () => {
    const response = await proxy(
      request("/ar/not-found", { headers: { "x-fv-not-found": "1" } }),
    );
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes methods other than GET and HEAD to the app", async () => {
    const response = await proxy(request("/fr", { method: "POST" }));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // covers: AC-5
  it.each(["GET", "HEAD", "POST"])(
    "redirects %s on the /sa/en typo with a 308 and keeps the query",
    async (method) => {
      const response = await proxy(request("/sa/en/services?x=1", { method }));
      expect(response.status).toBe(308);
      expect(locationPath(response)).toBe("/sa-en/services?x=1");
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("answers other casings of the typo with a 404, not a redirect", async () => {
    const response = await proxy(request("/SA/en"));
    expect(response.status).toBe(404);
    expect(response.headers.get("location")).toBeNull();
  });

  // covers: AC-3 (the proxy never rewrites)
  it("passes edition pages on untouched, with no rewrite", async () => {
    const response = await proxy(request("/sa-en/services/web"));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
  });
});
