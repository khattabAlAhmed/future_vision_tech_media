import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { pointsOf } from "@/components/brand/art/kit";
import { states } from "@/components/brand/art/registry";
import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";

import {
  AssistantFace,
  assistantStates,
  shapes as assistantShapes,
} from "./assistant-face";
import { crack, ErrorArt, shapes as errorShapes } from "./error-art";
import {
  failedOffset,
  failedShapes,
  FailedArt,
  SendingArt,
  SentArt,
  sentOffsets,
} from "./form-art";
import { Loader } from "./loader";
import { NotFoundArt, notFoundOffsets } from "./not-found-art";
import { moved, solidFacets } from "./parts";

// The state art (spec 0020.4, AC-Y1 to AC-Y5). The kit rules and budgets
// run over the registry in art.test.ts; these cover what is its own.

const artCss = readFileSync(new URL("../art/art.css", import.meta.url), "utf8");

describe("the state pieces", () => {
  it("are all registered, so the kit and budget tests cover them", () => {
    expect(states.map((piece) => piece.name)).toEqual([
      "not-found",
      "error",
      "empty-plate",
      "sending",
      "sent",
      "failed",
      "loader",
      ...assistantStates.map((state) => `assistant-${state}`),
    ]);
  });

  // covers: AC-Y3, AC-5 (spec 0020)
  it("only the sent art is named, in the page's language", () => {
    for (const dictionary of [ar, en]) {
      const named = states.flatMap((piece) => {
        const markup = renderToStaticMarkup(piece.render(dictionary.art));
        return markup.includes('aria-hidden="true"') ? [] : [markup];
      });
      expect(named).toHaveLength(1);
      expect(named[0]).toContain('role="img"');
      expect(named[0]).toContain(`aria-label="${dictionary.art.states.sent}"`);
    }
  });

  it("the server renders every piece at rest", () => {
    for (const piece of states) {
      expect(renderToStaticMarkup(piece.render(en.art))).toContain(
        'data-art-state="rest"',
      );
    }
  });
});

describe("moved facets", () => {
  it("shifts every corner and leaves the source alone", () => {
    const [facet] = solidFacets([24, 24], 20);
    if (!facet) throw new Error("no facet");
    const before = structuredClone(facet);
    const after = moved(facet, [3, -4]);
    facet.polys[0]?.points.forEach(([x, y], i) => {
      expect(after.polys[0]?.points[i]).toEqual([x + 3, y - 4]);
    });
    expect(facet).toEqual(before);
  });

  // covers: AC-Y1, AC-Y3 (the motion reads the drawing's own offsets)
  it("hand their way home to the CSS", () => {
    const markup = renderToStaticMarkup(<NotFoundArt />);
    notFoundOffsets.forEach(([dx, dy], i) => {
      expect(markup).toContain(`--x${i}:${-dx}px`);
      expect(markup).toContain(`--y${i}:${-dy}px`);
      expect(artCss).toContain(`--x: var(--x${i});`);
      expect(artCss).toContain(`--y: var(--y${i});`);
    });
    // The sent facets fly in from their offsets instead.
    const sent = renderToStaticMarkup(<SentArt label="Sent" />);
    sentOffsets.forEach(([dx, dy], i) => {
      expect(sent).toContain(`--x${i}:${dx}px`);
      expect(sent).toContain(`--y${i}:${dy}px`);
    });
  });
});

