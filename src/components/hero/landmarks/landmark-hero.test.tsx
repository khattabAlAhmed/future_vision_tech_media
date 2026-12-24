import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { brotliCompressSync } from "node:zlib";

import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { build } from "vite";
import { describe, expect, it, vi } from "vitest";

import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editions, type Edition } from "@/lib/i18n/editions";

import {
  heroSourceHash,
  stillsRecord,
} from "../../../../scripts/art/hero-source.mjs";
import { LandmarkHero } from "./landmark-hero";
import {
  leastWide,
  pictureBudget,
  pictureFile,
  pictureName,
  pictureSize,
  shiftFor,
  wideQuery,
  anchorFor,
} from "./pictures";
import { logoPaint } from "./shaders";
import { placesOf } from "./world";

// The dictionary reads the edition from the route, which only a page has.
vi.mock("next/root-params", () => ({ edition: async () => "ar" }));

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const read = (path: string) => readFileSync(here(path), "utf8");
const themes = ["dark", "light"] as const;
const views = ["ltr", "rtl", "phone"] as const;
const worlds = ["yemen", "saudi"] as const;

describe("the server's hero", () => {
  const markup = (edition: Edition) =>
    renderToStaticMarkup(
      <LandmarkHero edition={edition} locale={editions[edition].locale} isHome>
        <h1>The headline</h1>
      </LandmarkHero>,
    );

  // covers: AC-1, AC-2, AC-3
  const expected = {
    ar: ["yemen", "rtl"],
    en: ["yemen", "ltr"],
    sa: ["saudi", "rtl"],
    "sa-en": ["saudi", "ltr"],
  } as const satisfies Record<Edition, readonly [string, string]>;
  for (const [edition, [world, dir]] of Object.entries(expected) as [
    Edition,
    readonly [(typeof worlds)[number], "ltr" | "rtl"],
  ][])
    it(`has the right pictures and the text on /${edition}, and no canvas`, () => {
      const html = markup(edition);
      const files = [...html.matchAll(/\/art\/hero\/([\w-]+\.webp)/g)].map(
        ([, name]) => name,
      );
      expect(files).toEqual(
        themes.flatMap((theme) => [
          pictureName(world, theme, dir),
          pictureName(world, theme, "phone"),
        ]),
      );
      expect(html).toContain("The headline");
      expect(html).not.toContain("<canvas");
      // The hidden theme's picture waits, so only one file downloads.
      expect(html.match(/<img/g)).toHaveLength(2);
      expect(html.match(/loading="lazy"/g)).toHaveLength(2);

      const { places } = dictionaryFor(editions[edition].locale).ui.landmarks;
      const alt = /alt="([^"]+)"/.exec(html)?.[1]?.replaceAll("&#x27;", "'");
      for (const { key } of placesOf(world))
        expect(alt).toContain(places[key].name);
    });
});

describe("landmark-hero.css", () => {
  const css = read("./landmark-hero.css");

  // covers: AC-3
  it("fits the picture with the camera's own numbers", () => {
    const [ltr, wideY] = anchorFor("wide", shiftFor.ltr);
    const [rtl] = anchorFor("wide", shiftFor.rtl);
    const { wide, phone } = pictureSize;
    expect(css).toContain(`@media ${wideQuery}`);
    for (const line of [
      `--world-ratio: calc(${phone.width} / ${phone.height});`,
      `--world-ratio: calc(${wide.width} / ${wide.height});`,
      `--file-ratio: calc(${pictureFile.phone.width} / ${pictureFile.phone.height});`,
      `--file-ratio: calc(${pictureFile.wide.width} / ${pictureFile.wide.height});`,
      `--anchor-x: ${ltr.toFixed(2)};`,
      `--anchor-x: ${rtl.toFixed(2)};`,
      `--anchor-y: ${wideY};`,
      `min(100svh, 100cqi / ${leastWide})`,
    ])
      expect(css).toContain(line);
  });
});

describe("the still pictures", () => {
  // covers: AC-11
  it("are twelve, at their size and under their weight", async () => {
    for (const world of worlds)
      for (const theme of themes)
        for (const view of views) {
          const shape = view === "phone" ? "phone" : "wide";
          const file = here(
            `../../../../public/art/hero/${pictureName(world, theme, view)}`,
          );
          expect(statSync(file).size).toBeLessThanOrEqual(pictureBudget[shape]);
          const { width, height } = await sharp(file).metadata();
          expect({ width, height }).toEqual(pictureFile[shape]);
        }
  });

  it("were drawn from the scene as it is now (npm run art:hero)", () => {
    const record: unknown = JSON.parse(readFileSync(stillsRecord, "utf8"));
    expect(record).toEqual({ source: heroSourceHash() });
  });
});

describe("the scene's own chunk", () => {
  // covers: AC-11
  // As the host sends it, with Brotli.
  it("is under 20 KB compressed", async () => {
    const result = await build({
      configFile: false,
      logLevel: "silent",
      resolve: { alias: { "@": here("../../..") } },
      build: {
        write: false,
        minify: true,
        // Not "es", which keeps its white space.
        lib: { entry: here("./live.ts"), formats: ["iife"], name: "live" },
      },
    });
    const [output] = Array.isArray(result) ? result : [result];
    if (!output || !("output" in output)) throw new Error("Nothing was built");
    const code = output.output
      .map((part) => ("code" in part ? part.code : ""))
      .join("");
    expect(code).toContain("webgl2");
    expect(brotliCompressSync(code).length).toBeLessThan(20 * 1024);
  }, 30_000);
});

describe("the logo's colours in the scene", () => {
  /** The hue of `#rrggbb`, in degrees. */
  const hue = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) =>
      Number.parseInt(hex.slice(at, at + 2), 16),
    );
    const most = Math.max(r, g, b);
    const span = most - Math.min(r, g, b);
    const turn =
      most === r
        ? (g - b) / span
        : most === g
          ? 2 + (b - r) / span
          : 4 + (r - g) / span;
    return (turn * 60 + 360) % 360;
  };
  const css = read("../../../app/(site)/globals.css");
  const token = (name: string) => {
    const value = new RegExp(`--color-${name}: (#[0-9a-f]{6})`, "i").exec(css);
    if (!value?.[1]) throw new Error(`No --color-${name}`);
    return value[1];
  };

  it("keep the hues of the brand tokens", () => {
    const brand = {
      pale: token("turquoise-400"),
      ring: token("turquoise-400"),
      deep: token("teal-700"),
      eye: token("amber-400"),
    } as const;
    for (const name of ["pale", "ring", "deep", "eye"] as const)
      for (const paint of logoPaint[name]) {
        const own = hue(`#${paint.toString(16).padStart(6, "0")}`);
        expect(Math.abs(own - hue(brand[name]))).toBeLessThan(4);
      }
  });
});
