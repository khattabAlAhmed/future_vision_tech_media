import { expect, test, type Page } from "@playwright/test";

const isProd = () => test.info().config.metadata.prod === true;

// Spec 0007, AC-1 to AC-4: every Sanity image goes through the Sanity CDN
// loader, blurs in from the lqip preview, and has the same markup at every
// motion level. Runs against the seed (`npm run seed`).

const allowedWidths = [
  64, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 2560,
];

const sanityImages = (page: Page) =>
  page.locator('img[src^="https://cdn.sanity.io/images/"]');

function recordImageRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "image") urls.push(request.url());
  });
  return urls;
}

async function setChoice(page: Page, choice: "full" | "light") {
  await page
    .context()
    .addCookies([
      { name: "fv_motion", value: choice, url: "http://localhost:3000" },
    ]);
}

for (const edition of ["ar", "en", "sa", "sa-en"]) {
  test.describe(`/${edition} images`, () => {
    // covers: AC-1, AC-2
    test("every Sanity image is sized by the Sanity CDN, never /_next/image", async ({
      page,
    }) => {
      test.skip(isProd(), "The preview page is a 404 on Production.");
      const requests = recordImageRequests(page);
      await page.goto(`/${edition}/design`);
      const images = sanityImages(page);
      await expect(images.first()).toBeAttached();
      expect(await images.count()).toBeGreaterThanOrEqual(4);

      for (const image of await images.all()) {
        const src = (await image.getAttribute("src")) ?? "";
        const srcset = (await image.getAttribute("srcset")) ?? "";
        expect(src).toContain("auto=format");
        expect(src).toContain("q=75");
        expect(await image.getAttribute("sizes")).toBeTruthy();
        for (const candidate of srcset.split(", ")) {
          const [url = "", descriptor = ""] = candidate.split(" ");
          expect(url).toMatch(/^https:\/\/cdn\.sanity\.io\/images\//);
          expect(url).toContain("auto=format");
          expect(url).toContain("q=75");
          expect(allowedWidths).toContain(Number(descriptor.replace("w", "")));
          const query = new URL(url).searchParams;
          // Never wider than the 2400 pixel seed asset.
          expect(Number(query.get("w"))).toBeLessThanOrEqual(2400);
        }
      }
      await page.waitForLoadState("load");
      expect(requests.filter((url) => url.includes("/_next/image"))).toEqual(
        [],
      );
    });

    // covers: AC-2, AC-3
    test("a decorative image has empty alt and a blurred preview", async ({
      page,
    }) => {
      test.skip(isProd(), "The preview page is a 404 on Production.");
      await page.goto(`/${edition}/design`);
      const image = page.locator("#media-images img").first();
      await expect(image).toHaveAttribute("alt", "");
      await expect(image).toHaveAttribute("loading", "lazy");
      const html = await (await page.request.get(`/${edition}/design`)).text();
      // The first Sanity image inside the section (the header logo comes
      // earlier in the page).
      const section = html.slice(html.indexOf('id="media-images"'));
      const tag =
        /<img[^>]*cdn\.sanity\.io\/images[^>]*>/.exec(section)?.[0] ?? "";
      expect(tag).toContain("data:image/svg+xml");
      expect(tag).toContain("data:image/jpeg;base64");
    });

    // covers: AC-2
    test("the home hero picture never competes with the headline", async ({
      page,
    }) => {
      await page.goto(`/${edition}`);
      const picture = page.locator("main img").first();
      await expect(picture).toHaveAttribute("loading", "lazy");
      await expect(picture).not.toHaveAttribute("fetchpriority", "high");
    });
  });
}

test.describe("images at every motion level", () => {
  const imageTags = (html: string) =>
    [...html.matchAll(/<img[^>]*cdn\.sanity\.io\/images[^>]*>/g)].map(
      (match) => match[0],
    );

  // covers: AC-4
  test("the server sends the same image markup whatever the level", async ({
    page,
  }) => {
    test.skip(isProd(), "The preview page is a 404 on Production.");
    const full = await page.request.get("/en/design", {
      headers: { cookie: "fv_motion=full" },
    });
    const light = await page.request.get("/en/design", {
      headers: { cookie: "fv_motion=light" },
    });
    const fullTags = imageTags(await full.text());
    expect(fullTags.length).toBeGreaterThan(0);
    expect(imageTags(await light.text())).toEqual(fullTags);
  });

  for (const level of ["full", "light", "still"] as const) {
    // covers: AC-4
    test(`at ${level}, no image is requested twice or swapped`, async ({
      page,
    }) => {
      test.skip(isProd(), "The preview page is a 404 on Production.");
      if (level === "still")
        await page.emulateMedia({ reducedMotion: "reduce" });
      else await setChoice(page, level);
      const requests = recordImageRequests(page);
      await page.goto("/en/design");
      const before = await page
        .locator("#media-images img")
        .evaluateAll((images) =>
          images.map((image) => [
            image.getAttribute("src"),
            image.getAttribute("srcset"),
          ]),
        );
      await page.locator("#media-images").scrollIntoViewIfNeeded();
      await page.waitForLoadState("load");
      await page.waitForTimeout(1500);
      const after = await page
        .locator("#media-images img")
        .evaluateAll((images) =>
          images.map((image) => [
            image.getAttribute("src"),
            image.getAttribute("srcset"),
          ]),
        );
      expect(after).toEqual(before);

      const sanity = requests.filter((url) =>
        url.startsWith("https://cdn.sanity.io/images/"),
      );
      expect(new Set(sanity).size).toBe(sanity.length);
    });
  }
});
