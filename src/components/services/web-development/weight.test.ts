import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { brotliCompressSync } from "node:zlib";

import { build } from "vite";
import { describe, expect, it } from "vitest";

// What the page adds to a visit (spec 0023.1, AC-W16), as the host sends it,
// with Brotli. React, Next.js and the site's own shared parts are left out:
// other pages load them too.

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const folder = here("./").replaceAll("\\", "/");

/** Every file the gate loads: all the page's client code starts in one. */
const entries = [
  ...readFileSync(here("./gate.tsx"), "utf8").matchAll(/import\("([^"]+)"\)/g),
].map((match) => here(`${match[1]}.tsx`));

async function weigh() {
  const result = await build({
    configFile: false,
    logLevel: "silent",
    resolve: { alias: { "@": here("../../..") } },
    // The page's CSS is plain, and the site's Tailwind setup is not needed.
    css: { postcss: { plugins: [] } },
    build: {
      write: false,
      minify: true,
      cssCodeSplit: false,
      modulePreload: false,
      rollupOptions: {
        input: entries,
        preserveEntrySignatures: "strict",
        external: (id, importer) =>
          Boolean(importer) &&
          !id.startsWith("./") &&
          !id.replaceAll("\\", "/").startsWith(folder),
      },
    },
  });
  const [output] = Array.isArray(result) ? result : [result];
  if (!output || !("output" in output)) throw new Error("Nothing was built");
  const sum = (end: string) =>
    output.output
      .filter(({ fileName }) => fileName.endsWith(end))
      .map((file) => ("code" in file ? file.code : file.source))
      .reduce((total, text) => total + brotliCompressSync(text).length, 0);
  return { code: sum(".js"), styles: sum(".css") };
}

describe("the page's own files", () => {
  // covers: AC-W16
  it("are at most 30 KB of code and 12 KB of styles, compressed", async () => {
    const { code, styles } = await weigh();
    expect(entries.length).toBeGreaterThan(5);
    expect(code).toBeGreaterThan(0);
    expect(code).toBeLessThanOrEqual(30 * 1024);
    expect(styles).toBeGreaterThan(0);
    expect(styles).toBeLessThanOrEqual(12 * 1024);
  }, 30_000);
});
