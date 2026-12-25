import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { technologies, type Technology } from "./technologies";

// The plate says "This site is built with it too" (spec 0023.1, AC-W12), so
// each name is looked up in the project. One that stops being true fails here:
// then take it off the plate, its line in words.ts too.

const root = process.cwd();
const read = (path: string) =>
  existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : "";
const packages = JSON.parse(read("package.json")) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};
const ships = (name: string) => name in packages.dependencies;

const sources = readdirSync(join(root, "src"), {
  recursive: true,
  encoding: "utf8",
}).filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path));
const isUsed = (pattern: RegExp) =>
  sources.some((path) => pattern.test(read(join("src", path))));

const proofs: Record<Technology, () => boolean> = {
  "Next.js": () => ships("next") && isUsed(/from "next\//),
  React: () => ships("react") && isUsed(/from "react"/),
  TypeScript: () =>
    "typescript" in packages.devDependencies &&
    /"strict":\s*true/.test(read("tsconfig.json")) &&
    readdirSync(join(root, "src"), { recursive: true, encoding: "utf8" }).every(
      (path) => !/\.jsx?$/.test(path),
    ),
  Sanity: () => ships("sanity") && isUsed(/from "next-sanity"/),
  // Neon is PostgreSQL as a service.
  PostgreSQL: () =>
    ships("@neondatabase/serverless") &&
    /from "@neondatabase\/serverless"/.test(read("src/db/client.ts")) &&
    /from "drizzle-orm\/pg-core"/.test(read("src/db/schema.ts")),
  WebGL: () => isUsed(/\.getContext\(\s*"webgl2?"/),
  "WCAG 2.2 AA": () =>
    /\*\*Accessibility:\*\* WCAG 2\.2 AA/.test(read("AGENTS.md")),
};

describe("the maker's plate", () => {
  // covers: AC-W12
  it.each(technologies)("%s is really used on this site", (name) => {
    expect(proofs[name]()).toBe(true);
  });
});
