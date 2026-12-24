// Draws pieces without a window: `npm run art:render -- web mobile`.
//
// It starts the render studio if it is not running, opens its /batch page in
// a hidden Chrome or Edge that is already on this machine, with a throwaway
// profile, prints the progress, and closes what it opened. Nothing is
// downloaded. Options after the names: --scale=0.5 --spp=16 --theme=dark.
//
// Why not a normal browser tab: a scene that is too heavy makes the browser
// reset the graphics chip, and after a few resets the whole browser runs
// without it until it is restarted. A hidden one can fail alone.

import { spawn } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  openSync,
  closeSync,
  readFileSync,
  rmSync,
  writeSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { pieces } from "../../art/pieces.mjs";

const HOST = "http://127.0.0.1:8123";
const browsers = [
  process.env.ART_BROWSER,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const answers = () =>
  fetch(`${HOST}/pieces`).then(
    (response) => response.ok,
    () => false,
  );

const args = process.argv.slice(2);
const names = args.filter((arg) => !arg.startsWith("--"));
const unknown = names.filter((name) => !pieces.some((p) => p.name === name));
if (!names.length || unknown.length) {
  console.error(
    unknown.length
      ? `No piece called ${unknown.join(", ")}`
      : "Name the pieces to draw, for example: npm run art:render -- web",
  );
  process.exit(1);
}
const browser = browsers.find((path) => path && existsSync(path));
if (!browser) {
  console.error("No Chrome or Edge found. Set ART_BROWSER to its full path.");
  process.exit(1);
}

const query = new URLSearchParams({ only: names.join(",") });
for (const arg of args.filter((item) => item.startsWith("--"))) {
  const [key, value = "1"] = arg.slice(2).split("=");
  query.set(key, value);
}

// One render at a time: they share one graphics chip. Whoever comes second
// waits. A lock whose owner is gone is taken over.
const lock = join(tmpdir(), "future-vision-art-render.lock");
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
};
const takeLock = () => {
  try {
    const file = openSync(lock, "wx");
    writeSync(file, String(process.pid));
    closeSync(file);
    return true;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    return false;
  }
};
const owner = () => {
  try {
    return Number(readFileSync(lock, "utf8"));
  } catch {
    return 0;
  }
};
for (let waited = 0; !takeLock(); waited++) {
  if (waited === 0) console.log("waiting for another render to finish");
  const pid = owner();
  if (pid && !alive(pid)) rmSync(lock, { force: true });
  await wait(1000);
}
process.on("exit", () => rmSync(lock, { force: true }));
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => process.exit(1));

let server = null;
if (!(await answers())) {
  server = spawn(
    process.execPath,
    [fileURLToPath(new URL("../../art/studio/server.mjs", import.meta.url))],
    { stdio: "ignore" },
  );
  for (let i = 0; i < 50 && !(await answers()); i++) await wait(100);
}

const profile = mkdtempSync(join(tmpdir(), "art-render-"));
const child = spawn(
  browser,
  [
    "--headless=new",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--disable-extensions",
    // Vulkan builds these long programs in seconds. Direct3D, the default on
    // Windows, is thirty times slower here, and OpenGL resets the chip.
    `--use-angle=${process.env.ART_ANGLE ?? (process.platform === "darwin" ? "metal" : "vulkan")}`,
    "--ignore-gpu-blocklist",
    "--disable-gpu-watchdog",
    "--remote-debugging-port=0",
    `${HOST}/batch?${query}`,
  ],
  { stdio: "ignore" },
);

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

child.kill();
server?.kill();
await wait(1000);
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
} catch {
  // The browser may still hold a file for a moment. It is in the temp folder.
}
process.exit(ok ? 0 : 1);
