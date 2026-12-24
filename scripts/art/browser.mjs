// The Chrome or Edge that is already on this machine, without a window and
// with a throwaway profile. Nothing is downloaded. Used by render.mjs and
// hero-stills.mjs.

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const browsers = [
  process.env.ART_BROWSER,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Its path, or the program ends with a word about what to do. */
export function findBrowser() {
  const browser = browsers.find((path) => path && existsSync(path));
  if (browser) return browser;
  console.error("No Chrome or Edge found. Set ART_BROWSER to its full path.");
  process.exit(1);
}

/** Opens one page. `close` ends the browser and removes its profile. */
export function openHidden(browser, url) {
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
      url,
    ],
    { stdio: "ignore" },
  );
  return {
    child,
    profile,
    close: async () => {
      child.kill();
      await wait(1000);
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
      } catch {
        // The browser may still hold a file for a moment. It is in the temp folder.
      }
    },
  };
}
