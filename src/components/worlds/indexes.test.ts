import { describe, expect, it } from "vitest";

import {
  builtIndexOf,
  builtSystem,
  chapterOf,
  otherServices,
  stepColumns,
  twoDigits,
} from "./indexes";

const s = (slug: string, layer: string | null) => ({ slug, layer });

describe("builtSystem", () => {
  // covers: AC-D3 (spec 0019.1)
  it("groups by layer in fixed order and numbers across layers", () => {
    const rows = builtSystem([
      s("hosting", "ground"),
      s("web", "interfaces"),
      s("agent", "logic"),
      s("app", "interfaces"),
      s("orphan", null),
    ]);
    expect(rows.map((row) => row.layer)).toEqual([
      "interfaces",
      "logic",
      "ground",
    ]);
    expect(
      rows.flatMap((row) =>
        row.services.map((e) => `${e.index} ${e.item.slug}`),
      ),
    ).toEqual(["S-01 web", "S-02 app", "S-03 agent", "S-04 hosting"]);
  });

  it("leaves out an empty layer", () => {
    expect(builtSystem([s("web", "interfaces")]).map((r) => r.layer)).toEqual([
      "interfaces",
    ]);
  });

  it("finds one service's index, or null", () => {
    const list = [s("hosting", "ground"), s("web", "interfaces")];
    expect(builtIndexOf(list, "hosting")).toBe("S-02");
    expect(builtIndexOf(list, "missing")).toBeNull();
  });
});

describe("chapters, others and steps", () => {
  it("numbers chapters by edition order", () => {
    expect(chapterOf([s("a", null), s("b", null)], "b")).toBe("02");
    expect(chapterOf([], "b")).toBeNull();
    expect(twoDigits(9)).toBe("09");
  });

  // covers: AC-D12
  it("puts the same layer first and never the service itself", () => {
    const list = [
      s("web", "interfaces"),
      s("agent", "logic"),
      s("app", "interfaces"),
      s("api", "logic"),
    ];
    expect(otherServices(list, "agent", "logic").map((x) => x.slug)).toEqual([
      "api",
      "web",
      "app",
    ]);
  });

  // covers: AC-D4
  it("lays steps out as 2, 3, 4, 3+2 and 3+3", () => {
    expect([2, 3, 4, 5, 6].map(stepColumns)).toEqual([2, 3, 4, 3, 3]);
  });
});
