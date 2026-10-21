import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  test,
  type APIResponse,
  type BrowserContext,
  type Locator,
  type Page,
} from "@playwright/test";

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

// A switch rewrites its href on pointerenter once hydrated, and the dev
// server hydrates slowly, so hover again until the href arrives.
async function hoverUntilHref(page: Page, link: Locator, href: string) {
  await expect(async () => {
    await page.mouse.move(0, 0);
    await link.hover();
    await expect(link).toHaveAttribute("href", href, { timeout: 500 });
  }).toPass();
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
  // covers: AC-5 (the exact lowercase typo, redirected in proxy.ts)
  for (const [from, to] of [
    ["/sa/en", "/sa-en"],
    ["/sa/en/services?x=1", "/sa-en/services?x=1"],
    ["/sa/en/x%2Fy", "/sa-en/x%2Fy"],
  ] as const) {
    test(`${from} goes to ${to} with a 308`, async ({ request }) => {
      const response = await request.get(from, noRedirect);
      expect(response.status()).toBe(308);
      expect(locationPath(response.headers().location)).toBe(to);
    });
  }

  test("POST /sa/en keeps its 308", async ({ request }) => {
    const response = await request.post("/sa/en", noRedirect);
    expect(response.status()).toBe(308);
    expect(locationPath(response.headers().location)).toBe("/sa-en");
  });

  test("/sa/en/ ends on /sa-en", async ({ request }) => {
    const response = await request.get("/sa/en/");
    expect(new URL(response.url()).pathname).toBe("/sa-en");
    expect(response.status()).toBe(200);
  });

  // covers: AC-5 (any other casing, or a near miss, is a 404)
  for (const path of [
    "/sa/EN",
    "/sa/En/x",
    "/SA/en",
    "/Sa/en/x",
    "/sa/enx",
    "/sa/%65n",
  ]) {
    test(`${path} is not redirected`, async ({ request }) => {
      const response = await request.get(path, noRedirect);
      expect(response.headers().location).toBeUndefined();
      if (isProd()) expect(response.status()).toBe(404);
    });
  }
});

// Spec 0003/0001. Status, lang, dir and the JavaScript off body are checked
// on a production build only (`npm run test:e2e:prod`): the dev server builds
// the 404 differently. Heading, links, title and axe run on both.
const isProd = () => test.info().config.metadata.prod === true;

const bilingualTitle = "الصفحة غير موجودة · Page not found";

