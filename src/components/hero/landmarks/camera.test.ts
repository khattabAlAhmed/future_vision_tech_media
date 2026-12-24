import { describe, expect, it } from "vitest";

import {
  cameraFor,
  maxOrbit,
  project,
  restPose,
  seenBoxes,
  type View,
} from "./camera";
import { pick } from "./pick";
import type { WorldName } from "./pieces";
import { anchorFor, pictureSize, shiftFor, type Shape } from "./pictures";
import { buildWorld, groupAt, placesOf, stride, vPlace } from "./world";

const view = (
  shape: Shape,
  shift: number,
  width: number,
  height: number,
): View => ({ shape, shift, width, height, frame: height });

const screens = {
  ltr: view("wide", shiftFor.ltr, 1440, 810),
  rtl: view("wide", shiftFor.rtl, 1440, 810),
  phone: view("phone", 0, 390, 456),
};
const worlds: readonly WorldName[] = ["yemen", "saudi"];

describe("picking", () => {
  // covers: AC-5
  for (const [name, screen] of Object.entries(screens))
    for (const world of worlds)
      it(`finds each place of ${world} from where it shows, ${name}`, () => {
        const camera = cameraFor(screen, restPose);
        const places = placesOf(world);
        const found = places.map(({ x, base, h, z }) => {
          const [sx, sy] = project(camera, [x, base + h * 0.7, z]);
          expect(sx).toBeGreaterThan(0);
          expect(sx).toBeLessThan(1);
          return pick(camera, places, sx, sy).place;
        });
        expect(found).toEqual(places.map((_, index) => index));
      });

  it("finds the V, and the ground beside everything", () => {
    for (const screen of Object.values(screens)) {
      const camera = cameraFor(screen, restPose);
      const places = placesOf("yemen");
      const { x, y, z, scale } = vPlace;
      const [ex, ey] = project(camera, [x - 0.13 * scale, y + 0.14 * scale, z]);
      expect(pick(camera, places, ex, ey)).toMatchObject({
        place: -1,
        isV: true,
      });
      const [gx, gy] = project(camera, [-1.4, 0, 2]);
      const ground = pick(camera, places, gx, gy);
      expect(ground).toMatchObject({ place: -1, isV: false });
      expect(ground.ground[0]).toBeCloseTo(-1.4, 3);
      expect(ground.ground[2]).toBeCloseTo(2, 3);
    }
  });
});

describe("the live view and the picture", () => {
  // covers: AC-3
  it("are cropped alike, as object-fit does", () => {
    for (const { shape, shift, width, height } of Object.values(screens)) {
      const file = pictureSize[shape];
      const ratio = file.width / file.height;
      const across = Math.max(width, height * ratio);
      const [ax, ay] = anchorFor(shape, shift);
      const whole = cameraFor(
        view(shape, shift, file.width, file.height),
        restPose,
      );
      const live = cameraFor(view(shape, shift, width, height), restPose);
      for (const { x, base, z } of placesOf("yemen")) {
        const [px, py] = project(whole, [x, base, z]);
        const [lx, ly] = project(live, [x, base, z]);
        expect(lx * width).toBeCloseTo((width - across) * ax + px * across, 3);
        expect(ly * height).toBeCloseTo(
          (height - across / ratio) * ay + (py * across) / ratio,
          3,
        );
      }
    }
  });
});

describe("the ground that is left out", () => {
  const count = (boxes: Float32Array, isPlace: boolean) =>
    Array.from({ length: boxes.length / stride }).filter(
      (_, i) => Boolean(boxes[i * stride + groupAt]) === isPlace,
    ).length;

  it("is ground only, and never ground that a turn can show", () => {
    for (const world of worlds)
      for (const { shape, shift } of Object.values(screens)) {
        const all = buildWorld(world);
        const seen = seenBoxes(all, shape, shift);
        expect(count(seen, true)).toBe(count(all, true));
        expect(count(seen, false)).toBeLessThan(count(all, false));

        const kept = new Set(
          Array.from({ length: seen.length / stride }, (_, i) =>
            seen.subarray(i * stride, i * stride + 3).join(),
          ),
        );
        const { width, height } = pictureSize[shape];
        for (const orbit of [-maxOrbit, -0.21, 0.07, maxOrbit]) {
          const camera = cameraFor(view(shape, shift, width, height), {
            ...restPose,
            orbit,
          });
          const missing: string[] = [];
          for (let at = 0; at < all.length; at += stride) {
            const [x = 0, y = 0, z = 0] = all.subarray(at, at + 3);
            const [sx, sy] = project(camera, [x, y, z]);
            const isShown =
              z < camera.eye[2] - 1 && sx > 0 && sx < 1 && sy > 0 && sy < 1;
            const name = [x, y, z].join();
            if (isShown && !kept.has(name)) missing.push(name);
          }
          expect(missing).toEqual([]);
        }
      }
  });
});
