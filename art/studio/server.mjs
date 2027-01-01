// The render studio's server (spec 0021.1, AC-R1). A developer tool: it runs
// on this machine only and is never part of the site.
//
//   npm run art:studio   then open http://localhost:8123/batch?only=web
//
// Security: it listens on 127.0.0.1 only, answers only to its own address (so
// another site cannot reach it by pointing a name here), serves a fixed list
// of files, and writes only its own few files per piece in art/pieces.mjs.

import {
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

import { dataFor } from "../data.mjs";
import { layers, pieces, themes } from "../pieces.mjs";
import { filmHash, shaderFor, sourceHash } from "../source.mjs";

const PORT = 8123;
const hosts = [`127.0.0.1:${PORT}`, `localhost:${PORT}`];
const origins = hosts.map((host) => `http://${host}`);
const MAX_BYTES = 40 * 1024 * 1024;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

/** The only files it serves, by address. */
const files = {
  "/": ["./index.html", "text/html; charset=utf-8"],
  "/batch": ["./index.html", "text/html; charset=utf-8"],
  "/studio.js": ["./studio.js", "text/javascript; charset=utf-8"],
  "/renderer.js": ["./renderer.js", "text/javascript; charset=utf-8"],
  "/light.js": ["./light.js", "text/javascript; charset=utf-8"],
  "/webgl.js": ["./webgl.js", "text/javascript; charset=utf-8"],
};

// The list is read once, at the start. Scenes and the lib are read every time.
const listFiles = ["../pieces.mjs", "../source.mjs"].map(here);
const listAge = () =>
  Math.max(...listFiles.map((path) => statSync(path).mtimeMs));
const startedWith = listAge();

class Refused extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** A piece and theme from the list, or a refusal. Names never reach a path unless they are in it. */
function pick(params) {
  const piece = pieces.find((item) => item.name === params.get("piece"));
  const theme = themes.find((item) => item === params.get("theme"));
  if (!piece || !theme) throw new Refused(404, "No such piece or theme");
  const moving = params.has("moving");
  if (moving && !piece.moving)
    throw new Refused(404, "This piece has no moving light");
  const film = params.has("film");
  if (film && !piece.film) throw new Refused(404, "This piece has no film");
  return { piece, theme, moving, film };
}

async function bodyOf(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Refused(413, "Too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Written beside and moved into place, so a stopped save never leaves half a file. */
function writeWhole(path, data) {
  writeFileSync(`${path}.tmp`, data);
  renameSync(`${path}.tmp`, path);
}

/** Where a picture of this size belongs: finished masters, or drafts. */
function folderFor(piece, width, height) {
  const size = layers[piece.layer];
  const master = width === size.width && height === size.height;
  const folder = here(master ? "../masters/" : "../masters/drafts/");
  mkdirSync(folder, { recursive: true });
  return { master, folder };
}

/** The end of a file's name for the second picture or the numbers of a piece. */
function endOf(params, key, allowed) {
  const wanted = params.get(key);
  const found = allowed.find((item) => item === wanted);
  if (wanted !== null && !found) throw new Refused(404, `No such ${key}`);
  return !found || found === allowed[0] ? "" : `-${found}`;
}

/** Light as numbers, for a piece with `floats`: beside its picture, as .f32. */
async function saveNumbers(request, params) {
  const { piece, theme } = pick(params);
  if (!piece.floats) throw new Refused(404, "This piece keeps no numbers");
  const kind = endOf(params, "kind", ["light", "color", "normal"]);
  const body = await bodyOf(request);
  const [width, height] = [body.readInt32LE(0), body.readInt32LE(4)];
  if (body.length !== 16 + width * height * 16)
    throw new Refused(400, "Not a picture of numbers");
  const { folder } = folderFor(piece, width, height);
  writeWhole(`${folder}${piece.name}-${theme}${kind}.f32`, body);
  return "kept";
}

/** The body is one line of JSON (what was drawn, and how), then the PNG. */
async function save(request, params) {
  const { piece, theme, moving, film } = pick(params);
  const part = endOf(params, "part", piece.light?.parts ?? []);
  const body = await bodyOf(request);
  const split = body.indexOf(10);
  const image = body.subarray(split + 1);
  if (split < 0 || !image.subarray(0, 8).equals(PNG))
    throw new Refused(400, "Not a PNG");
  let info;
  try {
    info = JSON.parse(body.subarray(0, split).toString("utf8"));
  } catch {
    throw new Refused(400, "Not a render");
  }
  const width = image.readUInt32BE(16);
  const height = image.readUInt32BE(20);
  const number = (value) => (Number.isFinite(value) ? value : null);
  const { master, folder } = folderFor(piece, width, height);
  if (film) {
    const frame = params.get("frame") ?? "";
    if (!/^(rest|(f|run)-\d{1,3})$/.test(frame))
      throw new Refused(404, "No such frame");
    const frames = `${folder}stages/${piece.name}-${theme}/`;
    mkdirSync(frames, { recursive: true });
    writeWhole(`${frames}${frame}.png`, image);
    return `frame ${frame} ${image.length}`;
  }
  const name = `${piece.name}-${theme}${part}${moving ? "-moving" : ""}`;
  writeWhole(`${folder}${name}.png`, image);
  writeWhole(
    `${folder}${name}.json`,
    `${JSON.stringify(
      {
        source: String(info.source).slice(0, 64),
        width,
        height,
        samples: number(info.samples),
        seconds: number(info.seconds),
        fill: number(info.fill),
      },
      null,
      2,
    )}\n`,
  );
  return `${master ? "master" : "draft"} ${name} ${image.length}`;
}

async function answer(request) {
  if (!hosts.includes(request.headers.host ?? ""))
    throw new Refused(403, "Wrong address");
  // A picture already being drawn may still be saved: it carries the hash of
  // the scene it was drawn from.
  if (request.method !== "PUT" && listAge() !== startedWith)
    throw new Refused(409, "art/pieces.mjs changed. Restart the studio");
  const url = new URL(request.url ?? "/", origins[0]);

  const saving = { "/save": save, "/numbers": saveNumbers }[url.pathname];
  if (request.method === "PUT" && saving) {
    if (!origins.includes(request.headers.origin ?? ""))
      throw new Refused(403, "Saves come from the studio page only");
    return {
      type: "text/plain",
      body: await saving(request, url.searchParams),
    };
  }
  if (request.method !== "GET") throw new Refused(405, "Not allowed");

  if (url.pathname === "/pieces")
    return {
      type: "application/json",
      body: JSON.stringify({ pieces, layers, themes }),
    };
  if (url.pathname === "/data") {
    const names = pieces.flatMap((piece) =>
      Object.values(piece.textures ?? {}),
    );
    const name = names.find((item) => item === url.searchParams.get("name"));
    if (!name) throw new Refused(404, "No such data");
    return { type: "application/octet-stream", body: dataFor(name) };
  }
  if (url.pathname === "/shader") {
    const { piece, theme, moving, film } = pick(url.searchParams);
    return {
      type: "application/json",
      body: JSON.stringify({
        source: film ? filmHash(piece) : sourceHash(piece),
        glsl: shaderFor(piece, theme, moving, film),
      }),
    };
  }
  const file = Object.hasOwn(files, url.pathname) ? files[url.pathname] : null;
  if (!file) throw new Refused(404, "Not found");
  return { type: file[1], body: readFileSync(here(file[0])) };
}

createServer(async (request, response) => {
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Content-Security-Policy":
      "default-src 'self'; style-src 'unsafe-inline'; img-src 'self' blob:; frame-ancestors 'none'",
  };
  try {
    const { type, body } = await answer(request);
    response.writeHead(200, { ...headers, "Content-Type": type });
    response.end(body);
  } catch (error) {
    const status = error instanceof Refused ? error.status : 500;
    if (status === 500) console.error(error);
    response.writeHead(status, { ...headers, "Content-Type": "text/plain" });
    response.end(status === 500 ? "Something broke" : error.message);
  }
}).listen(PORT, "127.0.0.1", () => {
  console.log(`The render studio is at http://localhost:${PORT}`);
});
