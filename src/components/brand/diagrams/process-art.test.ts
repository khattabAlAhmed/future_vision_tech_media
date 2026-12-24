import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProcessArt, stageFor } from "./process-art";

const render = (side: "built" | "seen", steps: number) =>
  renderToStaticMarkup(createElement(ProcessArt, { side, steps }));
const shown = (markup: string) =>
  [...markup.matchAll(/data-art="(built|seen)-process-(\d)"/g)].map(
    ([, , stage]) => Number(stage),
  );

describe.each(["built", "seen"] as const)("the %s process art", (side) => {
  // covers: AC-R8 (spec 0021.1)
  it.each([
    [2, [3, 6]],
    [3, [2, 4, 6]],
    [4, [2, 3, 5, 6]],
    [5, [2, 3, 4, 5, 6]],
    [6, [1, 2, 3, 4, 5, 6]],
  ])("%i steps show stages %j and always end finished", (steps, stages) => {
    const markup = render(side, steps);
    expect(shown(markup)).toEqual(stages);
    expect(markup).toContain(`/art/r/${side}-process-6-dark-960.`);
    expect(stageFor(steps, steps)).toBe(6);
  });

  // covers: AC-R8 (spec 0021.1)
  it("keeps the first and the last on a phone, and hides the rest", () => {
    const stages = render(side, 5).split('class="process-stage').slice(1);
    expect(stages.map((stage) => stage.startsWith(" max-sm:hidden"))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  // covers: AC-R13: a trigger answers only for the first art inside it
  it("gives every picture its own trigger", () => {
    expect(render(side, 6).match(/data-art-trigger/g)).toHaveLength(6);
  });

  it("is decoration, and nothing for one step or more than six", () => {
    expect(render(side, 3)).toMatch(/^<div aria-hidden="true"/);
    expect([render(side, 1), render(side, 7)]).toEqual(["", ""]);
  });
});
