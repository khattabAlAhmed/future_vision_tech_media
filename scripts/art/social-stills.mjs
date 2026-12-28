// Draws the still pictures of the Social media page (spec 0023.8) with the
// page's own code: the house at the start of the month, with every lamp out
// and in the report, wide and for phones, and the four small panes of
// coloured glass. `node scripts/art/social-stills.mjs`.
//
// A small server hands the page's TypeScript modules to a hidden browser with
// the types taken out, the browser adds up the layers in public/art/social/
// and sends each picture back, and sharp writes both of its files under their
// weight limit. The panes are cut from the near window. Run it after a change
// to the layers, the shader or the first month, or the still and the live
// picture over it will no longer be the same.

import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import {
  closePictures,
  lights,
  panesPicture,
  pictureBudgets,
  stillPictures,
} from "../../src/components/services/social-media/pictures.ts";
import { findBrowser, openHidden, wait } from "./browser.mjs";
import { holdLock } from "./lock.mjs";
import { Stop, writePicture } from "./page-art.mjs";

const SERVICES = new URL("../../src/components/services/", import.meta.url);
const PUBLIC = new URL("../../public/", import.meta.url);

const page = `<!doctype html><title>drawing</title><script type="module">
import { lightHouse } from "/social-media/house-engine.ts";
import { cueLamp, dusks, flameOf, newLamps, stepLamps } from "/social-media/lamps.ts";
import { stillPictures, stillReach } from "/social-media/pictures.ts";
import { firstMonths } from "/social-media/plan.ts";
import { strengthOf } from "/social-media/report-state.ts";
const say = (path, body, name = "") => fetch(path, { method: "POST", body, headers: { "x-name": name } });
const { launch } = firstMonths;
const stills = {
  night: { month: [], dusk: dusks.stage },
  stage: { month: launch, dusk: dusks.stage },
  report: { month: launch, dusk: dusks.report, strength: (post) => strengthOf("reach", post) },
};
const { from, to } = stillReach;
const parts = { wide: [from, 0, to - from, 1], phone: [0, 0, 1, 1] };
try {
  for (const view of ["wide", "phone"]) {
    const { width, height } = stillPictures.stage[view].webp;
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const light = await lightHouse(canvas, view);
    if (!light) throw new Error("This browser has no WebGL");
    for (const [name, { month, dusk, strength }] of Object.entries(stills)) {
      const lamps = newLamps();
      for (const post of month) {
        const flame = flameOf(post, strength?.(post));
        cueLamp(lamps[post.day - 1], [{ lasts: 0, to: flame.strength, flame }], 0);
      }
      stepLamps(lamps, 1, 0, true);
      // Asked for in the same breath, before the browser clears the canvas.
      light.draw(parts[view], lamps, dusk, 0);
      const picture = await new Promise((done) => canvas.toBlob(done, "image/png"));
      await say("/picture", picture, name + "/" + view);
    }
    light.free();
  }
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
  const [still, view] = name.split("/");
  const picture = stillPictures[still][view];
  const { data, info } = await sharp(png)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = picture.webp;
  if (info.width !== width || info.height !== height)
    throw new Stop(`${name} is ${info.width} by ${info.height}`);
  await writePicture(picture, data, 3, pictureBudgets.still[view]);
}

const linear = (value) => (value / 255) ** 2.2;

/** The half moon of the near window in the light of each kind, side by side. */
async function savePanes() {
  const { window: wall, glow } = closePictures;
  const { cells, webp } = panesPicture;
  const { height } = webp;
  const width = webp.width / cells;
  const [left, top, across, down] = wall.moon;
  const moon = {
    left: Math.round(left * wall.width),
    top: Math.round(top * wall.height),
    width: Math.round(across * wall.width),
    height: Math.round(down * wall.height),
  };
  const cut = async ({ src }) =>
    sharp(
      await sharp(fileURLToPath(new URL(`.${src}`, PUBLIC)))
        .extract(moon)
        .png()
        .toBuffer(),
    ).resize(width, height, { fit: "fill" });
  const stone = await (await cut(wall)).ensureAlpha().raw().toBuffer();
  const lamp = await (await cut(glow)).removeAlpha().raw().toBuffer();
  const panes = Buffer.alloc(webp.width * height * 4);
  Object.values(lights).forEach(({ color }, cell) => {
    const tint = color.map(linear);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const from = y * width + x;
        const to = (y * webp.width + cell * width + x) * 4;
        const level = linear(lamp[from * 3]);
        const hot = Math.max(0, level - 0.55) / 2;
        tint.forEach((part, i) => {
          const light =
            linear(stone[from * 4 + i]) / 2 + level * 1.5 * (part + hot);
          panes[to + i] = 255 * Math.min(1, light) ** (1 / 2.2);
        });
        panes[to + 3] = stone[from * 4 + 3];
      }
  });
  await writePicture(panesPicture, panes, 4, pictureBudgets.small);
}

const browser = findBrowser();
// All share one graphics chip, and the layers may not change halfway. The long
// wait comes first, so nobody waits for the second lock meanwhile.
await holdLock("render");
await holdLock("export");
await savePanes();

let finish;
const finished = new Promise((resolve) => (finish = resolve));
let saved = 0;
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://social");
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
if (problem || saved !== Object.keys(stillPictures).length * 2) {
  console.error(`Stopped: ${problem || `only ${saved} pictures came back`}`);
  process.exit(1);
}
process.exit(0);
