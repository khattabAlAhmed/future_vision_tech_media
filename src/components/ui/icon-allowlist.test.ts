import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// The icon allowlist (spec 0020.4, AC-Y9): Phosphor stays only for plain UI,
// the video controls other than play and pause, and third party logos.
// Everything a door, a service or a brand action shows is a brand mark.

const allowed = new Set([
  // plain UI
  "CaretDown",
  "List",
  "X",
  "Check",
  "WarningCircle",
  "Sun",
  "Moon",
  // video controls other than play and pause
  "SpeakerHigh",
  "SpeakerSlash",
  "CornersOut",
  "CornersIn",
  "ClosedCaptioning",
  // third party marks that must not be redrawn
  "WhatsappLogo",
  "XLogo",
  "LinkedinLogo",
  "InstagramLogo",
  "FacebookLogo",
  "TiktokLogo",
  "YoutubeLogo",
  "BehanceLogo",
  // Until the sent state art lands (spec 0020.4, AC-Y3): then removed.
  "CheckCircle",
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

describe("the icon allowlist (spec 0020.4, AC-Y9)", () => {
  it("imports no Phosphor icon outside the list", () => {
    const outside = sourceFiles(root).flatMap((file) =>
      phosphorImports(readFileSync(file, "utf8"))
        .filter((name) => !allowed.has(name))
        .map((name) => `${name} in ${file.slice(root.length + 1)}`),
    );
    expect(outside).toEqual([]);
  });

  it("finds icon imports, so the scan itself works", () => {
    expect(
      phosphorImports(
        'import { ChatCircleTextIcon, XIcon as Close } from "@phosphor-icons/react/ssr";',
      ),
    ).toEqual(["ChatCircleText", "X"]);
  });
});
