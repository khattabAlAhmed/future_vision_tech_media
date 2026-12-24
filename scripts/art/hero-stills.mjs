// Draws the home page hero's twelve still pictures (spec 0022) with the
// site's own scene code: `npm run art:hero`, or `npm run art:hero -- saudi`
// for the ones whose name holds that word.
//
// A small server hands the scene's TypeScript modules to a hidden browser with
// the types taken out, the page draws each picture and sends it back, and
// sharp writes it to public/art/hero/ under its weight limit. Run it after any
// change to the world, the camera or the shaders; pictures.test.ts asks for it.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { findBrowser, openHidden, wait } from "./browser.mjs";
import { heroSourceHash, stillsRecord } from "./hero-source.mjs";
import { holdLock } from "./lock.mjs";

const HERO = new URL("../../src/components/hero/", import.meta.url);
const OUT = new URL("../../public/art/hero/", import.meta.url);

/** Drawn at twice the size, so the grain of the soft shadows goes away. */
const FINE = 2;

const page = `<!doctype html><title>drawing</title><script type="module">
import { createScene } from "/landmarks/scene";
import { pictureBudget, pictureFile, pictureName, pictureSize, shiftFor } from "/landmarks/pictures";
const word = new URLSearchParams(location.search).get("only") ?? "";
const say = (path, body, headers) => fetch(path, { method: "POST", body, headers });
try {
  for (const world of ["yemen", "saudi"]) for (const view of ["ltr", "rtl", "phone"]) for (const theme of ["dark", "light"]) {
    const name = pictureName(world, theme, view);
    if (!name.includes(word)) continue;
    const shape = view === "phone" ? "phone" : "wide";
    const { width, height } = pictureSize[shape];
    const frame = { shape, shift: shiftFor[view] ?? 0, width, height, frame: height };
    const canvas = document.createElement("canvas");
    const scene = createScene(canvas, { world, day: theme === "light" ? 1 : 0, view: frame, keep: true });
    if (!scene) throw new Error("This browser has no WebGL2");
    while (scene.status() === "building") await new Promise((done) => setTimeout(done, 50));
    if (scene.status() === "failed") throw new Error("A shader did not build");
    scene.setView(frame, width * ${FINE}, height * ${FINE});
    scene.draw();
    const picture = await new Promise((done) => canvas.toBlob(done, "image/png"));
    scene.free();
    await say("/picture", picture, { "x-name": name, "x-width": width, "x-height": pictureFile[shape].height, "x-page": theme === "light" ? "#f5f3ef" : "#0e1f21", "x-budget": pictureBudget[shape] });
  }
  await say("/done", "");
} catch (error) {
  await say("/done", String(error?.stack ?? error));
}
</script>`;

/** The scene's modules, by the names they import each other with. */
function moduleSource(path) {
  const file = new URL(`.${path}.ts`, HERO);
  return existsSync(file)
    ? stripTypeScriptTypes(readFileSync(file, "utf8"))
    : null;
}

/**
 * The world, then the page's own colour under it. The best quality that fits
 * the budget, as in export.mjs.
 */
async function save(name, png, { width, height, page, budget }) {
  const world = await sharp(png)
    .removeAlpha()
    .resize(width, null, { kernel: "lanczos3" })
    .toBuffer();
  const picture = await sharp({
    create: { width, height, channels: 3, background: page },
  })
    .composite([{ input: world, gravity: "north" }])
    .png()
    .toBuffer();
  for (let quality = 88; quality >= 60; quality -= 4) {
    const file = await sharp(picture)
      .webp({ quality, effort: 6, smartSubsample: true })
      .toBuffer();
    if (file.length > budget) continue;
    writeFileSync(new URL(name, OUT), file);
    console.log(
      `  ${name}  ${(file.length / 1024).toFixed(1)} of ${budget / 1024} KB, quality ${quality}`,
    );
    return;
  }
  throw new Error(`${name} does not fit in ${budget / 1024} KB`);
}

const word = process.argv[2] ?? "";
const browser = findBrowser();
// They all share one graphics chip.
await holdLock("render");
mkdirSync(fileURLToPath(OUT), { recursive: true });

let finish;
const finished = new Promise((resolve) => (finish = resolve));
let saved = 0;
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://hero");
  if (request.method === "POST") {
    const parts = [];
    for await (const part of request) parts.push(part);
    const body = Buffer.concat(parts);
    if (pathname === "/done") finish(body.toString());
    else
      try {
        const { headers } = request;
        await save(String(headers["x-name"]), body, {
          width: Number(headers["x-width"]),
          height: Number(headers["x-height"]),
          page: String(headers["x-page"]),
          budget: Number(headers["x-budget"]),
        });
        saved += 1;
      } catch (error) {
        finish(String(error));
      }
    response.end();
    return;
  }
  const code = pathname === "/" ? null : moduleSource(pathname);
  response.writeHead(pathname === "/" || code ? 200 : 404, {
    "content-type": code ? "text/javascript" : "text/html",
  });
  response.end(pathname === "/" ? page : (code ?? ""));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const hidden = openHidden(
  browser,
  `http://127.0.0.1:${port}/?only=${encodeURIComponent(word)}`,
);

const problem = await Promise.race([
  finished,
  wait(180_000).then(() => "It took more than three minutes"),
]);
await hidden.close();
server.close();
if (problem || !saved) {
  console.error(`Stopped: ${problem || `no picture is called ${word}`}`);
  process.exit(1);
}
// Only a whole set may say that the pictures are up to date.
if (!word)
  writeFileSync(
    stillsRecord,
    `${JSON.stringify({ source: heroSourceHash() }, null, 2)}\n`,
  );
process.exit(0);
