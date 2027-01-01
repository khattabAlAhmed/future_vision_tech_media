// Reads scene files, and says whether a finished picture still matches its
// source. Used by the studio, the export and the tests. No graphics chip.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { layers, look, themes } from "./pieces.mjs";

/** @typedef {import("./pieces.mjs").Piece} Piece */

const read = (/** @type {string} */ path) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

/** A piece with its own tracer brings its own lamps, ground and camera. */
const libFiles = (/** @type {Piece} */ { world, tracer }) => [
  "core",
  "shapes",
  "materials",
  ...(tracer ? [] : ["world", `world-${world}`, "scene"]),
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

/** A line `#include "x.glsl"` brings in another file of the same folder. */
const withIncludes = (/** @type {string} */ glsl) =>
  glsl.replace(
    /^#include "([\w-]+\.glsl)"$/gm,
    (_, /** @type {string} */ name) => sceneFile(name),
  );
const sceneFile = (/** @type {string} */ name) =>
  /** @type {string} */ (withIncludes(read(`./scenes/${name}`)));

/** The scene file: a set of pictures drawn from one scene shares it. */
const sceneOf = (/** @type {Piece} */ piece) =>
  sceneFile(`${piece.scene ?? piece.name}.glsl`);

/** The scene of a piece while it is made (`film` in pieces.mjs). */
const stagesOf = (/** @type {Piece} */ piece) =>
  sceneFile(`stages/${piece.name}.glsl`);

const sha = (/** @type {string} */ text) =>
  createHash("sha256").update(text).digest("hex").slice(0, 16);

/**
 * What a picture was made from: the scene file, its size and exposure, the
 * two `look` numbers, which one of a set it is, the sizes it was given, and what
 * else makes it (its own tracer, the data it reads, how its light is kept). Not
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
      ...(piece.tracer ? [piece.tracer, piece.textures, piece.light] : []),
    ]),
  );
}

/**
 * What the frames of a film were made from. It is apart from the hash above:
 * a change to a film never marks a finished picture as out of date.
 */
export function filmHash(/** @type {Piece} */ piece) {
  return sha(
    JSON.stringify([
      codeOnly(stagesOf(piece)),
      layers[piece.layer],
      themes.map((theme) => piece.exposure[theme]),
      look.shared,
      look[piece.world],
    ]),
  );
}

/**
 * The whole fragment shader for one piece and theme. `moving` asks for the
 * picture that holds only its moving light (spec 0021.1, AC-R12), `film` for
 * the piece while it is made.
 */
export function shaderFor(
  /** @type {Piece} */ piece,
  /** @type {(typeof themes)[number]} */ theme,
  moving = false,
  film = false,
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
    // How far it is made, and the step of its loop, set for each frame.
    film ? "uniform float T, RUN;" : "",
    ...libFiles(piece).map(lib),
    film ? stagesOf(piece) : sceneOf(piece),
    lib(piece.tracer ?? "trace"),
  ].join("\n");
}
