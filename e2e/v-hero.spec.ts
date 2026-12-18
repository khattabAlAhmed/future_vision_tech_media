import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Spec 0012: the 3D V hero on the design preview page. Everyone gets the
// poster and the flat V in the server HTML; only the full motion level adds
// the canvas, as its own chunk after load and idle.

const isProd = () => test.info().config.metadata.prod === true;

const wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const editions = [
  {
    edition: "en",
    title: "Built to work. Made to be seen.",
    group: "Motion",
    light: "Light",
  },
  {
    edition: "ar",
    title: "نصنع ما يُبنى… وما يُرى",
    group: "الحركة",
    light: "خفيفة",
  },
] as const;

const hero = (page: Page) => page.locator("#hero");
const canvas = (page: Page) => hero(page).locator("canvas");
const flatV = (page: Page) =>
  hero(page).locator('svg[data-logo-part="facets"]');

/** Every script response that holds the 3D scene (its shader source). */
function recordSceneScripts(page: Page): string[] {
  const urls: string[] = [];
  page.on("response", async (response) => {
    if (response.request().resourceType() !== "script") return;
    const body = await response.text().catch(() => "");
    if (body.includes("uViewProjection")) urls.push(response.url());
  });
  return urls;
}

async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.evaluate(
    () => new Promise((done) => requestIdleCallback(() => done(null))),
  );
  await page.waitForTimeout(800);
}

const hasWebGL2 = (page: Page) =>
  page.evaluate(() =>
    Boolean(document.createElement("canvas").getContext("webgl2")),
  );

test.describe("V hero", () => {
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

  for (const { edition, title, group, light } of editions) {
    test.describe(`/${edition}`, () => {
      // covers: AC-3, AC-4
      test("the server HTML holds the hero text and the flat V, never a canvas", async ({
        request,
      }) => {
        const html = await (await request.get(`/${edition}/design`)).text();
        expect(html).toContain(title);
        expect(html).toContain('data-logo-part="facets"');
        expect(html).toContain('data-logo-part="eye"');
        expect(html).not.toMatch(/<canvas/);
      });

      // covers: AC-2, AC-7
      test("light downloads no 3D code and keeps the flat V", async ({
        page,
        context,
        baseURL,
      }) => {
        await context.addCookies([
          { name: "fv_motion", value: "light", url: baseURL ?? "" },
        ]);
        const scene = recordSceneScripts(page);
        await page.goto(`/${edition}/design`);
        await settle(page);
        await expect(canvas(page)).toHaveCount(0);
        await expect(flatV(page)).toBeVisible();
        expect(scene).toEqual([]);
      });

      // covers: AC-2
      test("still (reduced motion) downloads no 3D code", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        const scene = recordSceneScripts(page);
        await page.goto(`/${edition}/design`);
        await settle(page);
        await expect(page.locator("html")).toHaveAttribute(
          "data-motion",
          "still",
        );
        await expect(canvas(page)).toHaveCount(0);
        expect(scene).toEqual([]);
      });

      // covers: AC-9
      for (const level of ["full", "light"] as const) {
        test(`axe finds nothing in the hero at ${level}`, async ({
          page,
          context,
          baseURL,
        }) => {
          await context.addCookies([
            { name: "fv_motion", value: level, url: baseURL ?? "" },
          ]);
          await page.goto(`/${edition}/design`);
          await hero(page).scrollIntoViewIfNeeded();
          await settle(page);
          const results = await new AxeBuilder({ page })
            .withTags(wcag)
            .include("#hero")
            .analyze();
          expect(results.violations.map((violation) => violation.id)).toEqual(
            [],
          );
        });
      }

      // covers: AC-1, AC-5, AC-6, AC-8
      test("full assembles the 3D V over the flat one, and leaving full removes it", async ({
        page,
        context,
        baseURL,
      }) => {
        await context.addCookies([
          { name: "fv_motion", value: "full", url: baseURL ?? "" },
        ]);
        const scene = recordSceneScripts(page);
        await page.goto(`/${edition}/design`);
        test.skip(!(await hasWebGL2(page)), "This browser has no WebGL2.");
        await hero(page).scrollIntoViewIfNeeded();

        await expect(canvas(page)).toHaveAttribute("data-v3d", "live", {
          timeout: 15_000,
        });
        await expect(canvas(page)).toHaveAttribute("aria-hidden", "true");
        await expect(canvas(page)).toHaveCSS("pointer-events", "none");
        expect(scene).toHaveLength(1);
        // The flat V hands over once the facets have landed.
        await expect(flatV(page)).toHaveCSS("opacity", "0", { timeout: 5_000 });

        // The canvas fills the V layer exactly, and the text stays on top.
        const layer = await canvas(page).evaluate((node) => {
          const own = node.getBoundingClientRect();
          const box = node.parentElement?.getBoundingClientRect();
          return {
            width: Math.abs(own.width - (box?.width ?? 0)),
            height: Math.abs(own.height - (box?.height ?? 0)),
          };
        });
        expect(layer.width).toBeLessThan(1);
        expect(layer.height).toBeLessThan(1);
        await expect(
          hero(page).getByRole("heading", { name: title }),
        ).toBeVisible();

        await page
          .locator("#motion")
          .getByRole("radiogroup", { name: group })
          .locator("label")
          .filter({ hasText: light })
          .click();
        await expect(canvas(page)).toHaveCount(0);
        await expect(flatV(page)).toHaveCSS("opacity", "1");
      });
    });
  }
});
