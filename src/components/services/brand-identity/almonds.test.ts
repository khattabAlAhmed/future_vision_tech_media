import { describe, expect, it } from "vitest";

import {
  almondPath,
  marks,
  paneAt,
  panes,
  pathsOf,
  tiles,
  windows,
} from "./almonds";
import { groups } from "./glass";
import { windowNames } from "./pictures";

describe("an almond", () => {
  it("is two arcs that meet in its two points, with y down", () => {
    expect(almondPath({ x: 1, y: 2, angle: 0, length: 0.5, width: 0.25 })).toBe(
      "M0.5 -2A0.625 0.625 0 0 1 1.5 -2A0.625 0.625 0 0 1 0.5 -2Z",
    );
  });
});

describe.each(windowNames)("the window %s", (shape) => {
  // covers: AC-B2 (spec 0023.6)
  it("has a pattern in its three colours, and a mark in two of them or all", () => {
    expect(pathsOf(marks[shape]).map(({ pane }) => pane)).toEqual(
      expect.arrayContaining(["a", "b"]),
    );
    for (const drawing of [windows[shape], tiles[shape]]) {
      const colors = pathsOf(drawing).map(({ pane }) => pane);
      expect(colors).toEqual(panes.filter((pane) => colors.includes(pane)));
      expect(colors).toEqual(expect.arrayContaining([...groups]));
    }
  });

  // covers: AC-B2
  it("gives the pane that is pointed at", () => {
    for (const { x, y, pane } of windows[shape]) {
      if (pane === "milk") continue;
      expect(paneAt(shape, x, y, 0.16)).toMatchObject({ group: pane });
    }
    expect(paneAt(shape, 3, 3, 0.16)).toBeNull();
  });
});
