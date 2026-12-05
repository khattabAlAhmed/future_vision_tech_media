import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";
import type { Dictionary } from "@/lib/i18n/dictionary";

import { navItems, type NavItem } from "./items";

// Spec 0009, AC-2. The nav list's guard: no link to a page that isn't built,
// no duplicate, no label missing in either language. `problems` also runs on
// fixtures below, so the guard itself is tested.

// Typed as the shared shape, so a label key is looked up as a string.
const dictionaries: Record<string, Dictionary> = { ar, en };

const pagesDir = new URL(
  "../../app/(site)/[edition]/(pages)/",
  import.meta.url,
);

function problems(items: readonly NavItem[]): string[] {
  const found: string[] = [];
  const seen = { id: new Set<string>(), path: new Set<string>() };
  for (const item of items) {
    if (!existsSync(new URL(item.page, pagesDir))) {
      found.push(`${item.id}: page file ${item.page} is missing`);
    }
    for (const key of ["id", "path"] as const) {
      if (seen[key].has(item[key])) found.push(`${item.id}: duplicate ${key}`);
      seen[key].add(item[key]);
    }
    for (const [locale, dictionary] of Object.entries(dictionaries)) {
      if (!dictionary.ui.shell.nav[item.label]?.trim()) {
        found.push(`${item.id}: label ${item.label} is missing in ${locale}`);
      }
    }
  }
  return found;
}

const home: NavItem = {
  id: "home",
  label: "home",
  page: "page.tsx",
  path: "",
  placement: "footer",
  group: "company",
};

describe("nav list contract", () => {
  // covers: AC-2
  it("every item has a built page, a unique id and path, and both labels", () => {
    expect(problems(navItems)).toEqual([]);
  });

  // covers: AC-2
  it("fails an item whose page file is missing", () => {
    expect(problems([{ ...home, page: "no-such-page/page.tsx" }])).toContain(
      "home: page file no-such-page/page.tsx is missing",
    );
  });

  // covers: AC-2
  it("fails two items with the same id or path", () => {
    const found = problems([home, { ...home, page: "design/page.tsx" }]);
    expect(found).toContain("home: duplicate id");
    expect(found).toContain("home: duplicate path");
  });

  // covers: AC-2
  it("fails a label missing in a dictionary", () => {
    expect(problems([home])).toEqual([
      "home: label home is missing in ar",
      "home: label home is missing in en",
    ]);
  });
});
