import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LogoMark } from "@/components/brand/logo-mark";
import { svgPoints, vFacets } from "@/components/hero/v3d/geometry";

import { LogoButton } from "./logo-live";
import { LogoParts } from "./logo-parts";
import { identityWords } from "./words";

const parts = renderToStaticMarkup(<LogoParts title="Future Vision" />);
const mark = renderToStaticMarkup(<LogoMark title="Future Vision" />);

const all = (html: string, pattern: RegExp) =>
  [...html.matchAll(pattern)].map(([, value]) => value);

describe("our own logo in parts", () => {
  // covers: AC-B8 (spec 0023.6)
  it("has the corners and circles of the site's logo", () => {
    const points = /<polygon[^>]* points="([^"]+)"/g;
    expect(all(parts, points)).toEqual(all(mark, points));
    expect(all(parts, points)).toEqual(
      expect.arrayContaining(vFacets.map(svgPoints)),
    );
    const circles = /<circle[^>]*? (cx="[^"]+" cy="[^"]+" r="[^"]+")/g;
    expect(all(parts, circles).toSorted()).toEqual(
      all(mark, circles).toSorted(),
    );
    expect(all(parts, /viewBox="([^"]+)"/g)).toEqual(
      all(mark, /viewBox="([^"]+)"/g),
    );
  });

  // covers: AC-B8
  it("only ever moves a part as a whole, each wing to its own side", () => {
    const moves = all(parts, /<polygon[^>]*style="--move-x:([^p]+)px/g);
    expect(moves).toHaveLength(vFacets.length);
    vFacets.forEach(({ side }, i) =>
      expect(Math.sign(Number(moves[i]))).toBe(side),
    );
    expect(parts).not.toMatch(/scale|rotate|skew|matrix/);
  });
});

describe.each(["ar", "en"] as const)("the logo's button in %s", (locale) => {
  const words = identityWords[locale].logo;

  // covers: AC-B8
  it.each([
    [false, words.open, words.close],
    [true, words.close, words.open],
  ])("says what it does next (open: %s)", (isOpen, said, hidden) => {
    const html = renderToStaticMarkup(
      <LogoButton words={words} isOpen={isOpen} />,
    );
    expect(all(html, /<span>([^<]+)</g)).toEqual([said]);
    // Still in its place, so the width never changes.
    expect(all(html, /<span aria-hidden="true">([^<]+)</g)).toEqual([hidden]);
    expect(html).not.toContain("aria-pressed");
  });
});
