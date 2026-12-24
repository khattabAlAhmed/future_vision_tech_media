// Offline content server, for local development only.
//
// Stands in for the Sanity HTTP API when no Sanity project is connected: it
// answers GROQ queries from a seed file with groq-js (the same engine the
// Sanity CLI uses), and serves the seed's images and files, cropped and
// resized the way the Sanity CDN does. Point the site at it with
// NEXT_PUBLIC_SANITY_API_HOST (see .env.example). Never used on Vercel.
//
//   node scripts/offline-sanity.mjs                 # seed/seed.ndjson (tests)
//   node scripts/offline-sanity.mjs --seed showcase # seed/showcase.ndjson
//
// Read only: it never writes back to the seed.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { evaluate, parse } from "groq-js";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({
  options: {
    seed: { type: "string", default: process.env.OFFLINE_SEED ?? "seed" },
    port: {
      type: "string",
      default: process.env.OFFLINE_SANITY_PORT ?? "3333",
    },
  },
});

const seedFile = join(root, "seed", `${args.seed}.ndjson`);
const seedDir = dirname(seedFile);
const port = Number(args.port);

/** Asset id → { path, mime, ext } for every uploaded file. */
const files = new Map();

const mimeByExt = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  webm: "video/webm",
};

// `image@file://./assets/x.png` → an uploaded asset document, as the
// importer does, with the size and blurred preview the CDN would compute.
async function uploadAsset(spec, assets) {
  const match = /^(image|file)@file:\/\/(.+)$/.exec(spec);
  if (!match) throw new Error(`Unknown _sanityAsset: ${spec}`);
  const [, kind, rel] = match;
  const path = resolve(seedDir, rel);
  const bytes = readFileSync(path);
  const sha1 = createHash("sha1").update(bytes).digest("hex");
  const ext = extname(path).slice(1).toLowerCase();

  if (kind === "file") {
    const id = `file-${sha1}-${ext}`;
    files.set(id, { path, mime: mimeByExt[ext] ?? "application/octet-stream" });
    assets.set(id, {
      _id: id,
      _type: "sanity.fileAsset",
      extension: ext,
      mimeType: mimeByExt[ext],
      // Sanity's host kept in the path: the Web Vitals checks find the hero
      // clip's requests by `cdn.sanity.io/files/`.
      url: `http://localhost:${port}/cdn.sanity.io/files/offline/${sha1}.${ext}`,
    });
    return id;
  }

  const meta = await sharp(bytes).metadata();
  const width = meta.width ?? 1;
  const height = meta.height ?? 1;
  const id = `image-${sha1}-${width}x${height}-${ext}`;
  if (!assets.has(id)) {
    const blur = await sharp(bytes)
      .resize(20)
      .blur()
      .jpeg({ quality: 50 })
      .toBuffer();
    files.set(`${sha1}-${width}x${height}.${ext}`, {
      path,
      mime: mimeByExt[ext],
    });
    assets.set(id, {
      _id: id,
      _type: "sanity.imageAsset",
      extension: ext,
      mimeType: mimeByExt[ext],
      url: `http://localhost:${port}/images/offline/${sha1}-${width}x${height}.${ext}`,
      metadata: {
        _type: "sanity.imageMetadata",
        dimensions: { width, height, aspectRatio: width / height },
        lqip: `data:image/jpeg;base64,${blur.toString("base64")}`,
      },
    });
  }
  return id;
}

async function upload(value, assets) {
  if (Array.isArray(value)) {
    return Promise.all(value.map((item) => upload(item, assets)));
  }
  if (typeof value !== "object" || value === null) return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === "_sanityAsset") {
      out.asset = {
        _type: "reference",
        _ref: await uploadAsset(child, assets),
      };
    } else {
      out[key] = await upload(child, assets);
    }
  }
  return out;
}

async function loadDataset() {
  const assets = new Map();
  const lines = readFileSync(seedFile, "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "");
  const docs = [];
  for (const line of lines) docs.push(await upload(JSON.parse(line), assets));
  return [...docs, ...assets.values()].map((doc) => ({
    _createdAt: "2026-01-01T00:00:00Z",
    _updatedAt: "2026-01-01T00:00:00Z",
    _rev: "offline",
    ...doc,
  }));
}

const dataset = await loadDataset();

function readParams(searchParams) {
  const params = {};
  for (const [key, raw] of searchParams) {
    if (!key.startsWith("$")) continue;
    params[key.slice(1)] = JSON.parse(raw);
  }
  return params;
}

async function runQuery(query, params, perspective) {
  const documents =
    perspective === "drafts" || perspective === "previewDrafts"
      ? dataset
      : dataset.filter((doc) => !doc._id.startsWith("drafts."));
  const tree = parse(query, { params });
  const value = await evaluate(tree, { dataset: documents, params });
  return value.get();
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    ...headers,
  });
  res.end(body);
}

