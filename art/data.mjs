// The pictures of numbers that a scene reads as textures (`textures` in
// pieces.mjs). Every one has the same form: four integers (width, height, 1 if
// it repeats, 0), then red, green, blue and alpha as floats, bottom row first.

import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { windowDistances } from "./room-window.mjs";

const windowName = /^window-(\w+)$/;

/** The bytes of one of them. The windows are worked out here, the rest by art/film/ and art/piles/. */
export function dataFor(name) {
  const [, window] = windowName.exec(name) ?? [];
  if (window) {
    const { width, height, data } = windowDistances(window);
    const head = new Int32Array([width, height, 0, 0]);
    return Buffer.concat([Buffer.from(head.buffer), Buffer.from(data.buffer)]);
  }
  const path = fileURLToPath(
    new URL(`./masters/data/${name}.f32`, import.meta.url),
  );
  if (!existsSync(path))
    throw new Error(
      `${name}.f32 is not made yet. See art/README.md, The film and The shop`,
    );
  return readFileSync(path);
}
