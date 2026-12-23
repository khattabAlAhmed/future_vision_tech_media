import { expect, test } from "@playwright/test";

// WCAG 1.4.4 and 1.4.10: with the text at 200% no page scrolls sideways.
// Each width catches its own cause: 320 long words, 768 the md grids, 1024
// the footer and the lg grids at their narrowest, 1280 a common laptop.
const pages = {
  home: "",
  "Built overview": "/built",
  "Seen overview": "/seen",
  "Built service": "/services/test-web-development",
  "Seen service": "/services/test-video-production",
  "work list": "/work",
  "case study": "/work/test-portal-and-launch-film",
  about: "/about",
  contact: "/contact",
  "Gulf clients": "/gulf-clients",
  // The page itself, without the proxy's timed fetch in front of it.
  "not found": "/not-found",
};

for (const [name, path] of Object.entries(pages)) {
  test(`${name}: no sideways scroll at 200% text`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "This check sets its own widths, once is enough.");
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (path === "/not-found")
      await page.setExtraHTTPHeaders({ "x-fv-not-found": "1" });
    for (const edition of ["ar", "sa-en"]) {
      await page.goto(`/${edition}${path}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("header.site-header")).toBeVisible();
      await page.addStyleTag({ content: "html { font-size: 200% }" });
      for (const width of [320, 768, 1024, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await expect
          .poll(
            () =>
              page.evaluate(() => {
                const { scrollWidth, clientWidth } = document.documentElement;
                return scrollWidth - clientWidth;
              }),
            { message: `/${edition}${path} at ${width}px` },
          )
          .toBe(0);
      }
    }
  });
}
