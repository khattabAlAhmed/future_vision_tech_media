import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { servicePages } from "@/lib/services/page-names";

vi.mock("next/root-params", () => ({ edition: vi.fn() }));
// A page's pictures of past work read it when they are imported.
vi.mock("@/sanity/env", () => ({
  projectId: "proj",
  dataset: "test",
  offlineApiHost: undefined,
}));

const { mainPageFor } = await import("./main-pages");
const { WebDevelopmentPage } =
  await import("./web-development/web-development-page");

// Spec 0023, AC-1, AC-2 and AC-8.

describe("mainPageFor", () => {
  // covers: AC-2
  it("has a page for every name the dashboard offers", () => {
    for (const { value, side } of servicePages) {
      expect(mainPageFor(value, side), value).toBeTypeOf("function");
    }
    expect(mainPageFor("web-development", "built")).toBe(WebDevelopmentPage);
  });

  // covers: AC-2
  it("gives the shared page for an empty or unknown name, or the other side", () => {
    expect(mainPageFor(null, "built")).toBeNull();
    expect(mainPageFor(undefined, "built")).toBeNull();
    expect(mainPageFor("", "built")).toBeNull();
    expect(mainPageFor("a-page-we-removed", "built")).toBeNull();
    expect(mainPageFor("constructor", "built")).toBeNull();
    expect(mainPageFor("web-development", "seen")).toBeNull();
  });
});

const srcDir = join(process.cwd(), "src");
const servicesDir = "components/services/";

/** Runtime imports only: `import type` never reaches the bundle. */
const staticImport =
  /^(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm;

/** Whole line and block comments, which may show an import as an example. */
const comments = /\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm;

/**
 * What would load on every service page (AC-8), following the static imports
 * inside `components/services/` from `entry`. `read` returns a file's source
 * by its path under `src/`, or null when there is none.
 */
function leaks(
  entry: string,
  read: (path: string) => string | null,
  seen = new Set<string>(),
): string[] {
  if (seen.has(entry)) return [];
  seen.add(entry);
  const source = read(entry)?.replace(comments, "");
  if (source === undefined) return [];
  const isClient = /^\s*["']use client["']/.test(source);
  const isLazy = /\bimport\(/.test(source);
  const own = [
    ...(isClient && !isLazy
      ? [`${entry}: a client file, so load it with dynamic() from a gate.`]
      : []),
    ...(!isClient && isLazy
      ? [`${entry}: import() splits nothing in a server file.`]
      : []),
  ];
  const next = [...source.matchAll(staticImport)].flatMap((match) => {
    const spec = match[1] ?? "";
    const path = spec.startsWith("@/")
      ? spec.slice(2)
      : spec.startsWith(".")
        ? relative(srcDir, resolve(srcDir, dirname(entry), spec))
            .split(sep)
            .join("/")
        : "";
    return path.startsWith(servicesDir) ? [path] : [];
  });
  return [
    ...own,
    ...next.flatMap((path) => {
      if (path.endsWith(".css")) return [`${entry}: imports ${path}.`];
      const file = [path, `${path}.ts`, `${path}.tsx`].find(
        (candidate) => read(candidate) !== null,
      );
      return file ? leaks(file, read, seen) : [];
    }),
  ];
}

const readSource = (path: string) => {
  const file = join(srcDir, path);
  return /\.tsx?$/.test(path) && existsSync(file)
    ? readFileSync(file, "utf8")
    : null;
};

describe("what a main page adds to the other service pages", () => {
  // covers: AC-8
  it.each(["main-pages.ts", "shared-service/shared-service-page.tsx"])(
    "is no style and no client code in %s, only the lazy gates",
    (entry) => {
      expect(leaks(`${servicesDir}${entry}`, readSource)).toEqual([]);
    },
  );

  // covers: AC-8 (the guard itself)
  it("would be caught when a page imports them straight", () => {
    const files: Record<string, string> = {
      "components/services/main-pages.ts": `import { Page } from "./x/page";\nimport type { Words } from "./x/words";`,
      "components/services/x/page.tsx": `// Not import("./this").\nimport "./base.css";\nimport {\n  Stage,\n} from "./stage";\nimport { Editor } from "./gate";\nconst Late = dynamic(() => import("./late"));`,
      "components/services/x/stage.tsx": `"use client";\nimport { useState } from "react";`,
      "components/services/x/gate.tsx": `"use client";\nexport const Editor = dynamic(() => import("./editor"));`,
      "components/services/x/editor.tsx": `"use client";\nimport "./editor.css";`,
      "components/services/x/words.ts": `import "./never.css";`,
    };
    expect(
      leaks("components/services/main-pages.ts", (path) => files[path] ?? null),
    ).toEqual([
      "components/services/x/page.tsx: import() splits nothing in a server file.",
      "components/services/x/page.tsx: imports components/services/x/base.css.",
      "components/services/x/stage.tsx: a client file, so load it with dynamic() from a gate.",
    ]);
  });
});
