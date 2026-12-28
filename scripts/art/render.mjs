// Draws pieces without a window: `npm run art:render -- web mobile`.
//
// It starts the render studio if it is not running, opens its /batch page in
// a hidden Chrome or Edge that is already on this machine, with a throwaway
// profile, prints the progress, and closes what it opened. Nothing is
// downloaded. The start of a name draws the whole set: `rooftop`. Options
// after the names: --scale=0.5 --spp=16 --theme=dark.
//
// Why not a normal browser tab: a scene that is too heavy makes the browser
// reset the graphics chip, and after a few resets the whole browser runs
// without it until it is restarted. A hidden one can fail alone.

import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { pieces } from "../../art/pieces.mjs";
import { findBrowser, openHidden, wait } from "./browser.mjs";
import { holdLock } from "./lock.mjs";

const HOST = "http://127.0.0.1:8123";
const answers = () =>
  fetch(`${HOST}/pieces`).then(
    (response) => response.ok,
    () => false,
  );

const args = process.argv.slice(2);
/** One piece, or a set by the start of its names: `rooftop` is every `rooftop-…`. */
const namesFor = (word) => {
  const all = pieces.map((piece) => piece.name);
  return all.includes(word)
    ? [word]
    : all.filter((name) => name.startsWith(`${word}-`));
};
const words = args.filter((arg) => !arg.startsWith("--"));
const names = [...new Set(words.flatMap(namesFor))];
const unknown = words.filter((word) => !namesFor(word).length);
if (!names.length || unknown.length) {
  console.error(
    unknown.length
      ? `No piece called ${unknown.join(", ")}`
      : "Name the pieces to draw, for example: npm run art:render -- web",
  );
  process.exit(1);
}
const browser = findBrowser();

const query = new URLSearchParams({ only: names.join(",") });
for (const arg of args.filter((item) => item.startsWith("--"))) {
  const [key, value = "1"] = arg.slice(2).split("=");
  query.set(key, value);
}

// They all share one graphics chip.
await holdLock("render");

let server = null;
if (!(await answers())) {
  server = spawn(
    process.execPath,
    [fileURLToPath(new URL("../../art/studio/server.mjs", import.meta.url))],
    { stdio: "ignore" },
  );
  for (let i = 0; i < 50 && !(await answers()); i++) await wait(100);
}

const { child, profile, close } = openHidden(browser, `${HOST}/batch?${query}`);

/** The page's title is its last status line, read from the browser's own list of tabs. */
async function status() {
  const portFile = join(profile, "DevToolsActivePort");
  if (!existsSync(portFile)) return "";
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const tabs = await fetch(`http://127.0.0.1:${port}/json/list`).then(
    (response) => response.json(),
    () => [],
  );
  return tabs.find((tab) => tab.url?.startsWith(HOST))?.title ?? "";
}

let last = "";
let ok = false;
let shown = 0;
while (child.exitCode === null) {
  const now = await status();
  if (now !== last && (Date.now() - shown > 5_000 || /done|failed/.test(now))) {
    console.log(now);
    shown = Date.now();
    last = now;
  }
  if (now === "done") {
    ok = true;
    break;
  }
  if (now.startsWith("failed")) break;
  await wait(500);
}

server?.kill();
await close();
process.exit(ok ? 0 : 1);
