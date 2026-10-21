import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type APIRequestContext } from "@playwright/test";

import { editionKeys, type Edition } from "../src/lib/i18n/editions";

// Spec 0010: published content is in the visible HTML, the shell stays
// inside its byte budget, and draft mode still works. Production build only
// (`npm run test:e2e:prod`): the dev server streams differently and never
// shows an outlined page body. Run `npm run seed` first.

const isProd = () => test.info().config.metadata.prod === true;

const budget = { beforeMain: 24 * 1024, shell: 40 * 1024 } as const;

interface Route {
  name: string;
  url: (edition: Edition, request: APIRequestContext) => Promise<string>;
  status: number;
  h1: boolean;
  /** A known gap, owed to a decision; the row stays in the table. */
  fixme?: string;
}

// The first service URL the sitemap lists for an edition, so the table
// needs no Sanity credentials.
async function firstService(
  edition: Edition,
  request: APIRequestContext,
): Promise<string> {
  const xml = await (await request.get("/sitemap.xml")).text();
  const service = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, loc = ""]) => new URL(loc).pathname)
    .find((path) => path.startsWith(`/${edition}/services/`));
  if (!service)
    throw new Error(`The sitemap lists no service for /${edition}.`);
  return service;
}

// Each later page feature (11 to 20) adds its row when it ships.
const routes: Route[] = [
  {
    name: "home",
    url: async (edition) => `/${edition}`,
    status: 200,
    h1: true,
  },
  { name: "one service", url: firstService, status: 200, h1: true },
  {
    name: "not found body",
    url: async (edition) => `/${edition}/services/__missing__`,
    status: 404,
    h1: true,
    // Next 16.4 answers an on demand notFound() with an empty error shell;
    // the not found body only arrives in the RSC payload. Owed to /architect.
    fixme:
      "a detail page data miss sends an empty HTML body (decision owed, spec 0010)",
  },
];

const bytes = (html: string) => Buffer.byteLength(html, "utf8");

/** Each outlined segment: from `<div hidden id="S:n">` to the next one, `<script` or `</body>`. */
function outlinedSegments(html: string): string[] {
  return [...html.matchAll(/<div hidden id="S:\d+">/g)].map((match) => {
    const rest = html.slice((match.index ?? 0) + match[0].length);
    const ends = ['<div hidden id="S:', "<script", "</body>"]
      .map((marker) => rest.indexOf(marker))
      .filter((index) => index >= 0);
    return rest.slice(0, Math.min(rest.length, ...ends));
  });
}

// The switch fallbacks (R-4) are a lone <a>; they may be outlined.
const onlyALink = (segment: string) =>
  /^\s*<a\b[\s\S]*<\/a>\s*$/.test(segment) &&
  (segment.match(/<[a-z][a-z0-9-]*\b/gi) ?? []).every((tag) =>
    /^<(a|span|bdi|svg|path)$/i.test(tag),
  );

/** R-5: the body before `<main`, scripts removed, and the shell's header plus footer. */
function shellSizes(html: string) {
  const body = html.slice(html.indexOf("<body"));
  const mainAt = body.indexOf("<main");
  const beforeMain = body
    .slice(0, mainAt < 0 ? body.length : mainAt)
    .replace(/<script\b[\s\S]*?<\/script>/gi, "");
  const header = html.match(/<header\b[\s\S]*?<\/header>/i)?.[0] ?? "";
  const footers = html.match(/<footer\b[\s\S]*?<\/footer>/gi) ?? [];
  const footer = footers.at(-1) ?? "";
  return {
    beforeMain: bytes(beforeMain),
    shell: bytes(header) + bytes(footer),
  };
}

test.describe("published first render", () => {
  test.beforeEach(() => {
    test.skip(!isProd(), "production build only");
    test.skip(
      test.info().project.name !== "desktop",
      "raw HTML checks, desktop only",
    );
  });

  for (const edition of editionKeys) {
    for (const route of routes) {
      // covers: R-1, R-4, R-5 (spec 0010)
      test(`/${edition} ${route.name}: content is inline and the shell is in budget`, async ({
        request,
        browser,
      }) => {
        test.fixme(route.fixme !== undefined, route.fixme);
        const url = await route.url(edition, request);
        const response = await request.get(url, {
          maxRedirects: 0,
          headers: { accept: "text/html" },
        });
        expect(response.status(), url).toBe(route.status);
        const html = await response.text();

        // 1. Nothing a visitor needs is hidden in an outlined segment.
        const hidden = outlinedSegments(html).filter(
          (segment) =>
            !onlyALink(segment) && /<(main|h1|h2|h3|p)\b/.test(segment),
        );
        expect(hidden, `${url}: content in an outlined segment`).toEqual([]);

        // 2. The page reads with JavaScript off.
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        const visit = await page.goto(url);
        expect(visit?.status(), url).toBe(route.status);
        await expect(page.locator("main")).toBeVisible();
        if (route.h1) {
          await expect(page.locator("main h1")).toBeVisible();
          await expect(page.locator("main h1")).not.toHaveText(/^\s*$/);
        }
        await context.close();

        // 3. The shell budget, in UTF-8 bytes.
        const sizes = shellSizes(html);
        test.info().annotations.push({
          type: "R-5",
          description: `${url}: before <main> ${sizes.beforeMain} B, header + footer ${sizes.shell} B`,
        });
        expect(
          sizes.beforeMain,
          `${url}: ${sizes.beforeMain} B before <main>, budget ${budget.beforeMain} B`,
        ).toBeLessThanOrEqual(budget.beforeMain);
        expect(
          sizes.shell,
          `${url}: ${sizes.shell} B of header + footer, budget ${budget.shell} B`,
        ).toBeLessThanOrEqual(budget.shell);
      });
    }
  }
});

// The same cookie the draft mode enable route sets once Presentation has
// validated its secret. The secret needs a write token, which the app never
// holds, so the test reads the build's preview id instead.
function bypassCookie() {
  const manifest = JSON.parse(
    readFileSync(join(process.cwd(), ".next/prerender-manifest.json"), "utf8"),
  ) as { preview: { previewModeId: string } };
  return manifest.preview.previewModeId;
}

// Draft reads are stega encoded, so their text carries invisible marks.
const stega = /[\u200B-\u200D\u2060\uFEFF]/;

test.describe("draft mode", () => {
  test.beforeEach(() => {
    test.skip(!isProd(), "production build only");
    test.skip(test.info().project.name !== "desktop", "desktop only");
  });

  // covers: R-7 (spec 0010)
  test("home and a service render the draft body, with Live and Visual Editing", async ({
    page,
    context,
    request,
    baseURL,
  }) => {
    const service = await firstService("en", request);
    await context.addCookies([
      { name: "__prerender_bypass", value: bypassCookie(), url: baseURL ?? "" },
    ]);

    for (const url of ["/en", service]) {
      const response = await page.goto(url);
      expect(response?.status(), url).toBe(200);
      const h1 = page.locator("main h1");
      await expect(h1).toBeVisible();
      await expect(h1).toHaveText(stega);
      await expect(page.locator("sanity-visual-editing")).toBeAttached();
    }

    // A client side link from the header still lands on the draft body.
    await page.locator("header").getByRole("link").first().click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("main h1")).toHaveText(stega);
  });
});
