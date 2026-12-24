import { expect, test, type APIRequestContext } from "@playwright/test";

// Spec 0020.4, AC-Y6 to AC-Y8: the app icons, the manifest, the art share
// images and the selection colour, from the real server.

interface Png {
  width: number;
  height: number;
}

function readPng(body: Buffer): Png {
  expect(body.toString("latin1", 1, 4)).toBe("PNG");
  return {
    width: body.readUInt32BE(16),
    height: body.readUInt32BE(20),
  };
}

async function fetchPng(request: APIRequestContext, url: string): Promise<Png> {
  // No redirect: the proxy must leave these routes alone.
  const response = await request.get(url, { maxRedirects: 0 });
  expect(response.status(), url).toBe(200);
  expect(response.headers()["content-type"], url).toBe("image/png");
  return readPng(await response.body());
}

test.describe("app icons", () => {
  // covers: AC-Y6
  test("every PNG icon has its real size", async ({ request }) => {
    for (const [url, side] of [
      ["/icon/192", 192],
      ["/icon/512", 512],
      ["/icon/maskable", 512],
      ["/apple-icon", 180],
    ] as const) {
      const { width, height } = await fetchPng(request, url);
      expect([width, height], url).toEqual([side, side]);
    }
  });

  // covers: AC-Y6
  test("icon.svg follows the colour scheme", async ({ request }) => {
    const response = await request.get("/icon.svg", { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/svg+xml");
    expect(await response.text()).toContain("prefers-color-scheme:dark");
  });

  // covers: AC-Y6
  test("favicon.ico holds 16, 32 and 48 px images", async ({ request }) => {
    const response = await request.get("/favicon.ico", { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/x-icon");
    const ico = await response.body();
    const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
      const offset = ico.readUInt32LE(6 + i * 16 + 12);
      const { width, height } = readPng(ico.subarray(offset));
      expect(width).toBe(height);
      return width;
    });
    expect(sizes).toEqual([16, 32, 48]);
  });

  // covers: AC-Y6
  test("the page links the manifest, and each icon in it loads", async ({
    page,
    request,
  }) => {
    await page.goto("/ar");
    const href = await page
      .locator('link[rel="manifest"]')
      .first()
      .getAttribute("href");
    expect(href).toBe("/manifest.webmanifest");
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);

    const response = await request.get("/manifest.webmanifest", {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain(
      "application/manifest+json",
    );
    const manifest = (await response.json()) as {
      name: string;
      short_name: string;
      icons: { src: string; sizes: string }[];
    };
    expect(manifest.name.trim()).not.toBe("");
    expect(manifest.name.startsWith(manifest.short_name)).toBe(true);
    expect(manifest.icons).toHaveLength(3);
    for (const { src, sizes } of manifest.icons) {
      const { width, height } = await fetchPng(request, src);
      expect(`${width}x${height}`, src).toBe(sizes);
    }
  });
});

test.describe("art share images", () => {
  for (const kind of ["default", "built", "seen"]) {
    // covers: AC-Y7
    test(`${kind} is a light 1200 by 630 image in both languages`, async ({
      request,
    }) => {
      const bodies: string[] = [];
      for (const locale of ["ar", "en"]) {
        const url = `/api/share/${kind}?l=${locale}&v=1`;
        const response = await request.get(url);
        if (kind === "default") {
          const png = await fetchPng(request, url);
          expect([png.width, png.height], url).toEqual([1200, 630]);
        } else {
          // The door emblems are rendered pictures, too heavy as a PNG
          // (spec 0021.1, AC-R14). A unit test reads their size.
          expect(response.headers()["content-type"], url).toBe("image/jpeg");
        }
        // WhatsApp drops heavy previews.
        expect((await response.body()).length, url).toBeLessThan(300_000);
        expect(response.headers()["cache-control"], url).toBe(
          "public, max-age=31536000, immutable",
        );
        bodies.push((await response.body()).toString("base64"));
      }
      expect(bodies[0]).not.toBe(bodies[1]);
    });
  }

  // covers: AC-Y7
  test("an unknown kind or language is a 404", async ({ request }) => {
    for (const url of [
      "/api/share/other?l=ar",
      "/api/share/built?l=fr",
      "/api/share/built",
    ]) {
      expect((await request.get(url)).status(), url).toBe(404);
    }
  });
});

// covers: AC-Y8
for (const theme of ["dark", "light"] as const) {
  test(`selected text takes the ${theme} tint and full ink`, async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "fv_theme", value: theme, url: baseURL ?? "" },
    ]);
    await page.goto("/en/contact");
    const style = await page
      .locator("main p")
      .first()
      .evaluate((node) => {
        const selected = getComputedStyle(node, "::selection");
        const ink = getComputedStyle(document.body).color;
        return {
          background: selected.backgroundColor,
          color: selected.color,
          ink,
        };
      });
    expect(style.color).toBe(style.ink);
    // 35% turquoise on dark, 20% teal on light.
    expect(style.background).toMatch(theme === "dark" ? /0\.35\)$/ : /0\.2\)$/);
  });
}