// The title template adds the brand suffix from site settings (spec 0006, AC-3).
function withBrandSuffix(title: string): RegExp {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped} \\| \\S.*$`);
}

function expectNotFoundHeaders(response: APIResponse) {
  const headers = response.headers();
  expect(response.status()).toBe(404);
  expect(headers["content-type"]).toBe("text/html; charset=utf-8");
  expect(headers["cache-control"]).toBe("public, max-age=0, must-revalidate");
  for (const value of [
    "rsc",
    "next-router-state-tree",
    "next-router-prefetch",
  ]) {
    expect(headers.vary?.toLowerCase()).toContain(value);
  }
}

async function expectAxeClean(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

test.describe("unknown edition 404", () => {
  // covers: AC-2
  for (const path of [
    "/fr",
    "/AR",
    "/Sa",
    "/ye",
    "/fr/services",
    "/fr/about",
    "/fr/not-found",
  ]) {
    test(`${path} shows the bilingual not found page`, async ({
      page,
      request,
      browser,
    }) => {
      if (isProd()) {
        expectNotFoundHeaders(await request.get(path, noRedirect));

        const context = await browser.newContext({ javaScriptEnabled: false });
        const noScript = await context.newPage();
        await noScript.goto(path);
        const html = noScript.locator("html");
        await expect(html).toHaveAttribute("lang", "ar");
        await expect(html).toHaveAttribute("dir", "rtl");
        await expect(noScript.getByRole("heading", { level: 1 })).toContainText(
          "الصفحة غير موجودة",
        );
        await context.close();
      }

      await page.goto(path);
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toContainText("الصفحة غير موجودة");
      await expect(heading.locator('[lang="en"][dir="ltr"]')).toHaveText(
        "Page not found",
      );
      await expect(
        page.getByRole("link", { name: "الرئيسية" }),
      ).toHaveAttribute("href", "/ar");
      await expect(
        page.getByRole("link", { name: "English home" }),
      ).toHaveAttribute("href", "/en");
      await expect(page).toHaveTitle(withBrandSuffix(bilingualTitle));
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
      await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
      await expectAxeClean(page);
    });
  }

  // covers: AC-2 (closest case to an injection: the path is never echoed)
  test("an unknown segment is never echoed into the page", async ({
    request,
  }) => {
    const response = await request.get("/%3Cscript%3E", noRedirect);
    if (isProd()) expect(response.status()).toBe(404);
    const html = await response.text();
    expect(html).toContain("الصفحة غير موجودة");
    expect(html.toLowerCase()).not.toContain("%3cscript%3e");
    // Next's own bootstrap tags are plain <script>, so look for the escaped
    // form a reflected value would take.
    expect(html.toLowerCase()).not.toContain("&lt;script");
  });
});

const missingPaths = [
  {
    path: "/ar/nope",
    lang: "ar",
    dir: "rtl",
    title: "الصفحة غير موجودة",
    home: ["العودة إلى الرئيسية", "/ar"],
    other: ["English home", "/en"],
    language: ["English", "/en"],
    market: ["السعودية", "/sa"],
  },
  {
    path: "/sa-en/a/b",
    lang: "en",
    dir: "ltr",
    title: "Page not found",
    home: ["Back to home", "/sa-en"],
    other: ["الرئيسية بالعربية", "/sa"],
    language: ["العربية", "/sa"],
    market: ["Yemen", "/en"],
  },
  {
    path: "/sa/EN",
    lang: "ar",
    dir: "rtl",
    title: "الصفحة غير موجودة",
    home: ["العودة إلى الرئيسية", "/sa"],
    other: ["English home", "/sa-en"],
    language: ["English", "/sa-en"],
    market: ["اليمن", "/ar"],
  },
  {
    path: "/ar/a.png",
    lang: "ar",
    dir: "rtl",
    title: "الصفحة غير موجودة",
    home: ["العودة إلى الرئيسية", "/ar"],
    other: ["English home", "/en"],
    language: ["English", "/en"],
    market: ["السعودية", "/sa"],
  },
] as const;

test.describe("missing path 404", () => {
  // covers: AC-12
  for (const item of missingPaths) {
    test(`${item.path} shows that edition's not found page`, async ({
      page,
      request,
      browser,
    }) => {
      if (isProd()) {
        expectNotFoundHeaders(await request.get(item.path, noRedirect));

        const context = await browser.newContext({ javaScriptEnabled: false });
        const noScript = await context.newPage();
        await noScript.goto(item.path);
        const html = noScript.locator("html");
        await expect(html).toHaveAttribute("lang", item.lang);
        await expect(html).toHaveAttribute("dir", item.dir);
        await expect(noScript.getByRole("heading", { level: 1 })).toHaveText(
          item.title,
        );
        await expect(
          noScript.getByRole("link", { name: item.home[0], exact: true }),
        ).toHaveAttribute("href", item.home[1]);
        await context.close();
      }

      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });

      await page.goto(item.path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        item.title,
      );
      for (const [name, href] of [item.home, item.other]) {
        await expect(
          page.getByRole("main").getByRole("link", { name, exact: true }),
        ).toHaveAttribute("href", href);
      }
      // The footer switches find the missing alternate when they are about
      // to be used, and go to that edition's home (spec 0009, AC-8).
      const footer = page.getByRole("contentinfo");
      for (const [name, href] of [item.language, item.market]) {
        await hoverUntilHref(
          page,
          footer.getByRole("link", { name, exact: true }),
          href,
        );
      }
      await expect(page).toHaveTitle(withBrandSuffix(item.title));
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
      await expectAxeClean(page);
      // The address bar may stay or move to the reserved path (AC-12).
      const reserved = `/${item.path.split("/")[1]}/not-found`;
      expect([item.path, reserved]).toContain(new URL(page.url()).pathname);
      expect(errors.filter((text) => /hydrat/i.test(text))).toEqual([]);
    });
  }
});

