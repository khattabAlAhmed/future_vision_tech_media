import { expect, test } from "@playwright/test";

const isProd = () => test.info().config.metadata.prod === true;

test.beforeEach(() => {
  test.skip(isProd(), "The preview page is a 404 on Production.");
});

// Spec 0007, AC-9. The captions toggle relies on IFrame API calls and an
// onApiChange report YouTube does not document. This one test runs them
// against real YouTube on the captioned seed showreel (AC-18), so it is
// tagged @live and left out of normal runs. Run it by hand before launch
// and after any reported YouTube player change: `npm run test:e2e:live`.

test("captions work on real YouTube @live", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/en/design");
  const player = page.locator("#media-showreel-inline");
  await player.scrollIntoViewIfNeeded();
  const play = player.getByRole("button", {
    name: "Play video: [Test] Studio showreel",
  });
  await expect
    .poll(() =>
      play.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactProps")),
      ),
    )
    .toBe(true);
  await play.click();
  await expect(player.getByRole("button", { name: "Pause" })).toBeVisible({
    timeout: 15_000,
  });

  // YouTube reports the captions module on its own: the button appears
  // with no press, pressed or not depending on what YouTube shows.
  const toggle = player.getByRole("button", {
    name: /^Turn (on|off) captions$/,
  });
  await expect(toggle).toBeVisible({ timeout: 10_000 });
  if ((await toggle.getAttribute("aria-pressed")) === "true") {
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  }
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true", {
    timeout: 5_000,
  });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true", {
    timeout: 5_000,
  });

  await expect(
    player.getByRole("link", { name: "Watch on YouTube" }),
  ).toHaveCount(0);
  expect(errors.filter((error) => error.includes("[media]"))).toEqual([]);
});
