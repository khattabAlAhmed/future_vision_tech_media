import { describe, expect, it, vi } from "vitest";

import { dictionaryFor } from "@/lib/i18n/dictionary";
import { locales } from "@/lib/i18n/editions";

import { vCorners } from "../v3d/geometry";
import { smoothstep } from "./math";
import { vMesh, vStride } from "./mesh";
import { reaction, type WorldName } from "./pieces";
import { reactionLines } from "./shaders";
import { buildWorld, groupAt, placesOf, stride } from "./world";

// The dictionary reads the edition from the route, which only a page has.
vi.mock("next/root-params", () => ({ edition: async () => "ar" }));

const worlds: readonly WorldName[] = ["yemen", "saudi"];

interface Moved {
  dx: number;
  dy: number;
  dz: number;
  tall: number;
  turn: number;
  glow: number;
  grow: number;
}

/** The shader's own lines, run here: `float` is the only word to change. */
const react = new Function(
  "kind",
  "q",
  "order",
  "ox",
  "oy",
  "oz",
  "smoothstep",
  "sq",
  `const { exp, sin, abs, max } = Math;
  let dx = 0, dy = 0, dz = 0, tall = 1, turn = 0, glow = 0, grow = 0;
  ${reactionLines.replaceAll("float ", "let ")}
  return { dx, dy, dz, tall, turn, glow, grow };`,
) as (...args: unknown[]) => Moved;

/** Every box of every place, with where it stands in its place. */
const pieces = worlds.flatMap((world) => {
  const boxes = buildWorld(world);
  const places = placesOf(world);
  return Array.from({ length: boxes.length / stride }, (_, i) => {
    const [x = 0, y = 0, z = 0] = boxes.subarray(i * stride);
    const place = places[(boxes[i * stride + groupAt] ?? 0) - 1];
    const order = boxes[i * stride + groupAt + 1] ?? 0;
    return place
      ? [{ place, order, x: x - place.x, y: y - place.base, z: z - place.z }]
      : [];
  }).flat();
});
const after = (q: number) =>
  pieces.map(({ place, order, x, y, z }) => ({
    key: place.key,
    kind: place.react,
    ...react(
      place.react,
      q,
      order,
      x,
      y,
      z,
      smoothstep,
      (value: number) => value * value,
    ),
  }));

describe("the two worlds", () => {
  // covers: AC-1
  it("have the six places of their country", () => {
    expect(placesOf("yemen").map(({ key }) => key)).toEqual(
      expect.arrayContaining([
        "sanaa",
        "shibam",
        "hajar",
        "marib",
        "aden",
        "socotra",
      ]),
    );
    expect(placesOf("saudi").map(({ key }) => key)).toEqual(
      expect.arrayContaining([
        "riyadh",
        "diriyah",
        "alula",
        "jeddah",
        "asir",
        "ahsa",
      ]),
    );
    for (const world of worlds) expect(placesOf(world)).toHaveLength(6);
  });

  // covers: AC-1, AC-4
  it("have a name and a region for each place in both languages", () => {
    for (const locale of locales) {
      const { places } = dictionaryFor(locale).ui.landmarks;
      const script = locale === "ar" ? /^[؀-ۿ ]+$/ : /^[A-Za-z' -]+$/;
      for (const world of worlds)
        for (const { key } of placesOf(world)) {
          expect(places[key].name).toMatch(script);
          expect(places[key].region).toMatch(script);
        }
    }
  });

  it("are the same each time, and each place is built", () => {
    for (const world of worlds) {
      const [first, second] = [buildWorld(world), buildWorld(world)].map(
        (boxes) => Buffer.from(boxes.buffer),
      );
      expect(second && first?.equals(second)).toBe(true);
      const groups = new Set(
        Array.from(buildWorld(world)).filter((_, i) => i % stride === groupAt),
      );
      expect([...groups].toSorted()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    }
  });
});

describe("the V", () => {
  // covers: AC-1
  it("stands on the logo's own corners, never mirrored", () => {
    const mesh = vMesh();
    const xy = Array.from({ length: mesh.length / vStride }, (_, i) =>
      mesh.subarray(i * vStride, i * vStride + 2),
    );
    for (const [x, y] of Object.values(vCorners)) {
      const gap = Math.min(
        ...xy.map((at) => Math.hypot((at[0] ?? 9) - x, (at[1] ?? 9) - y)),
      );
      // The plates stop a hair short of each other.
      expect(gap).toBeLessThan(0.013);
    }
    const highest = xy.reduce((a, b) => ((b[1] ?? 0) > (a[1] ?? 0) ? b : a));
    expect(highest[0]).toBeGreaterThan(0.9);
  });
});

describe("a reaction", () => {
  const isAtRest = (moved: Moved) =>
    Math.abs(moved.dx) < 1e-3 &&
    Math.abs(moved.dy) < 1e-3 &&
    Math.abs(moved.dz) < 1e-3 &&
    Math.abs(moved.tall - 1) < 1e-3 &&
    Math.abs(Math.sin(moved.turn)) < 1e-3 &&
    Math.abs(moved.glow) < 1e-3 &&
    Math.abs(moved.grow) < 1e-3;

  // covers: AC-5, AC-6
  it("starts and ends with every piece at rest", () => {
    for (const q of [0, 1])
      expect(after(q).filter((moved) => !isAtRest(moved))).toEqual([]);
  });

  // covers: AC-6
  it("never drops, sinks or throws a piece", () => {
    const wrong = Array.from({ length: 51 }, (_, i) => i / 50).flatMap((q) =>
      after(q).filter(
        ({ dx, dy, dz, tall }) =>
          dy < 0 || dy > 1 || tall < 1 || Math.hypot(dx, dz) > 0.6,
      ),
    );
    expect(wrong).toEqual([]);
  });

  it("does something for every kind", () => {
    const seen = new Set(
      [0.2, 0.3, 0.4, 0.5].flatMap((q) =>
        after(q)
          .filter((moved) => !isAtRest(moved))
          .map(({ kind }) => kind),
      ),
    );
    expect([...seen].toSorted()).toEqual(Object.values(reaction).toSorted());
  });
});
