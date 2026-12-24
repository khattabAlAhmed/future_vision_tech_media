import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";

import { ErrorState } from "./error-state";

// covers: AC-R11 (spec 0021.1)
it("shows the error page's rendered picture in both themes", () => {
  const markup = renderToStaticMarkup(createElement(ErrorState));
  expect(markup).toContain('data-art="error"');
  expect(markup).toContain("/art/r/error-dark-960.");
  expect(markup).toContain("/art/r/error-light-960.");
});

// covers: AC-Y1 (spec 0020.4)
it("names no technical detail and uses no dash as punctuation", () => {
  for (const { ui } of [ar, en]) {
    for (const line of Object.values(ui.errorPage)) {
      expect(line).not.toMatch(/[-–—]|error|code|server|500/i);
    }
  }
});
