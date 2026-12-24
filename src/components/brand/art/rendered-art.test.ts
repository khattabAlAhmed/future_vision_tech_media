import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ServiceScene } from "@/components/brand/scenes/service-scene";
import { ar } from "@/lib/i18n/dictionaries/ar";

import { RenderedArt } from "./rendered-art";

const markup = (props: Partial<Parameters<typeof RenderedArt>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(RenderedArt, { piece: "web", sizes: "50vw", ...props }),
  );

describe("RenderedArt", () => {
  // covers: AC-R6, AC-7 (spec 0021)
  it("offers both themes, AVIF first, sized, lazy, with a WebP fallback", () => {
    const html = markup();
    for (const theme of ["dark", "light"]) {
      const picture = html.split(`class="rendered-art-${theme}"`)[1] ?? "";
      expect(picture).toMatch(
        new RegExp(
          String.raw`^><source type="image/avif" srcSet="/art/r/web-${theme}-480\.\w{10}\.avif 480w, /art/r/web-${theme}-960\.\w{10}\.avif 960w, /art/r/web-${theme}-1440\.\w{10}\.avif 1440w" sizes="50vw"/><img src="/art/r/web-${theme}-960\.\w{10}\.webp" width="960" height="720" alt="" loading="lazy" decoding="async"/>`,
        ),
      );
    }
    expect(html).toContain("aspect-ratio:960 / 720");
  });

  // covers: AC-R13, AC-6 (spec 0021)
  it("starts at rest, for the in view trigger to answer", () => {
    expect(markup()).toContain('data-art="web" data-art-state="rest"');
  });

  it("has a name only when given one", () => {
    expect(markup({ label: "A page taken apart" })).toContain(
      'alt="A page taken apart"',
    );
  });
});

describe("ServiceScene", () => {
  const scene = (glyph: string | null) =>
    renderToStaticMarkup(
      createElement(ServiceScene, { glyph, words: ar.art, crop: true }),
    );

  // covers: AC-R7 (spec 0021.1)
  it("shows the rendered picture where there is one, the drawing elsewhere", () => {
    expect(scene("web")).toContain("/art/r/web-dark-960");
    expect(scene("web")).not.toContain("<svg");
    // Cards show the whole picture too (AC-R6).
    expect(scene("web")).toContain("aspect-ratio:960 / 720");
    expect(scene("writing")).toContain("<svg");
    expect(scene("writing")).not.toContain("/art/r/");
    expect(scene("nothing")).toBe("");
    expect(scene(null)).toBe("");
  });
});

describe("the theme and motion rules", () => {
  const read = (path: string) =>
    readFileSync(join(process.cwd(), path), "utf8");
  const globals = read("src/app/(site)/globals.css");
  const art = read("src/components/brand/art/art.css");
  const block = (selector: string) => {
    const from = globals.indexOf(`${selector} {\n  color-scheme`);
    return from < 0 ? "" : globals.slice(from, globals.indexOf("\n}", from));
  };

  // covers: AC-4 (spec 0021)
  it("shows one version in each theme and tone, the nearest one winning", () => {
    const dark = block(':root,\n[data-tone="dark"]');
    const light = block(':root[data-theme="light"],\n[data-tone="light"]');
    expect(dark).toContain(
      "--art-show-dark: block;\n  --art-show-light: none;",
    );
    expect(light).toContain(
      "--art-show-dark: none;\n  --art-show-light: block;",
    );
    expect(art).toContain("display: var(--art-show-dark);");
    expect(art).toContain("display: var(--art-show-light);");
  });

  // covers: AC-6, AC-R13 (spec 0021)
  it("moves only at full and light, never without permission", () => {
    const rules = art
      .split("\n")
      .filter((line) => /rendered-art.*data-art-state/.test(line));
    expect(rules).not.toEqual([]);
    expect(art).not.toMatch(/data-motion="still"[^{]*rendered-art/);
    expect(art).toMatch(
      /html\[data-motion="light"\] \.rendered-art[^}]*art-fade 400ms/,
    );
  });

  // covers: AC-6, AC-R12 (spec 0021)
  it("loads and moves an emblem's light only at full, only in view", () => {
    // Every rule as [selector, body], with the comments out of the way.
    const rules = [
      ...art
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .matchAll(/([^{};]+)\{([^{}]*)\}/g),
    ].map(([, selector = "", body = ""]) => ({
      selector: selector.replace(/\s+/g, " ").trim(),
      body,
    }));
    const lit = rules.filter(({ body }) => body.includes("--moving-light"));
    expect(lit).toHaveLength(1);
    const loops = rules.filter(
      ({ selector, body }) =>
        selector.includes(".rendered-") && body.includes("infinite"),
    );
    expect(loops).toHaveLength(3);
    for (const { selector } of [...lit, ...loops]) {
      expect(selector).toMatch(/^html\[data-motion="full"\] /);
      expect(selector).toContain('[data-art-state="in"]');
      expect(selector).toContain(".rendered-light");
    }
    for (const { body } of loops) expect(body).toMatch(/ 12s /);
  });
});
