import { expect, test, type APIRequestContext } from "@playwright/test";

import { editionKeys, editions, isEdition } from "../src/lib/i18n/editions";

// Spec 0006, AC-4, AC-13, AC-16. The production checks run on a build made
// as Vercel Production (`npm run test:e2e:prod`); the noindex checks run on
// the dev server (`npm run test:e2e`). Run `npm run seed` first. These are
// HTTP checks with no browser, so they run in the desktop project only.

const isProd = () => test.info().config.metadata.prod === true;
const noRedirect = { maxRedirects: 0 } as const;

test.beforeEach(() => {
  test.skip(
    test.info().project.name !== "desktop",
    "HTTP checks, desktop only",
  );
});

/** The path of an absolute URL, so the sitemap's origin never matters. */
function pathOf(url: string): string {
  return new URL(url, "http://localhost").pathname;
}

function decode(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function attr(tag: string, name: string): string | undefined {
  const match = new RegExp(`${name}="([^"]*)"`).exec(tag);
  return match?.[1] === undefined ? undefined : decode(match[1]);
}

function metaContent(html: string, key: "name" | "property", value: string) {
  const tag = html.match(new RegExp(`<meta[^>]*${key}="${value}"[^>]*>`))?.[0];
  return tag ? attr(tag, "content") : undefined;
}

interface SitemapEntry {
  loc: string;
  alternates: Record<string, string>;
}

async function readSitemap(
  request: APIRequestContext,
): Promise<SitemapEntry[]> {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const xml = await response.text();
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, body = ""]) => ({
    loc: /<loc>([^<]+)<\/loc>/.exec(body)?.[1] ?? "",
    alternates: Object.fromEntries(
      [...body.matchAll(/<xhtml:link[^>]*>/g)].map(([tag]) => [
        attr(tag, "hreflang") ?? "",
        pathOf(attr(tag, "href") ?? ""),
      ]),
    ),
  }));
}

test.describe("sitemap walk", () => {
  // covers: AC-16, AC-1, AC-2, AC-6, AC-8
  test("every sitemap URL carries the full SEO contract", async ({
    request,
  }) => {
    test.skip(!isProd(), "production build only");
    test.setTimeout(120_000);
    const entries = await readSitemap(request);
    expect(entries.map((entry) => pathOf(entry.loc))).toEqual(
      expect.arrayContaining(["/ar", "/en", "/sa", "/sa-en"]),
    );

    for (const entry of entries) {
      const path = pathOf(entry.loc);
      const edition = path.split("/")[1];
      expect(isEdition(edition), path).toBe(true);
      if (!isEdition(edition)) continue;

      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()["x-robots-tag"], path).toBeUndefined();
      const html = await response.text();

      expect(/<html[^>]*lang="([^"]+)"/.exec(html)?.[1], path).toBe(
        editions[edition].locale,
      );
      const brandShort = metaContent(html, "property", "og:site_name") ?? "";
      expect(brandShort, path).not.toBe("");
      const title = decode(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "");
      expect(title.endsWith(` | ${brandShort}`), `${path}: ${title}`).toBe(
        true,
      );
      expect(
        metaContent(html, "name", "description")?.trim(),
        path,
      ).toBeTruthy();
      expect(html, path).not.toMatch(/<meta[^>]*name="robots"[^>]*noindex/);

      const canonical = attr(
        html.match(/<link[^>]*rel="canonical"[^>]*>/)?.[0] ?? "",
        "href",
      );
      expect(pathOf(canonical ?? ""), path).toBe(path);
      const hreflang = Object.fromEntries(
        [
          ...html.matchAll(
            /<link[^>]*rel="alternate"[^>]*hrefLang="[^"]*"[^>]*>/g,
          ),
        ].map(([tag]) => [
          attr(tag, "hrefLang") ?? "",
          pathOf(attr(tag, "href") ?? ""),
        ]),
      );
      expect(hreflang, path).toEqual(entry.alternates);

      const image = metaContent(html, "property", "og:image") ?? "";
      expect(image, path).toMatch(/^https:\/\/cdn\.sanity\.io\//);
      const imageResponse = await request.get(image);
      expect(imageResponse.status(), image).toBe(200);
      expect(imageResponse.headers()["content-type"], image).toBe("image/jpeg");
      expect((await imageResponse.body()).byteLength, image).toBeLessThan(
        300_000,
      );

      const scripts = [
        ...html.matchAll(
          /<script type="application\/ld\+json">([^<]*)<\/script>/g,
        ),
      ].map(([, json = ""]) => JSON.parse(json) as { "@context"?: string });
      expect(scripts.length, path).toBeGreaterThan(0);
      for (const data of scripts) {
        expect(data["@context"], path).toBe("https://schema.org");
      }
    }
  });
});

