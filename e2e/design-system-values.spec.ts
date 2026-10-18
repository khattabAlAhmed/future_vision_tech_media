import { expect, type Locator, test } from "@playwright/test";

// Spec 0004: where the preview page's values come from (tone, direction,
// locale, dictionaries, router) and what an invalid field shows.

const isProd = () => test.info().config.metadata.prod === true;

// React Aria wires its handlers on hydration (see design-system-behavior).
const hydrated = async (locator: Locator) => {
  await expect
    .poll(() =>
      locator.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactProps")),
      ),
    )
    .toBe(true);
  return locator;
};

const arabicLetters = /[؀-ۿ]/;

test.describe("dark first tone", () => {
  // covers: AC-3
  test("a light system setting keeps the page dark", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/en");
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(14, 31, 33)",
    );
  });

  // covers: AC-3
  test("a light section remaps the surface to the light background", async ({
    page,
  }) => {
    test.skip(isProd(), "The preview page is a 404 on Production.");
    await page.goto("/en/design");
    await expect(page.locator("#forms-light")).toHaveAttribute(
      "data-tone",
      "light",
    );
    await expect(page.locator("#forms-light")).toHaveCSS(
      "background-color",
      "rgb(245, 243, 239)",
    );
  });
});

test.describe("preview values", () => {
  test.skip(() => isProd(), "The preview page is a 404 on Production.");

  // covers: AC-6
  test("the email field runs left to right on /ar/design", async ({ page }) => {
    await page.goto("/ar/design");
    const email = page.locator("#forms input[type='email']").first();
    await expect(email).toHaveAttribute("dir", "ltr");
    await expect(email).toHaveCSS("direction", "ltr");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("an invalid field shows the page's own error text, linked to it", async ({
    page,
  }) => {
    await page.goto("/en/design");
    const email = page.locator("#forms").getByRole("textbox", {
      name: "Email",
    });
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAccessibleDescription(
      /Enter a valid email, like name@example\.com\./,
    );
  });

  test("Arabic controls take their text from the Arabic locale and dictionary", async ({
    page,
  }) => {
    await page.goto("/ar/design");
    await expect(page.locator("a[href='#main']")).toHaveText(
      "انتقل إلى المحتوى",
    );

    const select = await hydrated(
      page.locator("#forms").getByRole("button").first(),
    );
    await expect(select).toHaveText(arabicLetters);

    const trigger = await hydrated(
      page.locator("#overlays").getByRole("button").first(),
    );
    await trigger.click();
    await expect(page.getByRole("button", { name: "إغلاق" })).toBeVisible();
  });

  test("all demo text on /ar/design is Arabic", async ({ page }) => {
    await page.goto("/ar/design");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      arabicLetters,
    );
    const menu = page.locator("#overlays").getByRole("button", {
      name: "القائمة",
    });
    await expect(menu).toBeVisible();
    await expect(page.locator("main")).not.toContainText("Open a dialog");
  });

  test("a menu link navigates without a full page load", async ({ page }) => {
    await page.goto("/en/design");
    await page.evaluate(() => {
      (window as unknown as { __stay: boolean }).__stay = true;
    });
    await (
      await hydrated(
        page.locator("#overlays").getByRole("button", { name: "Menu" }),
      )
    ).click();
    await page.getByRole("menuitem", { name: "Home" }).click();
    await expect(page).toHaveURL(/\/en$/);
    expect(
      await page.evaluate(
        () => (window as unknown as { __stay?: boolean }).__stay,
      ),
    ).toBe(true);
  });
});
