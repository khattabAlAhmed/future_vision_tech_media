// Draws the first frame of the Photography and video production page (spec
// 0023.7) with the page's own code: wide, for phones, and close in each of
// the four looks. `node scripts/art/film-stills.mjs`.
//
// A small server hands the page's TypeScript modules to a hidden browser with
// the types taken out, the browser adds up the layers in public/art/film/ and
// sends each picture back, and sharp writes both of its files under their
// weight limit. Run it after a change to the layers, the shaders or the first
// shot, or the still and the live picture over it will no longer be the same.

import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";

import sharp from "sharp";

import {
  looksPicture,
  pictureBudgets,
  stagePictures,
} from "../../src/components/services/video-production/pictures.ts";
import { findBrowser, openHidden, wait } from "./browser.mjs";
import { holdLock } from "./lock.mjs";
import { Stop, writePicture } from "./page-art.mjs";

const SERVICES = new URL("../../src/components/services/", import.meta.url);
const PUBLIC = new URL("../../public/", import.meta.url);

const pictures = {
  stage: stagePictures.wide,
  "stage-phone": stagePictures.phone,
  looks: looksPicture,
};

const page = `<!doctype html><title>drawing</title><script type="module">
import { createFilm } from "/video-production/film-engine.ts";
import { frameOf, lookWidth, mixOf } from "/video-production/frame-state.ts";
import { closeView } from "/video-production/frame-view.ts";
import { lenses, looksPicture, stagePictures } from "/video-production/pictures.ts";
import { firstShot, lookNames } from "/video-production/shot-state.ts";
const say = (path, body, name = "") => fetch(path, { method: "POST", body, headers: { "x-name": name } });
const sheet = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
const send = async (name, canvas) => say("/picture", await new Promise((done) => canvas.toBlob(done, "image/png")), name);
try {
  const frame = frameOf(firstShot);
  const loaded = async (isSmall) => {
    const film = createFilm(sheet(1440, 1080), { isSmall });
    if (!film) throw new Error("This browser has no WebGL");
    await film.load(firstShot.lens);
    return film;
  };
  const still = async (film, name, { webp }) => {
    const canvas = sheet(webp.width, webp.height);
    film.print(canvas, frame);
    await send(name, canvas);
  };
  // The phone's layers are framed a little wider, so its still comes from them.
  const phone = await loaded(true);
  await still(phone, "stage-phone", stagePictures.phone);
  phone.free();
  const film = await loaded(false);
  await still(film, "stage", stagePictures.wide);
  const { width, height } = looksPicture.webp;
  const cell = width / looksPicture.cells;
  const view = closeView(lenses[firstShot.lens].glass, lookWidth, cell / height);
  const row = sheet(width, height);
  lookNames.forEach((look, i) => {
    const one = sheet(cell, height);
    film.print(one, frame, view, mixOf(look));
    row.getContext("2d").drawImage(one, i * cell, 0);
  });
  await send("looks", row);
  film.free();
  await say("/done", "");
} catch (error) {
  await say("/done", String(error?.stack ?? error));
}
</script>`;

/** A module of the page, a layer of the picture, or nothing. */
function fileFor(path) {
  const isModule = path.endsWith(".ts");
  const file = new URL(`.${path}`, isModule ? SERVICES : PUBLIC);
  if (!existsSync(file)) return null;
  const bytes = readFileSync(file);
  return isModule
    ? { type: "text/javascript", body: stripTypeScriptTypes(String(bytes)) }
    : { type: "image/webp", body: bytes };
}

async function save(name, png) {
  const picture = pictures[name];
  const { data, info } = await sharp(png)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = picture.webp;
  if (info.width !== width || info.height !== height)
    throw new Stop(`${name} is ${info.width} by ${info.height}`);
  await writePicture(picture, data, 3, pictureBudgets.still);
}

const browser = findBrowser();
// All share one graphics chip, and the layers may not change halfway. The long
// wait comes first, so nobody waits for the second lock meanwhile.
await holdLock("render");
await holdLock("export");

let finish;
const finished = new Promise((resolve) => (finish = resolve));
let saved = 0;
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://film");
  if (request.method === "POST") {
    const parts = [];
    for await (const part of request) parts.push(part);
    const body = Buffer.concat(parts);
    if (pathname === "/done") finish(body.toString());
    else
      try {
        await save(String(request.headers["x-name"]), body);
        saved += 1;
      } catch (error) {
        finish(error instanceof Stop ? error.message : String(error?.stack));
      }
    response.end();
    return;
  }
  const file =
    pathname === "/" ? { type: "text/html", body: page } : fileFor(pathname);
  response.writeHead(file ? 200 : 404, {
    "content-type": file?.type ?? "text/plain",
  });
  response.end(file?.body ?? "");
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const hidden = openHidden(browser, `http://127.0.0.1:${port}/`);

const problem = await Promise.race([
  finished,
  wait(120_000).then(() => "It took more than two minutes"),
]);
await hidden.close();
server.close();
if (problem || saved !== Object.keys(pictures).length) {
  console.error(`Stopped: ${problem || `only ${saved} pictures came back`}`);
  process.exit(1);
}
process.exit(0);
