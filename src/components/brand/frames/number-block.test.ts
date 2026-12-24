import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The blocks are exported after this code, so the tests bring their own.
const pieces = vi.hoisted(() => ({}) as Record<string, unknown>);
vi.mock("@/lib/brand/rendered-art", async (original) => ({
  ...(await original<object>()),
  renderedPieces: pieces,
  isRendered: (name: string) => Object.hasOwn(pieces, name),
}));

import { NumberBlock } from "./number-block";

beforeEach(() => {
  delete pieces["number-seen"];
});

describe("the block behind a number", () => {
  // covers: AC-R9, AC-R13 (spec 0021.1): art without a trigger never appears
  it("shows its picture inside a trigger, with no text of its own", () => {
    const file = { file: "x.webp", width: 960, height: 720, bytes: 1 };
    const art = { avif: [file], webp: file };
    pieces["number-seen"] = { dark: art, light: art };
    const markup = renderToStaticMarkup(
      createElement(NumberBlock, { tone: "seen" }),
    );
    expect(markup).toMatch(/^<div data-art-trigger="" class="number-block">/);
    expect(markup).toContain('data-art="number-seen"');
    expect(markup.replace(/<[^>]*>/g, "")).toBe("");
  });

  // covers: the migration (spec 0021)
  it("shows the drawn facet until its picture exists", () => {
    const markup = renderToStaticMarkup(
      createElement(NumberBlock, { tone: "seen" }),
    );
    expect(markup).toContain("number-facet");
  });
});
