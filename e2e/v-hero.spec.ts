import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Spec 0022: the landmark hero on the home page. Everyone gets the finished
// picture and the text in the server HTML; only the full motion level adds
// the live scene, as its own chunk after load and idle.

const wcag = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const editions = [
  { edition: "en", world: "yemen", dir: "ltr", pause: "Pause the scene" },
  { edition: "ar", world: "yemen", dir: "rtl", pause: "إيقاف حركة المشهد" },
  { edition: "sa-en", world: "saudi", dir: "ltr", pause: "Pause the scene" },
  { edition: "sa", world: "saudi", dir: "rtl", pause: "إيقاف حركة المشهد" },
] as const;

const hero = (page: Page) => page.locator("[data-landmark-hero]");
const canvas = (page: Page) => hero(page).locator("canvas");

/** Every script response that holds the live scene (its shader source). */
function recordSceneScripts(page: Page): string[] {
  const urls: string[] = [];
  page.on("response", async (response) => {
    if (response.request().resourceType() !== "script") return;
    const body = await response.text().catch(() => "");
    if (body.includes("uSunVP")) urls.push(response.url());
  });
  return urls;
}

function recordPictures(page: Page): string[] {
  const names: string[] = [];
  page.on("request", (request) => {
    const name = /\/art\/hero\/([\w-]+)\.webp/.exec(request.url())?.[1];
    if (name) names.push(name);
  });
  return names;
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
    Boolean(
      document
        .createElement("canvas")
        .getContext("webgl2", { failIfMajorPerformanceCaveat: true }),
    ),
  );

for (const { edition, world, dir, pause } of editions) {
  test.describe(`landmark hero on /${edition}`, () => {
    // covers: AC-2, AC-3
    test("the server HTML holds the picture and the headline, never a canvas", async ({
      request,
    }) => {
      const html = await (await request.get(`/${edition}`)).text();
      expect(html).toContain(`/art/hero/${world}-dark-${dir}.webp`);
      expect(html).toMatch(/<h1/);
      expect(html).not.toMatch(/<canvas/);
    });

    // covers: AC-2, AC-3
    test("light downloads one picture and no scene code", async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: "fv_motion", value: "light", url: baseURL ?? "" },
      ]);
      const scene = recordSceneScripts(page);
      const pictures = recordPictures(page);
      await page.goto(`/${edition}`);
      await settle(page);
      await expect(canvas(page)).toHaveCount(0);
      expect(scene).toEqual([]);
      const isWide = await page.evaluate(
        () => matchMedia("(min-aspect-ratio: 115/100)").matches,
      );
      expect(pictures).toEqual([`${world}-dark-${isWide ? dir : "phone"}`]);
    });

    // covers: AC-3
    test("still (reduced motion) downloads no scene code", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const scene = recordSceneScripts(page);
      await page.goto(`/${edition}`);
      await settle(page);
      await expect(page.locator("html")).toHaveAttribute(
        "data-motion",
        "still",
      );
      await expect(canvas(page)).toHaveCount(0);
      expect(scene).toEqual([]);
    });

    // covers: AC-3, AC-8
    test("full brings the scene alive, with six places and a pause button", async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: "fv_motion", value: "full", url: baseURL ?? "" },
      ]);
      await page.goto(`/${edition}`);
      test.skip(!(await hasWebGL2(page)), "No graphics chip for WebGL2 here.");
      await expect(canvas(page)).toHaveAttribute("data-scene", "live", {
        timeout: 20_000,
      });
      await expect(canvas(page)).toHaveAttribute("aria-hidden", "true");

      const places = hero(page).getByRole("group").getByRole("button");
      await expect(places).toHaveCount(6);
      await expect(places.first()).toHaveCSS("opacity", "0");
      await places.first().focus();
      await expect(places.first()).toHaveCSS("opacity", "1");
      await expect(
        hero(page).getByRole("button", { name: pause }),
      ).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(wcag)
        .include("[data-landmark-hero]")
        .analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
    });
  });
}

// covers: AC-7
test("focus on hero text that has faded brings it back into view", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: "fv_motion", value: "full", url: baseURL ?? "" },
  ]);
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto("/en");
  await settle(page);
  await page.evaluate(() => scrollTo({ top: 700, behavior: "instant" }));
  await expect(hero(page)).toHaveAttribute("data-inside", "");
  await hero(page).getByRole("link").first().focus();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});
