import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { describe, expect, it } from "vitest";

import { seoRoutes, type SeoRoute } from "./routes";

// The page SEO contract guard (spec 0006, AC-15). Every page under (pages)
// either calls pageMetadata( in its generateMetadata and has exactly one SEO
// route registry entry, or is on the noindex allowlist and sets
// robots: { index: false }. It reads source text, so it checks the shape;
// the Playwright sitemap walk (e2e/seo.spec.ts) checks real pages.

const pagesDir = join(process.cwd(), "src/app/(site)/[edition]/(pages)");

/** Pages kept out of search on purpose. */
const noindexAllowlist = [
  "design/art/page.tsx",
  "design/page.tsx",
  "not-found/page.tsx",
  "not-found/bilingual/page.tsx",
];

interface PageSource {
  /** Relative to (pages), with forward slashes, for example "page.tsx". */
  page: string;
  source: string;
}

function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pageFiles(path);
    return entry.name === "page.tsx" ? [path] : [];
  });
}

function readPages(): PageSource[] {
  return pageFiles(pagesDir).map((file) => ({
    page: relative(pagesDir, file).split(sep).join("/"),
    source: readFileSync(file, "utf8"),
  }));
}

const noindexPattern = /robots:\s*\{\s*index:\s*false/;

/** Every broken rule, each naming the file and the rule. Empty means the contract holds. */
function contractViolations(
  pages: readonly PageSource[],
  routes: readonly SeoRoute[],
  pageExists: (page: string) => boolean,
): string[] {
  const problems: string[] = [];
  for (const { page, source } of pages) {
    const entries = routes.filter((route) => route.page === page).length;
    if (noindexAllowlist.includes(page)) {
      if (!noindexPattern.test(source)) {
        problems.push(
          `${page}: on the noindex allowlist, so it must set robots: { index: false }.`,
        );
      }
      if (entries > 0) {
        problems.push(
          `${page}: on the noindex allowlist, so it must not be in seoRoutes.`,
        );
      }
      continue;
    }
    const metadata = source.indexOf("generateMetadata");
    if (metadata === -1 || source.indexOf("pageMetadata(", metadata) === -1) {
      problems.push(
        `${page}: generateMetadata must return pageMetadata(...) (src/lib/seo/metadata.ts).`,
      );
    }
    if (entries !== 1) {
      problems.push(
        `${page}: needs exactly one entry in seoRoutes (src/lib/seo/routes.ts), found ${entries}.`,
      );
    }
  }
  for (const route of routes) {
    if (!pageExists(route.page)) {
      problems.push(
        `seoRoutes names ${route.page}, but there is no such page under (pages).`,
      );
    }
  }
  return problems;
}

describe("page SEO contract", () => {
  // covers: AC-15
  it("holds for every page under (pages)", () => {
    const pages = readPages();
    expect(pages.length).toBeGreaterThan(0);
    expect(
      contractViolations(pages, seoRoutes, (page) =>
        existsSync(join(pagesDir, page)),
      ),
    ).toEqual([]);
  });

  // covers: AC-15
  it("keeps the allowlist pointing at real pages", () => {
    for (const page of noindexAllowlist) {
      expect(existsSync(join(pagesDir, page)), page).toBe(true);
    }
  });
});

describe("contractViolations", () => {
  const home: SeoRoute = seoRoutes[0]!;
  const exists = () => true;
  const good: PageSource = {
    page: "page.tsx",
    source:
      "export async function generateMetadata() { return pageMetadata({ path: '' }); }",
  };

  // covers: AC-15
  it("names a page that skips pageMetadata", () => {
    expect(
      contractViolations(
        [{ page: "page.tsx", source: "export const metadata = {}" }],
        [home],
        exists,
      ),
    ).toEqual([
      "page.tsx: generateMetadata must return pageMetadata(...) (src/lib/seo/metadata.ts).",
    ]);
  });

  // covers: AC-15
  it("names a page with no registry entry, or two", () => {
    const about = { ...good, page: "about/page.tsx" };
    expect(contractViolations([about], [], exists)).toEqual([
      "about/page.tsx: needs exactly one entry in seoRoutes (src/lib/seo/routes.ts), found 0.",
    ]);
    expect(contractViolations([good], [home, home], exists)).toEqual([
      "page.tsx: needs exactly one entry in seoRoutes (src/lib/seo/routes.ts), found 2.",
    ]);
  });

  // covers: AC-15
  it("names a registry entry whose page does not exist", () => {
    expect(contractViolations([good], [home], () => false)).toEqual([
      "seoRoutes names page.tsx, but there is no such page under (pages).",
    ]);
  });

  // covers: AC-15
  it("needs noindex on an allowlisted page", () => {
    expect(
      contractViolations(
        [{ page: "design/page.tsx", source: "export const metadata = {}" }],
        [],
        exists,
      ),
    ).toEqual([
      "design/page.tsx: on the noindex allowlist, so it must set robots: { index: false }.",
    ]);
  });
});
