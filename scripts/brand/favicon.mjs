// Remakes src/app/favicon.ico (16, 32 and 48 px) from src/app/icon.svg (spec
// 0020.4, AC-Y6). Run by hand when the mark changes, and commit the result:
//   npx vitest run src/lib/brand -u && node scripts/brand/favicon.mjs
// Needs `sharp`, which a dependency already installs.
import { readFile, writeFile } from "node:fs/promises";

import sharp from "sharp";

const app = new URL("../../src/app/", import.meta.url);
const svg = await readFile(new URL("icon.svg", app), "utf8");
const ring = /stroke-width="[\d.]+"/;
if (!ring.test(svg)) throw new Error("icon.svg has no ring to thicken.");

const images = await Promise.all(
  [16, 32, 48].map(async (size) => {
    // At 16 px the ring would be half a pixel, so it is drawn heavier.
    const source = size === 16 ? svg.replace(ring, 'stroke-width="0.11"') : svg;
    const png = await sharp(Buffer.from(source), { density: 600 })
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toBuffer();
    return { size, png };
  }),
);

// The ICO container: a 6 byte header, a 16 byte entry per image, then the
// PNG files as they are.
const header = Buffer.alloc(6 + images.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach(({ size, png }, index) => {
  const entry = 6 + index * 16;
  header.writeUInt8(size, entry);
  header.writeUInt8(size, entry + 1);
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(png.length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += png.length;
});

const ico = Buffer.concat([header, ...images.map(({ png }) => png)]);
await writeFile(new URL("favicon.ico", app), ico);
console.log(`favicon.ico: ${ico.length} bytes, 16, 32 and 48 px`);
