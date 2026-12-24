// Which code the hero's still pictures were drawn from (spec 0022), so a test
// can say when they are older than the scene. The files that decide the look
// only: how the scene is driven changes no picture.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { codeOnly } from "../../art/source.mjs";

const files = [
  "landmarks/pieces.ts",
  "landmarks/world.ts",
  "landmarks/world-yemen.ts",
  "landmarks/world-saudi.ts",
  "landmarks/math.ts",
  "landmarks/mesh.ts",
  "landmarks/camera.ts",
  "landmarks/pictures.ts",
  "landmarks/shaders.ts",
  "v3d/geometry.ts",
];

/** Where the hash of the committed pictures is kept. */
export const stillsRecord = new URL("./hero-stills.json", import.meta.url);

export const heroSourceHash = () =>
  createHash("sha256")
    .update(
      files
        .map((file) =>
          codeOnly(
            readFileSync(
              new URL(`../../src/components/hero/${file}`, import.meta.url),
              "utf8",
            ),
          ),
        )
        .join("\n"),
    )
    .digest("hex")
    .slice(0, 16);
