// Reads scene files, and says whether a finished picture still matches its
// source. Used by the studio, the export and the tests. No graphics chip.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { layers, look, themes } from "./pieces.mjs";

/** @typedef {import("./pieces.mjs").Piece} Piece */

const read = (/** @type {string} */ path) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

const libFiles = (/** @type {Piece["world"]} */ world) => [
  "core",
  "shapes",
  "materials",
  "world",
  `world-${world}`,
  "scene",
];

/** The code alone: a new comment or a new line break changes no picture. */
export const codeOnly = (/** @type {string} */ glsl) =>
  glsl
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

/**
 * The scene file: a set of pictures drawn from one scene shares it. A line
 * `#include "x.glsl"` brings in another file of the same folder.
 */
const sceneOf = (/** @type {Piece} */ piece) =>
  read(`./scenes/${piece.scene ?? piece.name}.glsl`).replace(
    /^#include "([\w-]+\.glsl)"$/gm,
    (_, name) => read(`./scenes/${name}`),
  );

const sha = (/** @type {string} */ text) =>
  createHash("sha256").update(text).digest("hex").slice(0, 16);

/**
 * What a picture was made from: the scene file, its size and exposure, the
 * two `look` numbers, which one of a set it is, and the sizes it was given. Not
 * the lib's text (see `look` in pieces.mjs), and not the sample count, which
 * changes the grain but not the picture.
 */
export function sourceHash(/** @type {Piece} */ piece) {
  return sha(
    JSON.stringify([
      codeOnly(sceneOf(piece)),
      layers[piece.layer],
      themes.map((theme) => piece.exposure[theme]),
      look.shared,
      look[piece.world],
      ...(piece.variant ? [piece.variant] : []),
      ...(piece.defines ? [piece.defines] : []),
    ]),
  );
}

/**
 * The whole fragment shader for one piece and theme. `moving` asks for the
 * picture that holds only its moving light (spec 0021.1, AC-R12).
 */
export function shaderFor(
  /** @type {Piece} */ piece,
  /** @type {(typeof themes)[number]} */ theme,
  moving = false,
) {
  const lib = (/** @type {string} */ name) => read(`./studio/lib/${name}.glsl`);
  return [
    "#version 300 es",
    "precision highp float;",
    "precision highp int;",
    theme === "light" ? "#define LIGHT" : "#define DARK",
    moving ? "#define MOVING" : "",
    piece.variant ? `#define VARIANT ${piece.variant}` : "",
    ...Object.entries(piece.defines ?? {}).map(
      ([name, value]) => `#define ${name} ${value}`,
    ),
    ...libFiles(piece.world).map(lib),
    sceneOf(piece),
    lib("trace"),
  ].join("\n");
}
