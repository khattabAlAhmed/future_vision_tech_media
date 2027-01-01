// The studio page:
//   /                                 lists the pieces
//   /?piece=web&theme=dark            draws one piece on screen
//   /batch?only=web,mobile            draws both themes of each and saves them
// Options for both: scale=0.5 (a fast draft), spp=16 (samples), raw=1 (skip
// the grain cleaning), theme=dark (batch: one theme only). `save=1` on the
// first address saves too. layer=still or layer=moving draws only that picture
// of a piece that has moving light. A smaller size saves to art/masters/drafts/.
// film=1 draws a piece while it is made, all its frames in one go, to
// art/masters/stages/<piece>-<theme>/. frames=f-00,run-3 draws only those, and
// frames=rest the finished thing once more, for the picture at rest. steps=2
// draws fewer frames for each stage, for a quick look.

import { renderLight } from "./light.js";
import { render } from "./renderer.js";

const params = new URLSearchParams(location.search);
const status = document.getElementById("status");
const say = (text) => {
  status.textContent = text;
  // `npm run art:render` reads the title: the newest line, or the whole error.
  const from = text.indexOf("failed:");
  document.title =
    from < 0
      ? text.split("\n").at(-1)
      : text.slice(from).replaceAll("\n", " / ");
};

const { pieces, layers, themes } = await (await fetch("/pieces")).json();
const batch = location.pathname === "/batch";
const only = (params.get(batch ? "only" : "piece") ?? "")
  .split(",")
  .filter(Boolean);
const unknown = only.filter((name) => !pieces.some((p) => p.name === name));
const wantedThemes = params.has("theme")
  ? [params.get("theme")]
  : batch
    ? themes
    : ["dark"];
const wanted = only.length
  ? pieces.filter((piece) => only.includes(piece.name))
  : batch
    ? pieces.filter((piece) => !piece.draft)
    : [];
const onlyMoving = params.get("layer") === "moving";
const jobs = wanted.flatMap((piece) =>
  wantedThemes.flatMap((theme) =>
    // An emblem has a second picture: only its moving light (AC-R12).
    (piece.moving ? [false, true] : [false])
      .filter((moving) => !params.has("layer") || moving === onlyMoving)
      .map((moving) => ({ piece, theme, moving })),
  ),
);

/** The pictures of numbers a scene reads: four integers, then the floats. */
async function texturesOf(piece) {
  const textures = {};
  for (const [name, file] of Object.entries(piece.textures ?? {})) {
    const answer = await fetch(`/data?name=${file}`);
    if (!answer.ok) throw new Error(`${file}: ${await answer.text()}`);
    const whole = await answer.arrayBuffer();
    const [width, height, repeat] = new Int32Array(whole, 0, 4);
    const data = new Float32Array(whole, 16);
    textures[name] = { width, height, repeat: repeat === 1, data };
  }
  return textures;
}

/** The frames of a film: from one resting stage to the next, then its loop. */
function momentsOf({ film }) {
  const steps = Number(params.get("steps") ?? film.steps);
  const all = [
    ...Array.from({ length: film.stages * steps + 1 }, (_, i) => ({
      name: `f-${String(i).padStart(2, "0")}`,
      T: i / steps,
      RUN: 0,
    })),
    ...Array.from({ length: film.run }, (_, i) => ({
      name: `run-${i}`,
      T: film.stages,
      RUN: i,
    })),
  ];
  const named = params.get("frames")?.split(",");
  if (!named) return all;
  const rest = { name: "rest", T: film.stages, RUN: 0 };
  return [...all, rest].filter(({ name }) => named.includes(name));
}

async function put(address, parts) {
  const response = await fetch(address, {
    method: "PUT",
    body: new Blob(parts),
  });
  if (!response.ok) throw new Error(await response.text());
  return response.text();
}

async function run({ piece, theme, moving }, log) {
  const name = `${piece.name} ${theme}${moving ? " moving" : ""}`;
  const film = params.has("film");
  const query = `piece=${piece.name}&theme=${theme}${moving ? "&moving=1" : ""}${film ? "&film=1" : ""}`;
  document.body.dataset.theme = theme;
  // A new canvas each time: one piece can never leave anything in the next.
  const old = document.getElementById("view");
  const canvas = document.createElement("canvas");
  canvas.id = "view";
  old.replaceWith(canvas);
  const scale = Math.min(1, Number(params.get("scale") ?? 1));
  const size = layers[piece.layer];
  say([...log, `${name}: building`].join("\n"));
  const answer = await fetch(`/shader?${query}`);
  if (!answer.ok) throw new Error(await answer.text());
  const { glsl, source } = await answer.json();
  const saves = batch || params.has("save");
  let saved = "";
  const save = async (address, { samples, seconds, fill }) => {
    if (!saves) return;
    const image = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    const info = JSON.stringify({ source, samples, seconds, fill });
    const answer = await put(address, [info, "\n", image]);
    saved = `, saved as a ${answer.split(" ")[0]}`;
  };
  const common = {
    canvas,
    glsl,
    width: Math.round(size.width * scale),
    height: Math.round(size.height * scale),
    samples: Number(params.get("spp") ?? piece.samples[theme]),
    raw: params.has("raw"),
    textures: await texturesOf(piece),
    onProgress: (done, total, note) =>
      say([...log, `${name} ${done}/${total}, ${note}`].join("\n")),
  };
  let result;
  if (film) {
    result = await render({
      ...common,
      exposure: piece.exposure[theme],
      light: theme === "light",
      moments: momentsOf(piece),
      onMoment: (moment, seconds) =>
        save(`/save?${query}&frame=${moment.name}`, {
          samples: common.samples,
          seconds,
          fill: null,
        }),
    });
  } else if (piece.light)
    result = await renderLight({
      ...common,
      ...piece.light,
      save: (part, info) => save(`/save?${query}&part=${part}`, info),
    });
  else {
    result = await render({
      ...common,
      exposure: piece.exposure[theme],
      light: theme === "light",
      show: params.get("show") ?? "picture",
      whole: Boolean(piece.tracer),
      floats: piece.floats,
    });
    await save(`/save?${query}`, result);
    const size = new Int32Array([canvas.width, canvas.height, 0, 0]);
    for (const [kind, data] of Object.entries(result.numbers))
      if (saves) await put(`/numbers?${query}&kind=${kind}`, [size, data]);
  }
  return `${name}: ${result.seconds} s (and ${result.buildSeconds} s to build), fills ${Math.round(result.fill * 100)}%${saved}`;
}

/** With nothing named, a list of links, so opening the page starts no work. */
function list() {
  say("The pieces. Each link draws one on screen and saves nothing.");
  for (const piece of pieces) {
    const line = document.createElement("p");
    line.append(`${piece.name}${piece.draft ? " (draft)" : ""}  `);
    for (const theme of themes) {
      const link = document.createElement("a");
      link.href = `/?piece=${piece.name}&theme=${theme}&scale=0.5&spp=32`;
      link.textContent = `${theme}  `;
      link.style.color = "inherit";
      line.append(link);
    }
    document.body.append(line);
  }
}

const log = [];
try {
  if (unknown.length) throw new Error(`No piece called ${unknown.join(", ")}`);
  for (const job of jobs) log.push(await run(job, log));
  if (batch || only.length) say([...log, "done"].join("\n"));
  else list();
} catch (error) {
  say([...log, `failed: ${error.message}`].join("\n"));
}