test.describe("404 responses", () => {
  // covers: AC-14
  test("HEAD gets the same status and headers with no body", async ({
    request,
  }) => {
    test.skip(!isProd(), "production build only");
    for (const path of ["/fr", "/ar/nope"]) {
      const response = await request.head(path, noRedirect);
      expectNotFoundHeaders(response);
      expect((await response.body()).length).toBe(0);
    }
  });

  test("an RSC request to an unknown edition gets the HTML 404", async ({
    request,
  }) => {
    test.skip(!isProd(), "production build only");
    const response = await request.get("/fr", {
      ...noRedirect,
      headers: { RSC: "1" },
    });
    expectNotFoundHeaders(response);
    expect(await response.text()).toContain("<html");
  });

  test("the reserved pages are 404 unless the internal fetch asks", async ({
    request,
  }) => {
    test.skip(!isProd(), "production build only");
    const internal = { ...noRedirect, headers: { "x-fv-not-found": "1" } };
    for (const path of ["/ar/not-found", "/en/not-found/bilingual"]) {
      expectNotFoundHeaders(await request.get(path, noRedirect));
      expect((await request.get(path, internal)).status()).toBe(200);
    }
    expect((await request.get("/ar", internal)).status()).toBe(200);
  });

  // covers: AC-2
  test("valid editions and excluded paths are untouched", async ({
    request,
  }) => {
    for (const [path, lang, dir] of [
      ["/ar", "ar", "rtl"],
      ["/en", "en", "ltr"],
      ["/sa", "ar", "rtl"],
      ["/sa-en", "en", "ltr"],
    ] as const) {
      const response = await request.get(path, noRedirect);
      expect(response.status()).toBe(200);
      expect(await response.text()).toContain(
        `<html lang="${lang}" dir="${dir}"`,
      );
    }
    expect((await request.get("/favicon.ico", noRedirect)).status()).toBe(200);
    expect((await request.get("/api/revalidate", noRedirect)).status()).toBe(
      405,
    );
  });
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
    const language = page
      .getByRole("contentinfo")
      .getByRole("link", { name: "العربية" });
    await expect(language).toHaveAttribute("href", "/sa");
    await expect(language).toHaveAttribute("lang", "ar");
    await expect(language).toHaveAttribute("hreflang", "ar-SA");

    const market = page
      .getByRole("contentinfo")
      .getByRole("navigation", { name: "Site version" });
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
    const english = page
      .getByRole("contentinfo")
      .getByRole("link", { name: "English" });
    await hoverUntilHref(page, english, "/en?utm_source=wa#top");
    await english.click();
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
    const market = page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Saudi Arabia" });
    await hoverUntilHref(page, market, "/sa-en?x=1");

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

test.describe("switch details", () => {
  // covers: AC-7 (market names in the page language)
  test("on /ar the market switch is in Arabic and links to /sa", async ({
    page,
  }) => {
    await page.goto("/ar");
    const market = page
      .getByRole("contentinfo")
      .getByRole("navigation", { name: "نسخة الموقع" });
    await expect(market.getByText("اليمن")).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(
      market.getByRole("link", { name: "السعودية" }),
    ).toHaveAttribute("href", "/sa");
    const language = page
      .getByRole("contentinfo")
      .getByRole("link", { name: "English" });
    await expect(language).toHaveAttribute("lang", "en");
    await expect(language).toHaveAttribute("hreflang", "en");
  });

  // covers: AC-7 (the check also runs on focus, so keyboard users get it)
  test("focusing the market link prepares the same page link", async ({
    page,
  }) => {
    await page.goto("/sa?x=1");
    const market = page
      .getByRole("contentinfo")
      .getByRole("link", { name: "اليمن" });
    await expect(async () => {
      await market.blur();
      await market.focus();
      await expect(market).toHaveAttribute("href", "/ar?x=1", {
        timeout: 500,
      });
    }).toPass();
  });

  // covers: AC-8
  test("a middle click remembers the edition for a year on the whole site", async ({
    page,
    context,
  }) => {
    await page.goto("/en");
    const market = page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Saudi Arabia" });
    await hoverUntilHref(page, market, "/sa-en");
    const opened = context.waitForEvent("page");
    await market.click({ button: "middle" });
    await (await opened).close();

    const cookie = await editionCookie(context);
    expect(cookie?.value).toBe("sa-en");
    expect(cookie?.path).toBe("/");
    expect(cookie?.secure).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");
    const year = 60 * 60 * 24 * 365;
    expect(cookie?.expires ?? 0).toBeGreaterThan(Date.now() / 1000 + year - 60);
  });

  // covers: AC-8 (only the proxy on / reads the cookie)
  test("pages ignore the remembered edition", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "fv_edition", value: "sa", url: baseURL ?? "" },
    ]);
    await page.goto("/en");
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page
        .getByRole("contentinfo")
        .getByRole("navigation", { name: "Site version" })
        .getByText("Yemen"),
    ).toHaveAttribute("aria-current", "true");
  });

  // covers: AC-6, AC-7
  test("without JavaScript the switches are plain links to the target edition", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
    });
    const page = await context.newPage();
    await page.goto("/sa-en");
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: "العربية" }),
    ).toHaveAttribute("href", "/sa");
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: "Yemen" }),
    ).toHaveAttribute("href", "/en");
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "العربية" })
      .click();
    await expect(page).toHaveURL(/\/sa$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await context.close();
  });
});
