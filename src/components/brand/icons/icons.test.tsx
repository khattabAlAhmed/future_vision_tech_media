import { readdirSync, readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { builtServiceGlyphs, seenServiceGlyphs } from "@/lib/brand/glyph-names";
import { ar } from "@/lib/i18n/dictionaries/ar";

import { BrandIcon, iconSizes, ServiceGlyph } from "./brand-icon";
import {
  bounds,
  clearance,
  join,
  likeness,
  outlines,
  raster,
  thinRun,
} from "./checks";
import {
  iconNames,
  iconShapes,
  interfaceIcons,
  pointingIcons,
  topicIcons,
  type IconName,
} from "./shapes";
import {
  AssistantIcon,
  assistantStates,
  FailedIcon,
  LoaderIcon,
  SendingIcon,
  SentIcon,
} from "./state-icon";
import {
  eyeAway,
  facetFallen,
  stateIconNames,
  stateShapes,
} from "./state-shapes";

// The icon rules (spec 0021.2, AC-I1 to AC-I4, AC-I8, AC-I12). They keep a
// new icon in the family; whether it is a good drawing is the sheet's job.

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const bytes = (markup: string) => new TextEncoder().encode(markup).length;
const render = (name: IconName, props: { mirror?: boolean } = {}) =>
  renderToStaticMarkup(<BrandIcon name={name} size="lg" {...props} />);

const layersOf = (name: IconName) => {
  const { face, shade, accent } = iconShapes[name];
  return [face, shade, accent].filter((d) => d !== undefined);
};
/** Each icon filled in once: its solid part, its accent, and both. */
const boards = new Map(
  iconNames.map((name) => {
    const { face, shade, accent } = iconShapes[name];
    const solid = shade ? join(raster(face), raster(shade)) : raster(face);
    const part = accent ? raster(accent) : undefined;
    return [name, { solid, part, all: part ? join(solid, part) : solid }];
  }),
);
const boardOf = (name: IconName) => {
  const board = boards.get(name);
  if (!board) throw new Error(`No icon named ${name}`);
  return board;
};

describe("the icon set (spec 0021.2, AC-I3)", () => {
  it("has every name the spec lists, and no other", () => {
    const expected = [
      ...["built", "seen"],
      ...["play", "pause", "quote", "arrow", "arrow-out"],
      ...["email", "phone", "chat"],
      ...builtServiceGlyphs.map(({ value }) => value),
      ...seenServiceGlyphs.map(({ value }) => value),
      ...["contract", "payment", "meetings", "reply", "remote"],
      ...["caret", "menu", "close", "check", "warning", "sun", "moon"],
      ...["volume", "volume-off", "expand", "collapse", "captions"],
    ];
    expect([...iconNames].sort()).toEqual([...expected].sort());
    expect(iconNames).toHaveLength(43);
  });

  it("has an icon for every topic of the Gulf page", () => {
    const body = read("../../gulf/gulf-body.tsx");
    const used = /topicMarks[^{]*\{([^}]*)\}/.exec(body)?.[1] ?? "";
    const names = [...used.matchAll(/:\s*"([\w-]+)"/g)].map(([, name]) => name);
    expect(names.sort()).toEqual([...topicIcons].sort());
  });

  it("keeps interface icons to one flat tone", () => {
    for (const name of interfaceIcons) {
      expect(Object.keys(iconShapes[name]), name).toEqual(["face"]);
    }
  });
});

describe.each(iconNames)("%s", (name) => {
  // covers: AC-I2
  it("stays inside the grid", () => {
    const { left, right, top, bottom } = bounds(layersOf(name).join(""));
    expect(Math.min(left, top)).toBeGreaterThanOrEqual(1.5);
    expect(Math.max(right, bottom)).toBeLessThanOrEqual(22.5);
    // A small shape in an empty box is as wrong as one that spills over.
    expect(Math.max(right - left, bottom - top)).toBeGreaterThanOrEqual(18);
  });

  // covers: AC-I2 (a sharp corner may run on a little; a thin strip may not)
  it("has no part under 1.75 units and no gap under 1.25", () => {
    const { solid, part, all } = boardOf(name);
    // The tips of the logo's V are as fine as its true geometry makes them.
    if (name !== "identity") {
      expect(thinRun(solid, 1.75).run).toBeLessThan(1.6);
    }
    if (part) expect(thinRun(part, 1.75).run).toBeLessThan(1.6);
    expect(thinRun(all, 1.25, 0).run).toBeLessThan(1);
  });

  // covers: AC-I1
  it("sets its accent apart by a clear gap, not by a line", () => {
    const { solid, part } = boardOf(name);
    if (!part) return;
    expect(clearance(solid, part)).toBeGreaterThanOrEqual(1.15);
  });

  // covers: AC-I1, AC-I12, AC-5 (spec 0021)
  it("renders solid shapes only, within 1.2 KB", () => {
    const markup = render(name);
    expect(markup).not.toMatch(/stroke/);
    expect(markup.match(/--icon-accent/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(markup.match(/<path /g)?.length).toBe(layersOf(name).length);
    expect(bytes(markup)).toBeLessThanOrEqual(1200);
  });
});

describe("the family", () => {
  // covers: AC-1 (spec 0021), AC-I2: no two outlines could be mixed up.
  it("gives every icon a silhouette of its own", () => {
    const all = iconNames.map((name) => [name, boardOf(name).all] as const);
    const alike = all.flatMap(([a, first], i) =>
      all
        .slice(i + 1)
        .map(([b, second]) => ({ a, b, share: likeness(first, second) }))
        .filter(({ share }) => share > 0.8),
    );
    expect(alike).toEqual([]);
  });
});

describe("BrandIcon (AC-I4)", () => {
  // covers: AC-9 (spec 0021), AC-I12
  it("mirrors only the arrows, and a caret when asked to", () => {
    const mirrored = iconNames.filter((name) => render(name).includes("rtl:"));
    expect(mirrored.sort()).toEqual([...pointingIcons].sort());
    expect(mirrored).toEqual(["arrow", "arrow-out"]);
    expect(render("arrow", { mirror: false })).not.toContain("rtl:");
    expect(render("caret", { mirror: true })).toContain("rtl:-scale-y-100");
  });

  it("draws at 16, 24, 32 and 48, and at 24 by default", () => {
    for (const [size, px] of Object.entries(iconSizes)) {
      const markup = renderToStaticMarkup(
        <BrandIcon name="caret" size={size as keyof typeof iconSizes} />,
      );
      expect(markup).toContain(`width="${px}" height="${px}"`);
    }
    expect(Object.values(iconSizes)).toEqual([16, 24, 32, 48]);
    expect(renderToStaticMarkup(<BrandIcon name="web" />)).toContain(
      'width="24"',
    );
  });

  it("is hidden unless it has a name, and takes the sprite's id", () => {
    expect(render("chat")).toContain('aria-hidden="true"');
    const named = renderToStaticMarkup(
      <BrandIcon name="chat" label="WhatsApp" id="fv-chat" />,
    );
    expect(named).toContain('role="img" aria-label="WhatsApp"');
    expect(named).toContain('id="fv-chat"');
    expect(named).not.toContain("aria-hidden");
  });

  it("has a fallback for every colour, for the Studio with no site CSS", () => {
    for (const name of iconNames) {
      expect(render(name)).not.toMatch(/var\(--[\w-]+\)/);
    }
  });

  it("falls back to the door for a missing or unknown service", () => {
    const icon = (glyph: string | null, side: "built" | "seen") =>
      /data-icon="([\w-]+)"/.exec(
        renderToStaticMarkup(<ServiceGlyph glyph={glyph} side={side} />),
      )?.[1];
    expect(icon("hosting", "built")).toBe("hosting");
    expect(icon(null, "built")).toBe("built");
    expect(icon("no-such-icon", "seen")).toBe("seen");
    // An icon that is not a service's is not an answer either.
    expect(icon("close", "seen")).toBe("seen");
  });
});

describe("the state icons (AC-I8)", () => {
  it("are solid, in the grid, with at most one accent, within 1.2 KB", () => {
    const icons = [
      <SendingIcon key="a" />,
      <SentIcon key="b" label={ar.art.states.sent} />,
      <FailedIcon key="c" />,
      <LoaderIcon key="d" />,
      ...assistantStates.map((state) => (
        <AssistantIcon key={state} state={state} />
      )),
    ];
    expect(icons).toHaveLength(stateIconNames.length);
    icons.forEach((icon, i) => {
      const markup = renderToStaticMarkup(icon);
      expect(markup).toContain(`data-state-icon="${stateIconNames[i]}"`);
      expect(markup).toContain('data-art-state="rest"');
      expect(markup).not.toMatch(/stroke/);
      expect(bytes(markup), stateIconNames[i]).toBeLessThanOrEqual(1200);
    });
    for (const name of stateIconNames) {
      const parts = stateShapes[name];
      expect(
        parts.filter(({ tone }) => tone === "accent").length,
      ).toBeLessThanOrEqual(1);
      const box = bounds(parts.map(({ d }) => d).join(""));
      expect(Math.min(box.left, box.top), name).toBeGreaterThanOrEqual(1.5);
      expect(Math.max(box.right, box.bottom), name).toBeLessThanOrEqual(22.5);
    }
  });

  // covers: spec 0020.4, AC-Y3
  it("names only the sent icon, in the page's language", () => {
    const label = ar.art.states.sent;
    expect(renderToStaticMarkup(<SentIcon label={label} />)).toContain(
      `role="img" aria-label="${label}"`,
    );
    for (const icon of [
      <SendingIcon key="a" />,
      <FailedIcon key="b" />,
      <LoaderIcon key="c" />,
      <AssistantIcon key="d" state="idle" />,
    ]) {
      expect(renderToStaticMarkup(icon)).toContain('aria-hidden="true"');
    }
  });

  // covers: spec 0020.4, AC-Y3, AC-Y4
  it("light the logo's four facets in its own order", () => {
    for (const name of ["sending", "loader"] as const) {
      expect(
        stateShapes[name].flatMap(({ part, order }) =>
          order === undefined ? [] : [part],
        ),
      ).toEqual(["facet-0", "facet-1", "facet-2", "facet-3"]);
    }
    expect(stateShapes.failed.find(({ tone }) => tone === "accent")?.part).toBe(
      "facet-3",
    );
  });

  // covers: spec 0020.4, AC-Y5
  it("keep the assistant's orb in place, and each mood its own drawing", () => {
    const orbs = assistantStates
      .filter((state) => state !== "speaking")
      .map((state) =>
        stateShapes[`assistant-${state}`].filter(({ part }) => part === "orb"),
      );
    expect(orbs[1]).toEqual(orbs[0]);
    expect(orbs[2]).toEqual(orbs[0]);
    // While it speaks, the lit half grows a tail; the other half stays.
    expect(stateShapes["assistant-speaking"][1]).toEqual(orbs[0]?.[1]);
    const drawings = assistantStates.map((state) =>
      stateShapes[`assistant-${state}`].map(({ d }) => d).join(),
    );
    expect(new Set(drawings).size).toBe(assistantStates.length);
  });

  it("move by the offsets they are drawn with", () => {
    const css = read("./state-icons.css");
    expect(css).toContain(`translate(${eyeAway[0]}px, ${eyeAway[1]}px)`);
    expect(css).toContain(
      `translate(${-facetFallen[0]}px, ${-facetFallen[1]}px)`,
    );
  });

  // covers: AC-6 (spec 0021)
  it("loop only at full, and move only with motion allowed", () => {
    const css = read("./state-icons.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const loops = rules.filter(([, , body = ""]) => /infinite/.test(body));
    expect(loops.length).toBeGreaterThan(0);
    for (const [, selector = ""] of loops) {
      expect(selector).toContain('html[data-motion="full"]');
      expect(selector).not.toContain('"light"');
    }
    expect(css).toMatch(
      /prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/,
    );
  });
});

describe("the checks themselves", () => {
  const square = "M4 4H20V20H4Z";

  it("read path data, curves and holes", () => {
    expect(outlines(square)).toHaveLength(1);
    const round = bounds("M2 12A10 10 0 1 1 22 12A10 10 0 1 1 2 12Z");
    expect(round.top).toBeCloseTo(2, 1);
    expect(round.bottom).toBeCloseTo(22, 1);
    expect(() => outlines("m4 4h16v16z")).toThrow(/absolute/);
    const [hole, whole] = [raster(`${square}M9 9H15V15H9Z`), raster(square)];
    expect(likeness(hole, whole)).toBeCloseTo(220 / 256, 1);
  });

  it("catch a thin strip, a narrow gap and a touching accent", () => {
    expect(thinRun(raster(square), 1.75).run).toBeLessThan(0.5);
    expect(
      thinRun(raster(`${square}M20 11H22V12H20Z`), 1.75).run,
    ).toBeGreaterThan(1.6);
    const split = raster("M4 4H11.6V20H4ZM12.4 4H20V20H12.4Z");
    expect(thinRun(split, 1.25, 0).run).toBeGreaterThan(1);
    expect(clearance(raster("M4 4H10V20H4Z"), raster("M10 4H20V20H10Z"))).toBe(
      0,
    );
  });
});

// covers: AC-I1. The site has one place an icon is cut; no stock shape in it.
it("no icon file imports an icon pack", () => {
  const files = readdirSync(new URL(".", import.meta.url));
  for (const file of files.filter((name) => !name.includes(".test."))) {
    expect(read(`./${file}`), file).not.toMatch(/phosphor|lucide|heroicons/i);
  }
});
