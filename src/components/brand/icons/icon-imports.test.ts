import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, sep } from "node:path";

import { describe, expect, it } from "vitest";

// What an icon costs a page (spec 0021, AC-5; spec 0021.2, AC-I7). A client
// component sends every shape it can reach to the browser, so it may use
// `ControlIcon` (the controls' icons) or the shell's sprite, never
// `BrandIcon`, which reaches all 43.

const src = join(process.cwd(), "src");
const allShapes = join(src, "components", "brand", "icons", "shapes.ts");
const logoParts = join(src, "components", "brand", "icons", "draw-logo.ts");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [path] : [];
  });
}

const read = (file: string) => readFileSync(file, "utf8");
const isClient = (file: string) => /^\s*["']use client["']/.test(read(file));

/** The files of this repo a file brings along when it runs; types are gone by then. */
function importsOf(file: string): string[] {
  const found = read(file).matchAll(
    /(?:^|\n)\s*(?:import|export)\s+(type\s+)?([^;"']*?)\s*(?:from\s+)?["']([^"']+)["']/g,
  );
  return [...found].flatMap(([, type, names = "", from = ""]) => {
    const inner = /^\{([^}]*)\}$/.exec(names.trim())?.[1];
    const onlyTypes = inner
      ?.split(",")
      .filter((name) => name.trim() !== "")
      .every((name) => name.trim().startsWith("type "));
    if (type || onlyTypes) return [];
    const base = from.startsWith("@/")
      ? join(src, from.slice(2))
      : from.startsWith(".")
        ? join(dirname(file), from)
        : null;
    const path = [".ts", ".tsx", "/index.ts", "/index.tsx"]
      .map((end) => `${base}${end}`)
      .find((candidate) => base && existsSync(candidate));
    return path ? [join(path)] : [];
  });
}

/** Everything `file` reaches, itself included. */
function reach(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const next of importsOf(file)) reach(next, seen);
  return seen;
}

describe("the icons in the browser's code", () => {
  // The design pages are a tool for us, and never on a visitor's screen.
  const clients = sourceFiles(join(src, "components"))
    .concat(sourceFiles(join(src, "app", "(site)")))
    .filter((file) => !file.includes(`${sep}design${sep}`))
    .filter(isClient);

  it("never include the whole family", () => {
    expect(clients.length).toBeGreaterThan(20);
    const heavy = clients.filter((file) => reach(file).has(allShapes));
    expect(heavy.map((file) => file.slice(src.length + 1))).toEqual([]);
  });

  it("are the controls' own, with no part of the logo", () => {
    const control = join(dirname(allShapes), "control-icon.tsx");
    const reached = reach(control);
    expect(reached.has(allShapes)).toBe(false);
    expect(reached.has(logoParts)).toBe(false);
    expect(clients.some((file) => reach(file).has(control))).toBe(true);
  });

  it("are found by the scan, so the scan itself works", () => {
    const server = join(dirname(allShapes), "brand-icon.tsx");
    expect(reach(server).has(allShapes)).toBe(true);
    expect(reach(server).has(logoParts)).toBe(true);
  });
});
