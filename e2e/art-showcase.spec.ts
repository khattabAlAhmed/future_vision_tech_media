import { expect, test, type Page } from "@playwright/test";

// Spec 0021, AC-11: the art showcase, on its own hidden page. Which pieces are
// there is checked by a unit test (art-showcase.test.ts); here the page's
// own parts are checked in a browser: the level switch, the pictures and
// the layout on a small phone.

const isProd = () => test.info().config.metadata.prod === true;

// covers: AC-11 (spec 0021), AC-13 (spec 0004)
test("is a 404 on a Production build and a hidden page elsewhere", async ({
  request,
}) => {
  const response = await request.get("/en/design/art");
  if (isProd()) {
    expect(response.status()).toBe(404);
    return;
  }
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/);
  expect(html).not.toContain('rel="alternate"');
  for (const list of ["/sitemap.xml", "/llms.txt"]) {
    expect(await (await request.get(list)).text()).not.toContain("/design");
  }
  // The design preview has the one link to it, in its own edition.
  const design = await (await request.get("/ar/design")).text();
  expect(design.match(/<a [^>]*href="\/ar\/design\/art"/g)).toHaveLength(1);
});

const level = (page: Page) => page.locator("html");

/** Whether an art piece has a running animation that never ends. */
const loops = (page: Page) =>
  page
    .locator('#icons [data-art="icon-assistant-idle"]')
    .first()
    .evaluate((svg) =>
      svg
        .getAnimations({ subtree: true })
        .some(
          (animation) =>
            animation.effect?.getComputedTiming().iterations === Infinity,
        ),
    );

for (const [edition, names] of [
  ["en", { full: "Full", light: "Light", still: "Still" }],
  ["ar", { full: "كاملة", light: "خفيفة", still: "ثابتة" }],
] as const) {
  // covers: AC-9, AC-11 (spec 0021)
  test(`/${edition}/design/art: the switch sets each of the three levels`, async ({
    page,
  }) => {
    test.skip(isProd(), "The preview page is a 404 on Production.");
    await page.goto(`/${edition}/design/art`);
    const group = page.locator("#icons [role=group]").first();
    await group.scrollIntoViewIfNeeded();
    await page
      .locator('#icons [data-art="icon-assistant-idle"]')
      .first()
      .scrollIntoViewIfNeeded();
    for (const name of ["still", "full", "light"] as const) {
      const button = group.getByRole("button", { name: names[name] });
      // Pressed again until the page is hydrated.
      await expect(async () => {
        await button.click();
        await expect(button).toHaveAttribute("aria-pressed", "true", {
          timeout: 1_000,
        });
      }).toPass();
      await expect(level(page)).toHaveAttribute("data-motion", name);
      await page
        .locator('#icons [data-art="icon-assistant-idle"]')
        .first()
        .scrollIntoViewIfNeeded();
      await expect.poll(() => loops(page)).toBe(name === "full");
    }
    // A preview only: nothing is saved.
    expect(
      (await page.context().cookies()).filter((c) => c.name === "fv_motion"),
    ).toEqual([]);
  });
}

// covers: AC-11 (spec 0021), AC-Y6, AC-Y7 (0004)
test("every app icon and share image loads", async ({ page }) => {
  test.skip(isProd(), "The preview page is a 404 on Production.");
  await page.goto("/ar/design/art");
  const pictures = page.locator("#logo img");
  await expect(pictures).toHaveCount(12);
  for (const picture of await pictures.all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect
      .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
});

for (const edition of ["en", "ar"] as const) {
  // covers: AC-11 (spec 0021), AC-Y6 (0004)
  test(`/${edition}/design/art at 320px: nothing scrolls sideways, no lockup spills`, async ({
    page,
  }) => {
    test.skip(isProd(), "The preview page is a 404 on Production.");
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(`/${edition}/design/art`);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBe(0);
    const spills = await page
      .locator("#logo [data-lockup-preview]")
      .evaluateAll((cells) =>
        cells
          .filter((cell) => cell.scrollWidth > cell.clientWidth)
          .map((cell) => cell.getAttribute("data-lockup-preview")),
      );
    expect(spills).toEqual([]);
  });
}
