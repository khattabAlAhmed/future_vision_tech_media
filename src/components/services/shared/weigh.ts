import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { brotliCompressSync } from "node:zlib";

import { build } from "vite";

// For the weight test of every main page (spec 0023): what the page adds to a
// visit, as the host sends it, with Brotli. React, Next.js and the site's own
// shared parts are left out: other pages load them too. What the main pages
// share, in this folder, counts for each of them.

const path = (url: URL) => fileURLToPath(url).replaceAll("\\", "/");
const shared = path(new URL("./", import.meta.url));

/** The most a page's own files may weigh, in bytes. */
export const pageBudget = { code: 30 * 1024, styles: 12 * 1024 } as const;

/** Builds every file the gate of a page loads: `weigh(import.meta.url)`. */
export async function weigh(testUrl: string) {
  const folder = path(new URL("./", testUrl));
  const entries = [
    ...readFileSync(`${folder}gate.tsx`, "utf8").matchAll(
      /import\("([^"]+)"\)/g,
    ),
  ].map((match) => path(new URL(`${match[1]}.tsx`, testUrl)));
  const own = (id: string, importer: string) => {
    const file = id.startsWith(".")
      ? path(new URL(id, `file:///${importer.replaceAll("\\", "/")}`))
      : id.replaceAll("\\", "/");
    return file.startsWith(folder) || file.startsWith(shared);
  };
  const result = await build({
    configFile: false,
    logLevel: "silent",
    resolve: { alias: { "@": path(new URL("../../..", import.meta.url)) } },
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
        external: (id, importer) => Boolean(importer) && !own(id, importer!),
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
  return { parts: entries.length, code: sum(".js"), styles: sum(".css") };
}
