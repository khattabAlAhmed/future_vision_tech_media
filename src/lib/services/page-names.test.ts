import { describe, expect, it } from "vitest";

import { sides } from "@/lib/nav/nav";
import { slugPattern } from "@/sanity/schemaTypes/shared/fields";

import {
  isServicePageName,
  servicePageChoices,
  servicePageFor,
  servicePages,
  servicePagesFor,
} from "./page-names";

// Spec 0023, AC-2.

describe("servicePages", () => {
  it("names each page once, in a form safe to store, on one of the two sides", () => {
    const names = servicePages.map((page) => page.value);
    expect(new Set(names).size).toBe(names.length);
    for (const page of servicePages) {
      expect(page.value).toMatch(slugPattern);
      expect(sides).toContain(page.side);
    }
  });

  it("lists the pages of one side only", () => {
    expect(servicePagesFor("built").map((page) => page.value)).toContain(
      "web-development",
    );
    for (const side of sides) {
      expect(servicePagesFor(side).every((page) => page.side === side)).toBe(
        true,
      );
    }
    expect(servicePagesFor(null)).toEqual([]);
  });

  it("knows its own names and nothing else", () => {
    expect(isServicePageName("web-development")).toBe(true);
    for (const name of ["", "shared", "toString", null, undefined]) {
      expect(isServicePageName(name)).toBe(false);
    }
  });
});

describe("servicePageFor", () => {
  it("gives the page only to a service of its own side", () => {
    expect(servicePageFor("web-development", "built")).toBe("web-development");
    expect(servicePageFor("web-development", "seen")).toBeNull();
    expect(servicePageFor("web-development", null)).toBeNull();
  });

  it("falls back to the shared page for an empty or unknown name", () => {
    expect(servicePageFor(null, "built")).toBeNull();
    expect(servicePageFor("", "built")).toBeNull();
    expect(servicePageFor("a-page-we-removed", "built")).toBeNull();
  });
});

describe("servicePageChoices", () => {
  const values = (side: string | null, current: string | null) =>
    servicePageChoices(side, current).map((page) => page.value);

  it("lists only the side's own pages", () => {
    expect(values("built", null)).toContain("web-development");
    expect(values("seen", null)).not.toContain("web-development");
  });

  // An editor who changes the side must see the old page to clear it.
  it("keeps the stored page in the list after the side changed", () => {
    expect(values("seen", "web-development")).toContain("web-development");
  });
});
