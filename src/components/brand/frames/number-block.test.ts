import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { NumberBlock } from "./number-block";

describe("the block behind a number", () => {
  // covers: AC-R9, AC-R13 (spec 0021.1): art without a trigger never appears
  it.each(["built", "seen", "neutral"] as const)(
    "shows the %s picture inside a trigger, with no text of its own",
    (tone) => {
      const markup = renderToStaticMarkup(createElement(NumberBlock, { tone }));
      expect(markup).toMatch(/^<div data-art-trigger="" class="number-block">/);
      expect(markup).toContain(`data-art="number-${tone}"`);
      expect(markup).toContain(`/art/r/number-${tone}-dark-480.`);
      expect(markup.replace(/<[^>]*>/g, "")).toBe("");
    },
  );

  it("stands for neither door unless told", () => {
    expect(renderToStaticMarkup(createElement(NumberBlock))).toContain(
      'data-art="number-neutral"',
    );
  });
});