test.describe("robots and llms.txt", () => {
  // covers: AC-16, AC-5
  test("Production robots.txt welcomes every crawler and lists the sitemap", async ({
    request,
  }) => {
    test.skip(!isProd(), "production build only");
    const text = await (await request.get("/robots.txt")).text();
    expect(text).toMatch(
      /^User-Agent: \*\nAllow: \/\nAllow: \/api\/share\/\nDisallow: \/studio\nDisallow: \/api\/\n\nSitemap: \S+\/sitemap\.xml\n?$/,
    );
  });

  // covers: AC-16, AC-11
  test("every same site link in llms.txt answers 200", async ({ request }) => {
    test.skip(!isProd(), "production build only");
    const response = await request.get("/llms.txt");
    expect(response.headers()["content-type"]).toBe(
      "text/plain; charset=utf-8",
    );
    const text = await response.text();
    const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(
      ([, href = ""]) => href,
    );
    expect(links.length).toBeGreaterThan(5);
    for (const href of links) {
      if (href.startsWith("mailto:")) {
        expect(href).toMatch(/^mailto:[^@\s]+@[^@\s]+$/);
      } else if (href.startsWith("tel:")) {
        expect(href).toMatch(/^tel:\+[1-9]\d{7,14}$/);
      } else if (href.startsWith("https://wa.me/")) {
        expect(href).toMatch(/^https:\/\/wa\.me\/[1-9]\d{7,14}$/);
      } else {
        expect(href).toMatch(/^https?:\/\//);
        const status = (await request.get(pathOf(href), noRedirect)).status();
        expect(status, href).toBe(200);
      }
    }
  });
});

test.describe("seeded redirects", () => {
  // covers: AC-16, AC-13
  for (const edition of editionKeys) {
    test(`/${edition}/old-home answers 308 to /${edition}`, async ({
      request,
    }) => {
      test.skip(!isProd(), "production build only");
      const response = await request.get(`/${edition}/old-home`, noRedirect);
      expect(response.status()).toBe(308);
      expect(pathOf(response.headers().location ?? "")).toBe(`/${edition}`);
    });
  }

  // covers: AC-16, AC-13
  test("/about-us answers 308 to /ar, and an unknown path still 404s", async ({
    request,
  }) => {
    test.skip(!isProd(), "production build only");
    const exact = await request.get("/about-us", noRedirect);
    expect(exact.status()).toBe(308);
    expect(pathOf(exact.headers().location ?? "")).toBe("/ar");
    expect((await request.get("/no-such-page", noRedirect)).status()).toBe(404);
    expect((await request.get("/en/no-such-page", noRedirect)).status()).toBe(
      404,
    );
  });
});

test.describe("outside Production", () => {
  // covers: AC-4
  test("pages carry noindex and every response the X-Robots-Tag header", async ({
    request,
  }) => {
    test.skip(isProd(), "dev server only");
    const page = await request.get("/ar");
    expect(page.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(await page.text()).toMatch(
      /<meta name="robots" content="noindex, nofollow"\/?>/,
    );
    for (const path of ["/sitemap.xml", "/llms.txt", "/api/redirects"]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()["x-robots-tag"], path).toBe(
        "noindex, nofollow",
      );
    }
  });

  // covers: AC-4
  test("robots.txt disallows everything and lists no sitemap", async ({
    request,
  }) => {
    test.skip(isProd(), "dev server only");
    const text = await (await request.get("/robots.txt")).text();
    expect(text.trim()).toBe("User-Agent: *\nDisallow: /");
  });
});
