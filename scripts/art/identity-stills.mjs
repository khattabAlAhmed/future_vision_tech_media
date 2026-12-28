// Draws the first view of the Brand identity page (spec 0023.6): the room in
// Arabic and in English, wide and for phones, each as AVIF and WebP. Run it
// with `node scripts/art/identity-stills.mjs`, or with a word such as `phone`
// for the pictures whose name holds it.
//
// The page's own engine draws them in a hidden browser, so the live picture
// starts exactly where the still one ends. Run it after any change to the
// room's layers, its prints or its light. It needs the network once, for the
// typeface of the card.

import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { basename } from "node:path";

import sharp from "sharp";

import {
  pictureBudgets,
  roomViews,
} from "../../src/components/services/brand-identity/pictures.ts";
import { findBrowser, openHidden, wait } from "./browser.mjs";
import { holdLock } from "./lock.mjs";
import { writePicture } from "./page-art.mjs";

const SERVICES = new URL("../../src/components/services/", import.meta.url);
const PUBLIC = new URL("../../public/", import.meta.url);

/** Drawn at twice the size and made smaller, so every edge is smooth. */
const FINE = 2;

/** Every picture: its name, its view and its language. */
const stills = Object.entries(roomViews).flatMap(([view, { still }]) =>
  Object.entries(still).map(([locale, picture]) => ({
    name: basename(picture.avif.src, ".avif"),
    view,
    locale,
    picture,
    width: picture.avif.width,
    height: picture.avif.height,
  })),
);
const word = process.argv[2] ?? "";
const chosen = stills.filter(({ name }) => name.includes(word));
if (!chosen.length) {
  console.error(
    `No picture called ${word}. There is ${stills.map(({ name }) => name).join(", ")}`,
  );
  process.exit(1);
}

const page = `<!doctype html><title>drawing</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@500&display=block">
<script type="module">
import { firstIdentity } from "/brand-identity/glass";
import { openRoom } from "/brand-identity/room-engine";
import { identityWords } from "/brand-identity/words";
const say = (path, body) => fetch(path, { method: "POST", body });
try {
  for (const { name, view, locale, width, height } of ${JSON.stringify(chosen.map(({ name, view, locale, width, height }) => ({ name, view, locale, width, height })))}) {
    const { trade } = identityWords[locale].room.bench;
    const faces = await document.fonts.load("500 40px Alexandria", trade);
    if (!faces.length) throw new Error("The typeface did not load");
    const canvas = document.createElement("canvas");
    const room = await openRoom({
      canvas,
      view,
      identity: firstIdentity,
      words: { language: locale, trade, font: "Alexandria" },
      level: () => "still",
      size: () => [width * ${FINE}, height * ${FINE}],
      onLost: () => {},
      onRestored: () => {},
      signal: new AbortController().signal,
    });
    if (!room) throw new Error("This browser has no WebGL");
    const picture = await new Promise((done) => canvas.toBlob(done, "image/png"));
    room.close();
    await say("/picture/" + name, picture);
  }
  await say("/done", "");
} catch (error) {
  await say("/done", String(error?.stack ?? error));
}
</script>`;

/** A module by the name another one imports it with, its types taken out. */
function moduleSource(path) {
  const file = new URL(
    `.${path}${path.endsWith(".ts") ? "" : ".ts"}`,
    SERVICES,
  );
  return existsSync(file)
    ? stripTypeScriptTypes(readFileSync(file, "utf8"))
    : null;
}

/** What the page asks for: itself, the room's layers and the engine. */
function answer(path) {
  if (path === "/") return ["text/html", page];
  if (path.startsWith("/art/identity/")) {
    const file = new URL(`.${path}`, PUBLIC);
    return existsSync(file) ? ["image/webp", readFileSync(file)] : null;
  }
  const code = moduleSource(path);
  return code === null ? null : ["text/javascript", code];
}

async function save(name, png) {
  const still = stills.find((each) => each.name === name);
  if (!still) throw new Error(`No picture is called ${name}`);
  const { picture, width, height } = still;
  const pixels = await sharp(png)
    .removeAlpha()
    .resize(width, height, { kernel: "lanczos3" })
    .raw()
    .toBuffer();
  await writePicture(picture, pixels, 3, pictureBudgets.still);
}

const browser = findBrowser();
// They all share one graphics chip.
await holdLock("render");

let finish;
const finished = new Promise((resolve) => (finish = resolve));
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://identity");
  if (request.method === "POST") {
    const parts = [];
    for await (const part of request) parts.push(part);
    const body = Buffer.concat(parts);
    if (pathname === "/done") finish(body.toString());
    else
      try {
        await save(pathname.replace("/picture/", ""), body);
      } catch (error) {
        finish(String(error));
      }
    response.end();
    return;
  }
  const [type, body] = answer(pathname) ?? [];
  response.writeHead(type ? 200 : 404, {
    "content-type": type ?? "text/plain",
  });
  response.end(body ?? "");
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const hidden = openHidden(
  browser,
  `http://127.0.0.1:${server.address().port}/`,
);
const problem = await Promise.race([
  finished,
  wait(120_000).then(() => "It took more than two minutes"),
]);
await hidden.close();
server.close();
if (problem) {
  console.error(`Stopped: ${problem}`);
  process.exit(1);
}
process.exit(0);
