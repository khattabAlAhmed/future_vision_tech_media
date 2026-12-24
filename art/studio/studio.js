// The studio page:
//   /                                 lists the pieces
//   /?piece=web&theme=dark            draws one piece on screen
//   /batch?only=web,mobile            draws both themes of each and saves them
// Options for both: scale=0.5 (a fast draft), spp=16 (samples), raw=1 (skip
// the grain cleaning), theme=dark (batch: one theme only). `save=1` on the
// first address saves too. layer=still or layer=moving draws only that picture
// of a piece that has moving light. A smaller size saves to art/masters/drafts/.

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

async function run({ piece, theme, moving }, log) {
  const name = `${piece.name} ${theme}${moving ? " moving" : ""}`;
  const query = `piece=${piece.name}&theme=${theme}${moving ? "&moving=1" : ""}`;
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
  const { glsl, source } = await answer.json();
  const result = await render({
    canvas,
    glsl,
    width: Math.round(size.width * scale),
    height: Math.round(size.height * scale),
    samples: Number(params.get("spp") ?? piece.samples[theme]),
    exposure: piece.exposure[theme],
    light: theme === "light",
    raw: params.has("raw"),
    show: params.get("show") ?? "picture",
    onProgress: (done, total, note) =>
      say([...log, `${name} ${done}/${total}, ${note}`].join("\n")),
  });
  let saved = "";
  if (batch || params.has("save")) {
    const image = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    const info = {
      source,
      samples: result.samples,
      seconds: result.seconds,
      fill: result.fill,
    };
    const response = await fetch(`/save?${query}`, {
      method: "PUT",
      body: new Blob([JSON.stringify(info), "\n", image]),
    });
    if (!response.ok) throw new Error(await response.text());
    saved = `, saved as a ${(await response.text()).split(" ")[0]}`;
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
