import { expect, test, type BrowserContext } from "@playwright/test";

// Spec 0003: redirects, alternates, switches and 404 status across the four
// editions. Runs against the dev server; run `npm run seed` first.

const noRedirect = { maxRedirects: 0 } as const;

function locationPath(location: string | undefined): string {
  const url = new URL(location ?? "", "http://localhost");
  return url.pathname + url.search;
}

async function editionCookie(context: BrowserContext) {
  return (await context.cookies()).find((item) => item.name === "fv_edition");
}

test.describe("the bare domain", () => {
  // covers: AC-4
  for (const [header, target] of [
    ["en-US,en;q=0.9", "/en"],
    ["fr,ar;q=0.5", "/ar"],
    ["fr", "/ar"],
    ["en;q=0,ar", "/ar"],
    ["ar-SA;q=0.8,en;q=0.8", "/ar"],
  ] as const) {
    test(`Accept-Language "${header}" goes to ${target}`, async ({
      request,
    }) => {
      const response = await request.get("/", {
        ...noRedirect,
        headers: { "accept-language": header },
      });
      expect(response.status()).toBe(307);
      expect(locationPath(response.headers().location)).toBe(target);
    });
  }

  test("keeps the query string and sets no-store and Vary", async ({
    request,
  }) => {
    const response = await request.get("/?utm_source=wa", noRedirect);
    expect(response.status()).toBe(307);
    const headers = response.headers();
    expect(locationPath(headers.location)).toBe("/ar?utm_source=wa");
    expect(headers["cache-control"]).toBe("private, no-store");
    expect(headers.vary).toBe("Accept-Language, Cookie");
  });

  test("a remembered edition wins over the browser language", async ({
    request,
  }) => {
    const response = await request.get("/", {
      ...noRedirect,
      headers: { cookie: "fv_edition=sa", "accept-language": "en" },
    });
    expect(locationPath(response.headers().location)).toBe("/sa");
  });

  test("an invalid cookie is ignored, never echoed", async ({ request }) => {
    const response = await request.get("/", {
      ...noRedirect,
      headers: { cookie: "fv_edition=//evil.com", "accept-language": "en" },
    });
    expect(locationPath(response.headers().location)).toBe("/en");
  });
});

test.describe("redirects and 404 status", () => {
  // covers: AC-5
  for (const [from, to] of [
    ["/sa/en", "/sa-en"],
    ["/sa/en/services?x=1", "/sa-en/services?x=1"],
  ] as const) {
    test(`${from} goes to ${to} with a 308`, async ({ request }) => {
      const response = await request.get(from, noRedirect);
      expect(response.status()).toBe(308);
      expect(locationPath(response.headers().location)).toBe(to);
    });
  }

  // covers: AC-2, AC-5 (status only; the 404 page body waits on a decision)
  for (const path of ["/fr", "/AR", "/ye", "/sa/EN", "/ar/nope"]) {
    test(`${path} is a 404`, async ({ request }) => {
      const response = await request.get(path, noRedirect);
      expect(response.status()).toBe(404);
      expect(await response.text()).not.toContain("12+ projects");
    });
  }
});

test.describe("alternates", () => {
  // covers: AC-9
  test("the home page links all four editions plus x-default", async ({
    request,
  }) => {
    const html = await (await request.get("/sa-en")).text();
    expect(html).toMatch(
      /<link rel="canonical" href="https?:\/\/[^"]+\/sa-en"\/>/,
    );
    for (const [code, path] of [
      ["ar", "/ar"],
      ["en", "/en"],
      ["ar-SA", "/sa"],
      ["en-SA", "/sa-en"],
    ]) {
      expect(html).toMatch(
        new RegExp(`hrefLang="${code}" href="https?://[^"]+${path}"`),
      );
    }
    expect(html).toMatch(/hrefLang="x-default" href="https?:\/\/[^"/]+\/?"/);
    expect(html).toContain('<meta property="og:locale" content="en_SA"/>');
  });
});

test.describe("switches", () => {
  // covers: AC-6, AC-7
  test("on /sa-en the language link is /sa and the market link is /en", async ({
    page,
  }) => {
    await page.goto("/sa-en");
    const language = page.getByRole("link", { name: "العربية" });
    await expect(language).toHaveAttribute("href", "/sa");
    await expect(language).toHaveAttribute("lang", "ar");
    await expect(language).toHaveAttribute("hreflang", "ar-SA");

    const market = page.getByRole("navigation", { name: "Site version" });
    await expect(market.getByText("Saudi Arabia")).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(market.getByRole("link", { name: "Yemen" })).toHaveAttribute(
      "href",
      "/en",
    );
  });

  // covers: AC-6, AC-8
  test("the language switch keeps the query and hash and remembers the edition", async ({
    page,
    context,
  }) => {
    await page.goto("/ar?utm_source=wa#top");
    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\?utm_source=wa#top$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    const cookie = await editionCookie(context);
    expect(cookie?.value).toBe("en");
    expect(cookie?.sameSite).toBe("Lax");
  });

  // covers: AC-7, AC-8
  test("the market link goes home when the page has no version there", async ({
    page,
    context,
  }) => {
    // No detail page exists yet, so the query string tells the two branches
    // apart: the same page link keeps it, the home fallback drops it.
    await page.goto("/en?x=1");
    await expect(page.locator('link[hreflang="en-SA"]')).toHaveCount(1);
    const market = page.getByRole("link", { name: "Saudi Arabia" });
    await market.hover();
    await expect(market).toHaveAttribute("href", "/sa-en?x=1");

    // Stand in for a Yemen only page: drop the Saudi alternates.
    await page.evaluate(() => {
      for (const link of document.querySelectorAll('link[hreflang$="-SA"]')) {
        link.remove();
      }
    });
    await market.click();
    await expect(page).toHaveURL(/\/sa-en$/);
    expect((await editionCookie(context))?.value).toBe("sa-en");
  });
});
