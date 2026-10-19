import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The catch-all checks redirects first (spec 0006, AC-13).
const findRedirect = vi.fn();
vi.mock("@/lib/seo/redirects", () => ({ findRedirect }));

const { GET } =
  await import("@/app/(site)/[edition]/(pages)/[...missing]/route");

import { fallbackHtml, notFoundResponse } from "./not-found-response";

const origin = "http://localhost:3100";
const page = "<!doctype html><html><body>reserved page</body></html>";

function request(path: string, init?: RequestInit): Request {
  return new Request(`${origin}${path}`, init);
}

function expectNotFoundHeaders(response: Response) {
  expect(response.status).toBe(404);
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(response.headers.get("cache-control")).toBe(
    "public, max-age=0, must-revalidate",
  );
  expect(response.headers.get("vary")).toBe(
    "RSC, Next-Router-State-Tree, Next-Router-Prefetch",
  );
}

describe("notFoundResponse", () => {
  const fetchMock = vi.fn<typeof fetch>();
  const errorLog = vi.spyOn(console, "error");

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    errorLog.mockImplementation(() => {});
    findRedirect.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    errorLog.mockReset();
    findRedirect.mockReset();
  });

  // covers: AC-13 (spec 0006)
  it("the catch-all follows a matching redirect instead of the 404", async () => {
    findRedirect.mockResolvedValue({
      location: `${origin}/en`,
      status: 308,
    });
    const response = await GET(request("/en/old-home?x=1"), {
      params: Promise.resolve({ edition: "en", missing: ["old-home"] }),
    });
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(`${origin}/en`);
    expect(String(findRedirect.mock.calls[0]?.[0])).toBe(
      `${origin}/en/old-home?x=1`,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // covers: AC-2, AC-12, AC-14
  it("serves the fetched reserved page with a 404 and its own headers only", async () => {
    fetchMock.mockResolvedValue(
      new Response(page, {
        status: 200,
        headers: { "set-cookie": "a=1", "x-nextjs-cache": "HIT" },
      }),
    );
    const response = await notFoundResponse(request("/ar/nope"), "ar");

    expectNotFoundHeaders(response);
    expect(await response.text()).toBe(page);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("x-nextjs-cache")).toBeNull();
    const [target] = fetchMock.mock.calls[0] ?? [];
    expect(String(target)).toBe(`${origin}/ar/not-found`);
  });

  it("fetches the bilingual page when no edition is known", async () => {
    fetchMock.mockResolvedValue(new Response(page));
    await notFoundResponse(request("/fr"), null);
    const [target] = fetchMock.mock.calls[0] ?? [];
    expect(String(target)).toBe(`${origin}/ar/not-found/bilingual`);
  });

  // covers: AC-14
  it("forwards only the internal marker and the preview access values", async () => {
    fetchMock.mockResolvedValue(new Response(page));
    await notFoundResponse(
      request("/fr", {
        headers: {
          cookie: "__prerender_bypass=x; _vercel_jwt=abc.def=; fv_edition=en",
          "x-vercel-protection-bypass": "secret",
          "accept-language": "en",
        },
      }),
      null,
    );
    const init = fetchMock.mock.calls[0]?.[1];
    const headers = new Headers(init?.headers);
    expect(headers.get("x-fv-not-found")).toBe("1");
    expect(headers.get("cookie")).toBe("_vercel_jwt=abc.def=");
    expect(headers.get("x-vercel-protection-bypass")).toBe("secret");
    expect(headers.get("accept-language")).toBeNull();
    expect(init).toMatchObject({ cache: "no-store", redirect: "manual" });
  });

  it("sends no cookie when there is no preview cookie", async () => {
    fetchMock.mockResolvedValue(new Response(page));
    await notFoundResponse(
      request("/fr", { headers: { cookie: "fv_edition=en" } }),
      null,
    );
    const headers = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
    expect(headers.get("cookie")).toBeNull();
  });

  it("answers HEAD with the headers, no body and no fetch", async () => {
    const response = await notFoundResponse(
      request("/fr", { method: "HEAD" }),
      null,
    );
    expectNotFoundHeaders(response);
    expect(response.body).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  for (const [name, outcome] of [
    ["the fetch throws", () => Promise.reject(new TypeError("fetch failed"))],
    [
      "the fetch times out",
      () => Promise.reject(new DOMException("timed out", "TimeoutError")),
    ],
    [
      "the page answers 500",
      () => Promise.resolve(new Response("", { status: 500 })),
    ],
    [
      "the page redirects",
      () => Promise.resolve(new Response(null, { status: 307 })),
    ],
  ] as const) {
    it(`falls back to the bilingual HTML and logs once when ${name}`, async () => {
      fetchMock.mockImplementation(outcome);
      const response = await notFoundResponse(request("/ar/nope"), "ar");

      expectNotFoundHeaders(response);
      expect(await response.text()).toBe(fallbackHtml);
      expect(errorLog).toHaveBeenCalledTimes(1);
    });
  }

  // covers: AC-12, AC-14
  it("the catch-all serves the edition page, and never fetches for an internal request", async () => {
    fetchMock.mockResolvedValue(new Response(page));
    const context = (edition: string) => ({
      params: Promise.resolve({ edition, missing: ["nope"] }),
    });

    const response = await GET(request("/sa-en/nope"), context("sa-en"));
    expectNotFoundHeaders(response);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      `${origin}/sa-en/not-found`,
    );

    fetchMock.mockClear();
    const internal = await GET(
      request("/ar/not-found/x", { headers: { "x-fv-not-found": "1" } }),
      context("ar"),
    );
    expectNotFoundHeaders(internal);
    expect(await internal.text()).toBe(fallbackHtml);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("gives a timeout signal to the fetch", async () => {
    fetchMock.mockResolvedValue(new Response(page));
    await notFoundResponse(request("/fr"), null);
    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("fallbackHtml", () => {
  // covers: AC-14
  it("is a complete bilingual page that is not indexed", () => {
    expect(fallbackHtml).toContain('<html lang="ar" dir="rtl">');
    expect(fallbackHtml).toContain('<meta name="robots" content="noindex">');
    expect(fallbackHtml).toContain(
      "<title>الصفحة غير موجودة · Page not found</title>",
    );
    expect(fallbackHtml).toContain(
      '<span lang="en" dir="ltr">Page not found</span>',
    );
    expect(fallbackHtml).toContain('<a href="/ar" hreflang="ar">الرئيسية</a>');
    expect(fallbackHtml).toContain(
      '<a href="/en" hreflang="en" lang="en">English home</a>',
    );
  });
});
