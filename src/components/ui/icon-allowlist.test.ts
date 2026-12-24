import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// The icon allowlist (spec 0021.2, AC-I6): Phosphor stays only for the logos
// of other companies, which must not be redrawn. Every other icon on the
// site is one of the family's own (components/brand/icons).

const allowed = new Set([
  "WhatsappLogo",
  "XLogo",
  "LinkedinLogo",
  "InstagramLogo",
  "FacebookLogo",
  "TiktokLogo",
  "YoutubeLogo",
  "BehanceLogo",
]);

const root = join(process.cwd(), "src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry) && !/\.test\.tsx?$/.test(entry)
      ? [path]
      : [];
  });
}

/** Every icon name a file imports from Phosphor, without the `Icon` suffix. */
function phosphorImports(source: string): string[] {
  const imports = source.matchAll(
    /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+["']@phosphor-icons\/react(?:\/[a-z]+)?["']/g,
  );
  return [...imports].flatMap(([, names = ""]) =>
    names
      .split(",")
      .map(
        (name) =>
          name
            .trim()
            .split(/\s+as\s+/)[0]
            ?.trim() ?? "",
      )
      .filter((name) => name !== "" && !name.startsWith("type "))
      .filter((name) => name !== "Icon")
      .map((name) => name.replace(/Icon$/, "")),
  );
}

describe("the icon allowlist (spec 0021.2, AC-I6)", () => {
  it("imports no Phosphor icon outside the list", () => {
    const outside = sourceFiles(root).flatMap((file) =>
      phosphorImports(readFileSync(file, "utf8"))
        .filter((name) => !allowed.has(name))
        .map((name) => `${name} in ${file.slice(root.length + 1)}`),
    );
    expect(outside).toEqual([]);
  });

  // covers: AC-I6 (an import the first test cannot read must not slip by)
  it("reaches Phosphor by named imports only", () => {
    const files = sourceFiles(root).map((file) => readFileSync(file, "utf8"));
    const mentions = files.join("\n").match(/["']@phosphor-icons\/[^"']+["']/g);
    const named = files
      .join("\n")
      .match(
        /import\s+(?:type\s+)?\{[^}]*\}\s+from\s+["']@phosphor-icons\/react(?:\/ssr)?["']/g,
      );
    expect(mentions?.length).toBeGreaterThan(0);
    expect(named).toHaveLength(mentions?.length ?? 0);
  });

  it("finds icon imports, so the scan itself works", () => {
    expect(
      phosphorImports(
        'import { ChatCircleTextIcon, XIcon as Close } from "@phosphor-icons/react/ssr";',
      ),
    ).toEqual(["ChatCircleText", "X"]);
  });
});