describe("the error art", () => {
  // covers: AC-Y1
  it("cracks one facet: the same logo facet twice, cut on both sides", () => {
    const parts = errorShapes().map((shape) => shape.part);
    expect(parts.filter((part) => part === "root")).toHaveLength(1);
    expect(parts.filter((part) => part === "tip")).toHaveLength(1);
    expect(parts).not.toContain("facet-2");
    const markup = renderToStaticMarkup(<ErrorArt />);
    expect(markup).toMatch(/--root:polygon\(/);
    expect(markup).toMatch(/--tip:polygon\(/);
  });

  it("runs the crack from the wing's top edge to its inner edge", () => {
    const root = errorShapes().find((shape) => shape.part === "root");
    const [valley, tip, point] = root?.polys[0]?.points ?? [];
    const [start, end] = [crack[0], crack[crack.length - 1]];
    if (!valley || !tip || !point || !start || !end)
      throw new Error("no crack");
    const off = (
      p: readonly [number, number],
      a: readonly [number, number],
      b: readonly [number, number],
    ) =>
      Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) /
      Math.hypot(b[0] - a[0], b[1] - a[1]);
    expect(off(start, valley, tip)).toBeLessThan(0.5);
    expect(off(end, point, tip)).toBeLessThan(0.5);
  });
});

describe("the form and loader art", () => {
  // covers: AC-Y3
  it("puts only the fourth facet out of place when sending failed", () => {
    const whole = solidFacets([21, 22.5], 19);
    failedShapes().forEach((shape, i) => {
      const [x, y] = shape.polys[0]?.points[0] ?? [0, 0];
      const [hx, hy] = whole[i]?.polys[0]?.points[0] ?? [0, 0];
      expect([x - hx, y - hy].map((v) => Number(v.toFixed(3)))).toEqual(
        i === 3 ? [...failedOffset] : [0, 0],
      );
    });
  });

  // covers: AC-Y3, AC-Y4
  it("draw all four facets, in the logo's order", () => {
    for (const art of [<SendingArt key="s" />, <Loader key="l" />]) {
      const markup = renderToStaticMarkup(art);
      expect(
        [...markup.matchAll(/data-part="(facet-\d)"/g)].map(([, name]) => name),
      ).toEqual(["facet-0", "facet-1", "facet-2", "facet-3"]);
    }
    expect(renderToStaticMarkup(<FailedArt />)).toContain("facet-3");
  });
});

describe("the assistant's face", () => {
  // covers: AC-Y5 (each state still reads with no motion)
  it("draws each state differently", () => {
    const drawings = assistantStates.map((state) =>
      renderToStaticMarkup(<AssistantFace state={state} />).replaceAll(
        `assistant-${state}`,
        "assistant",
      ),
    );
    expect(new Set(drawings).size).toBe(assistantStates.length);
  });

  // covers: AC-Y5 (the face never jumps between states)
  it("keeps the orb's size and place in every state", () => {
    const orbs = assistantStates.map((state) => {
      const filled = assistantShapes(state)
        .flatMap((shape) => shape.circles ?? [])
        .filter((circle) => circle.stroke && circle.fill);
      return filled.map(({ cx, cy, r }) => [cx, cy, r]);
    });
    expect(orbs).toEqual(assistantStates.map(() => [[24, 24, 17]]));
  });

  // covers: AC-Y5 (three two tone slivers of the V, clear of the orb)
  it("thinks with three slivers that never touch the orb as they turn", () => {
    const slivers = assistantShapes("thinking").filter(
      (shape) => shape.part === "orbit",
    );
    expect(slivers.every((shape) => shape.logo)).toBe(true);
    expect(slivers.map((shape) => shape.polys[0]?.fill)).toEqual(
      Array.from({ length: 3 }, () => ["light", "dark"]).flat(),
    );
    for (const [x, y] of slivers.flatMap(pointsOf)) {
      const radius = Math.hypot(x - 24, y - 24);
      expect(radius).toBeGreaterThan(18);
      expect(radius).toBeLessThan(24);
    }
  });

  it("is decoration unless its caller names it", () => {
    expect(renderToStaticMarkup(<AssistantFace state="idle" />)).toContain(
      'aria-hidden="true"',
    );
    expect(
      renderToStaticMarkup(<AssistantFace state="idle" label="Assistant" />),
    ).toContain('aria-label="Assistant"');
  });
});

describe("the error page's words", () => {
  // covers: AC-Y1
  it("name no technical detail and use no dash as punctuation", () => {
    for (const { ui } of [ar, en]) {
      for (const line of Object.values(ui.errorPage)) {
        expect(line).not.toMatch(/[-–—]|error|code|server|500/i);
      }
    }
  });
});