function sendJson(res, status, data) {
  send(res, status, JSON.stringify(data), {
    "content-type": "application/json; charset=utf-8",
  });
}

const imageCache = new Map();

// The CDN transforms the site uses: rect (crop), w, h, fit=crop, auto=format, q.
async function serveImage(req, res, name, searchParams) {
  const entry = files.get(name);
  if (!entry) return send(res, 404, "Not found");
  const accept = req.headers.accept ?? "";
  const auto = searchParams.get("auto") === "format";
  const format =
    auto && accept.includes("image/avif")
      ? "avif"
      : auto && accept.includes("image/webp")
        ? "webp"
        : null;
  const key = `${name}?${searchParams}#${format}`;
  let out = imageCache.get(key);
  if (!out) {
    let image = sharp(readFileSync(entry.path));
    const rect = searchParams.get("rect");
    if (rect) {
      const [left, top, width, height] = rect.split(",").map(Number);
      image = image.extract({ left, top, width, height });
    }
    const w = Number(searchParams.get("w")) || undefined;
    const h = Number(searchParams.get("h")) || undefined;
    if (w || h)
      image = image.resize(w, h, { fit: "cover", withoutEnlargement: false });
    const quality = Number(searchParams.get("q")) || 75;
    if (format === "avif") image = image.avif({ quality: quality - 20 });
    else if (format === "webp") image = image.webp({ quality });
    out = {
      body: await image.toBuffer(),
      mime: format ? `image/${format}` : entry.mime,
    };
    imageCache.set(key, out);
  }
  send(res, 200, out.body, {
    "content-type": out.mime,
    "cache-control": "public, max-age=31536000, immutable",
    vary: "Accept",
  });
}

function serveFile(req, res, name) {
  const id = `file-${name.replace(".", "-")}`;
  const entry = files.get(id);
  if (!entry) return send(res, 404, "Not found");
  const body = readFileSync(entry.path);
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? "");
  if (range) {
    const start = Number(range[1]);
    const end = range[2] ? Number(range[2]) : body.length - 1;
    return send(res, 206, body.subarray(start, end + 1), {
      "content-type": entry.mime,
      "content-range": `bytes ${start}-${end}/${body.length}`,
      "accept-ranges": "bytes",
    });
  }
  send(res, 200, body, {
    "content-type": entry.mime,
    "accept-ranges": "bytes",
  });
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return send(res, 204, "");
    const url = new URL(req.url ?? "/", `http://localhost:${port}`);
    const parts = url.pathname.split("/").filter(Boolean);

    // /v<apiVersion>/data/query/<dataset>
    if (parts[1] === "data" && parts[2] === "query") {
      let query = url.searchParams.get("query");
      let params = readParams(url.searchParams);
      let perspective = url.searchParams.get("perspective") ?? "published";
      if (req.method === "POST") {
        const body = JSON.parse(await readBody(req));
        query = body.query;
        params = body.params ?? {};
        perspective = body.perspective ?? perspective;
      }
      const started = performance.now();
      const result = await runQuery(query ?? "", params, perspective);
      return sendJson(res, 200, {
        query,
        result: result ?? null,
        ms: Math.round(performance.now() - started),
      });
    }

    // /images/<project>/<dataset>/<sha1>-<w>x<h>.<ext>
    if (parts[0] === "images" && parts.length === 4) {
      return await serveImage(req, res, parts[3], url.searchParams);
    }
    // /cdn.sanity.io/files/<project>/<sha1>.<ext>
    if (parts[0] === "cdn.sanity.io" && parts[1] === "files") {
      return serveFile(req, res, parts.at(-1));
    }

    sendJson(res, 404, { error: "Not found", path: url.pathname });
  } catch (error) {
    console.error(error);
    sendJson(res, 400, {
      error: {
        description: error instanceof Error ? error.message : String(error),
      },
    });
  }
});

server.listen(port, () => {
  console.log(
    `Offline content: ${dataset.length} documents from seed/${args.seed}.ndjson on http://localhost:${port}`,
  );
});
