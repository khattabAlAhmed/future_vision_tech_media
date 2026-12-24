import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The six pictures of each door arrive one export at a time, so these tests
// bring their own instead of reading today's manifest.
const pieces = vi.hoisted(() => ({}) as Record<string, unknown>);
vi.mock("@/lib/brand/rendered-art", async (original) => ({
  ...(await original<object>()),
  renderedPieces: pieces,
  isRendered: (name: string) => Object.hasOwn(pieces, name),
}));

import { ProcessArt, stageCount, stageFor } from "./process-art";

const pictures = (name: string) => {
  const file = (width: number, type: string) => ({
    file: `${name}-${width}.${type}`,
    width,
    height: (width * 3) / 4,
    bytes: 1,
  });
  return { avif: [file(480, "avif")], webp: file(960, "webp") };
};
const render = (side: "built" | "seen", steps: number, rtl = false) =>
  renderToStaticMarkup(
    createElement(ProcessArt, {
      side,
      rtl,
      titles: Array.from({ length: steps }, (_, i) => `Step ${i + 1}`),
    }),
  );
const shown = (markup: string) =>
  [...markup.matchAll(/data-art="built-process-(\d)"/g)].map(([, n]) =>
    Number(n),
  );

beforeEach(() => {
  for (const name of Object.keys(pieces)) delete pieces[name];
  for (let i = 1; i <= stageCount; i++) {
    const name = `built-process-${i}`;
    pieces[name] = { dark: pictures(name), light: pictures(name) };
  }
});

describe("the process art", () => {
  // covers: AC-R8 (spec 0021.1)
  it.each([
    [2, [3, 6]],
    [3, [2, 4, 6]],
    [4, [2, 3, 5, 6]],
    [5, [2, 3, 4, 5, 6]],
    [6, [1, 2, 3, 4, 5, 6]],
  ])("%i steps show stages %j and always end finished", (steps, stages) => {
    expect(shown(render("built", steps))).toEqual(stages);
    expect(stageFor(steps, steps)).toBe(stageCount);
  });

  // covers: AC-R8 (spec 0021.1)
  it("keeps the first and the last on a phone, and hides the rest", () => {
    const stages = render("built", 5).split('class="process-stage').slice(1);
    expect(stages.map((stage) => stage.startsWith(" max-sm:hidden"))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  // covers: AC-R8, AC-9: the row follows the page's direction, in one order
  it("is the same markup in both directions", () => {
    expect(render("built", 4, true)).toBe(render("built", 4));
  });

  // covers: AC-R13: a trigger answers only for the first art inside it
  it("gives every picture its own trigger", () => {
    expect(render("built", 6).match(/data-art-trigger/g)).toHaveLength(6);
  });

  it("is decoration, and nothing for one step or more than six", () => {
    expect(render("built", 3)).toMatch(/^<div aria-hidden="true"/);
    expect([render("built", 1), render("built", 7)]).toEqual(["", ""]);
  });

  // covers: the migration (spec 0021): the drawing stays until all six exist
  it("shows the drawn strip while one picture is missing", () => {
    expect(render("seen", 4)).toContain('data-art="process-strip"');
    delete pieces["built-process-5"];
    expect(render("built", 2)).toContain('data-art="process-strip"');
  });
});
