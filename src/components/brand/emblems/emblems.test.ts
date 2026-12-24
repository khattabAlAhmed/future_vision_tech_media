import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ServiceScene } from "@/components/brand/scenes/service-scene";
import { DoorPanelWorld } from "@/components/worlds/door-panel-world";
import { vFacets } from "@/components/hero/v3d/geometry";
import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";

import { BuiltEmblem, facetAngles } from "./built-emblem";
import { SeenEmblem } from "./seen-emblem";

const html = renderToStaticMarkup;
const emblems = [
  ["built-emblem", BuiltEmblem],
  ["seen-emblem", SeenEmblem],
] as const;

describe.each(emblems)("%s", (name, Emblem) => {
  const markup = html(createElement(Emblem, { small: true }));

  // covers: AC-R7, AC-8 (spec 0021)
  it("is its rendered picture in both themes, as decoration", () => {
    for (const theme of ["dark", "light"])
      expect(markup).toContain(`/art/r/${name}-${theme}-960`);
    expect(markup).toContain(`data-art="${name}" data-art-state="rest"`);
    expect(markup).not.toContain("<svg");
    expect(markup.match(/alt=""/g)).toHaveLength(2);
  });

  // covers: AC-R12 (spec 0021.1)
  it("only names its moving light, so nothing but the full level loads it", () => {
    for (const theme of ["dark", "light"]) {
      expect(markup).toMatch(
        new RegExp(
          String.raw`<span aria-hidden="true" class="rendered-light rendered-art-${theme}" style="--moving-light:url\([^)]*/art/r/${name}-${theme}-moving-960\.\w{10}\.avif[^)]*\)"></span>`,
        ),
      );
    }
    // An address in a custom property is not a request; these would be.
    expect(markup).not.toMatch(/(?:src|srcSet|background[^=]*)="[^"]*moving/);
  });

  // covers: AC-7, AC-R7 (spec 0021): the first screen's heading comes first
  it("never asks to load early", () => {
    expect(markup).not.toMatch(/fetchpriority="high"|loading="eager"|preload/i);
    expect(markup.match(/loading="lazy"/g)).toHaveLength(2);
  });
});

describe("the Built emblem's caption", () => {
  // covers: AC-S1 (spec 0020.2)
  it("lists the V's angles from the logo's own geometry, only when asked", () => {
    const captioned = html(createElement(BuiltEmblem, { words: en.art }));
    expect(captioned).toContain(en.art.emblem.caption);
    for (const facet of vFacets) {
      const angles = facetAngles(facet);
      expect(angles.reduce((sum, angle) => sum + angle, 0)).toBeCloseTo(180);
      expect(captioned).toContain(
        angles.map((angle) => `${angle.toFixed(1)}°`).join(", "),
      );
    }
    expect(
      html(createElement(BuiltEmblem, { words: en.art, small: true })),
    ).not.toContain(en.art.emblem.caption);
  });
});

describe("where the emblems stand in", () => {
  const scene = (glyph: string | null, side?: "built" | "seen") =>
    html(createElement(ServiceScene, { glyph, side, words: ar.art }));

  // covers: the data table's "with none, the emblem of service.side" (0021)
  it("shows the door's emblem for a service with no scene", () => {
    expect(scene(null, "built")).toContain('data-art="built-emblem"');
    expect(scene("nothing", "seen")).toContain('data-art="seen-emblem"');
    expect(scene("web", "built")).toContain('data-art="web"');
    expect(scene(null)).toBe("");
  });

  // covers: AC-R7 (spec 0021.1)
  it("fills the home door panels", () => {
    for (const side of ["built", "seen"] as const)
      expect(html(createElement(DoorPanelWorld, { side }))).toContain(
        `data-art="${side}-emblem"`,
      );
  });
});
