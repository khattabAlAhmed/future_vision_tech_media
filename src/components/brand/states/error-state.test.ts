import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { ErrorState } from "./error-state";

// covers: AC-R11 (spec 0021.1)
it("shows the error page's rendered picture in both themes", () => {
  const markup = renderToStaticMarkup(createElement(ErrorState));
  expect(markup).toContain('data-art="error"');
  expect(markup).toContain("/art/r/error-dark-960.");
  expect(markup).toContain("/art/r/error-light-960.");
});
