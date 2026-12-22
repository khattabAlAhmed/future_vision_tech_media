import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LogoLockup } from "./logo-lockup";

const brands = ["فيوتشر فيجن | تقنية وإعلام", "Future Vision | Tech & Media"];
const render = (props: Parameters<typeof LogoLockup>[0]) =>
  renderToStaticMarkup(createElement(LogoLockup, props));
const text = (html: string) =>
  html.replace(/<[^>]+>/g, "").replaceAll("&amp;", "&");

describe("LogoLockup", () => {
  // covers: AC-Y6 (spec 0020.4)
  it.each(brands)("says the whole name form in every variant: %s", (brand) => {
    expect(text(render({ brand }))).toBe(brand);
    expect(text(render({ brand, variant: "stacked" }))).toBe(brand);
    const mark = render({ brand, variant: "mark" }).replaceAll("&amp;", "&");
    expect(mark).toContain(`aria-label="${brand}"`);
    expect(mark).toMatch(/^<svg[^>]*role="img"/);
  });

  it("collapses to the name alone on small screens, hidden from readers", () => {
    const html = render({ brand: brands[1] ?? "", collapse: true });
    expect(html).toContain(
      '<span aria-hidden="true" class="sm:hidden">Future Vision</span>',
    );
  });

  it("never mirrors the V", () => {
    for (const variant of ["horizontal", "stacked", "mark"] as const) {
      expect(render({ brand: brands[0] ?? "", variant })).not.toMatch(
        /scale-x|scaleX|rtl:/,
      );
    }
  });
});
