import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CornerFacets } from "@/components/brand/frames/corner-facet";
import { FacetMark } from "@/components/brand/frames/facet-mark";
import { BrandIcon } from "@/components/brand/icons/brand-icon";
import { iconNames } from "@/components/brand/icons/shapes";
import {
  AssistantIcon,
  assistantStates,
  FailedIcon,
  LoaderIcon,
  SendingIcon,
  SentIcon,
} from "@/components/brand/icons/state-icon";
import { MapArt } from "@/components/maps/map-art";
import { en } from "@/lib/i18n/dictionaries/en";
import { countryMaps } from "@/lib/maps";

describe("the pieces drawn in code", () => {
  // Node and the browser differ in the last digit of a sine or a cosine, so
  // an unrounded one is a hydration mismatch.
  it("write at most three decimals into their markup", () => {
    const pieces = [
      ...iconNames.map((name) => createElement(BrandIcon, { name })),
      ...assistantStates.map((state) =>
        createElement(AssistantIcon, { state }),
      ),
      ...[SendingIcon, FailedIcon, LoaderIcon].map((Icon) =>
        createElement(Icon),
      ),
      createElement(SentIcon, { label: en.art.states.sent }),
      ...Object.values(countryMaps).map((country) =>
        createElement(MapArt, { country, locale: "en", words: en.art.map }),
      ),
      createElement(CornerFacets, { sides: ["built", "seen"] }),
      createElement(FacetMark),
    ];
    const unrounded = pieces.flatMap(
      (piece) => renderToStaticMarkup(piece).match(/.{0,40}\d\.\d{4,}/g) ?? [],
    );
    expect(unrounded).toEqual([]);
  });
});

describe("the drawn art of spec 0020", () => {
  const src = join(process.cwd(), "src");
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((entry) => {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) return files(path);
      return /\.(?:tsx?|css)$/.test(entry) && !entry.includes(".test.")
        ? [path]
        : [];
    });

  // covers: AC-13 (spec 0021)
  it("is gone, with its colours and its classes", () => {
    for (const old of ["glyph.tsx", "marks", "art/kit.ts", "art/registry.tsx"])
      expect(existsSync(join(src, "components/brand", old)), old).toBe(false);
    const left = files(src).filter((path) =>
      /--(?:art-(?!show-)|mark-)|\bart-(?:box|fill|draw|label|lit|drawn)\b/.test(
        readFileSync(path, "utf8"),
      ),
    );
    expect(left).toEqual([]);
  });
});

describe("the design rules page", () => {
  // A picture's name ends in a hash, so a new render changes it.
  it("shows pictures that exist", () => {
    const page = readFileSync("docs/design/design-rules.html", "utf8");
    const shown = [...page.matchAll(/src="\.\.\/\.\.\/(public\/[^"]+)"/g)];
    expect(shown.length).toBeGreaterThan(0);
    expect(
      shown.map(([, path = ""]) => path).filter((path) => !existsSync(path)),
    ).toEqual([]);
  });
});
