// A world as numbers (spec 0022): the ground, the V's place in it, and the
// six places on it, from a fixed seed, so the still pictures and the live
// scene are always the same world. Pure; the drawing is in scene.ts.

import {
  material,
  seeded,
  type Kit,
  type Place,
  type WorldName,
} from "./pieces";
import { smoothstep } from "./math";
import { buildSaudi, saudiPlaces } from "./world-saudi";
import { buildYemen, yemenPlaces } from "./world-yemen";

/** Numbers per box: middle, half sizes, yaw, tilt, taper, material, group, order, seed. */
export const stride = 13;
/** Where the group number sits in a box: 0 is the ground, then the places. */
export const groupAt = 10;

const tile = 0.5;

/** The V: its middle in the world, and how big it stands. */
export const vPlace = { x: 0, y: 3.62, z: -6.6, scale: 2.9 } as const;

export const placesOf = (world: WorldName): readonly Place[] =>
  world === "saudi" ? saudiPlaces : yemenPlaces;

/** Smooth noise between 0 and 1. */
function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const f = x - i;
  const g = y - j;
  const u = f * f * (3 - 2 * f);
  const v = g * g * (3 - 2 * g);
  return (
    (seeded(i, j) * (1 - u) + seeded(i + 1, j) * u) * (1 - v) +
    (seeded(i, j + 1) * (1 - u) + seeded(i + 1, j + 1) * u) * v
  );
}

export function isSea(x: number, z: number): boolean {
  const edge = 0.8 * (noise(x * 0.6 + 4, z * 0.6) - 0.5);
  return x + z * 0.55 + edge > 2.05 && z > -1.5 + edge && x > 0.5;
}

/** A peak or a flat topped hill: x, z, reach, height. */
type Hill = readonly [number, number, number, number];

const yemenPeaks: readonly Hill[] = [
  [-9.5, -12.5, 6, 5.2],
  [-5.2, -14, 4.6, 3.3],
  [-14.5, -11, 6, 4.4],
  [7.6, -13, 5.5, 4.2],
  [12.5, -10.5, 5.5, 4.6],
  [2.6, -15.5, 4, 2],
];

const saudiPlateaus: readonly Hill[] = [
  [-10, -12.5, 6.5, 3.6],
  [-4.6, -14.5, 3.6, 2.5],
  [9, -12.5, 6, 3.3],
  [3.4, -16, 3.4, 1.7],
];

/** Yemen's highlands stand in peaks; Saudi Arabia's plateaus are cut flat. */
function hills(world: WorldName, x: number, z: number): number {
  const grain = noise(x * 0.8, z * 0.8);
  if (world === "saudi") {
    const flat = ([px, pz, r, a]: Hill) =>
      Math.min(
        a,
        a * 2.6 * Math.max(0, 1 - Math.hypot((x - px) * 0.8, z - pz) / r),
      );
    return Math.max(...saudiPlateaus.map(flat)) * (0.94 + 0.12 * grain);
  }
  const peak = ([px, pz, r, a]: Hill) =>
    a * Math.max(0, 1 - Math.hypot(x - px, z - pz) / r) ** 1.35;
  return Math.max(...yemenPeaks.map(peak)) * (0.8 + 0.45 * grain);
}

/** The level of the land: a mound for the V, then the far hills, in terraces. */
export function groundAt(world: WorldName, x: number, z: number): number {
  const place = placesOf(world).findLast(
    (p) => Math.hypot(x - p.x, z - p.z) < p.r,
  );
  if (place) return place.base;
  const mound =
    1.32 * Math.exp(-((x - vPlace.x) ** 2 / 3.2 + (z - vPlace.z) ** 2 / 2.4));
  const sides =
    smoothstep(5.5, 9, Math.abs(x)) *
    smoothstep(1, -5, z) *
    1.1 *
    noise(x * 0.35, z * 0.35 + 3);
  const roll = 0.35 * noise(x * 0.5, z * 0.5) * smoothstep(2.5, -1, z);
  const height = mound + hills(world, x, z) + sides + roll;
  return Math.round(height / 0.24) * 0.24;
}

/** Every box of a world, `stride` numbers each, the ground first. */
export function buildWorld(world: WorldName): Float32Array {
  const places = placesOf(world);
  const out: number[] = [];
  let group = 0;
  let base = 0;
  let top = 1;

  for (let i = -30; i < 30; i++)
    for (let j = -34; j < 15; j++) {
      const x = (i + 0.5) * tile;
      const z = (j + 0.5) * tile;
      const dry = places.some((p) => p.isDry?.(x - p.x, z - p.z));
      const sea = isSea(x, z) && !dry;
      const h = sea ? -0.3 : groundAt(world, x, z);
      const made = sea ? material.water : material.tile;
      out.push(x, h - 0.9, z, tile / 2, 0.9, tile / 2);
      out.push(0, 0, 0, made, 0, 0, seeded(i, j));
    }

  const put: Kit["put"] = (x, y, z, hx, hy, hz, made, turn = {}) => {
    const order = Math.min(1, Math.max(0, (y - base) / top));
    const seed = seeded(out.length, made);
    out.push(x, y, z, hx, hy, hz);
    out.push(turn.yaw ?? 0, turn.tilt ?? 0, turn.taper ?? 0);
    out.push(made, group, order, seed);
  };

  const house: Kit["house"] = (x, y, z, w, d, floors, style = {}) => {
    const { floor: f = 0.33, yaw = 0, lean = 0.018 } = style;
    const made = style.material ?? material.brick;
    for (let i = 0; i < floors; i++) {
      const s = 1 - i * lean;
      const cy = y + i * f + f / 2;
      const white = i === floors - 1 && style.whiteTop;
      put(
        x,
        cy,
        z,
        (w / 2) * s,
        f / 2 - 0.018,
        (d / 2) * s,
        white ? material.gypsum : made,
        { yaw },
      );
      put(
        x,
        cy + f / 2,
        z,
        (w / 2) * s + 0.012,
        0.018,
        (d / 2) * s + 0.012,
        material.gypsum,
        { yaw },
      );
    }
    const s = 1 - (floors - 1) * lean;
    const ty = y + floors * f + 0.045;
    const c = Math.cos(yaw);
    const n = Math.sin(yaw);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const lx = a * ((w / 2) * s - 0.03);
        const lz = b * ((d / 2) * s - 0.03);
        put(
          x + lx * c + lz * n,
          ty,
          z - lx * n + lz * c,
          0.032,
          0.05,
          0.032,
          material.gypsum,
          { yaw },
        );
      }
    if (style.room)
      put(x, ty + 0.1, z, w * 0.27, 0.15, d * 0.27, material.gypsum, { yaw });
  };

  const round: Kit["round"] = (x, y, z, r, h, made, taper = 0) => {
    for (const yaw of [0, Math.PI / 4])
      put(x, y + h / 2, z, r * 0.93, h / 2, r * 0.93, made, { yaw, taper });
  };

  const start: Kit["start"] = (index) => {
    const place = places[index];
    if (!place) throw new Error(`${world} has no place ${index}`);
    group = index + 1;
    base = place.base;
    top = place.h;
    return place;
  };

  const kit: Kit = { places, start, put, house, round };
  if (world === "saudi") buildSaudi(kit);
  else buildYemen(kit);
  return new Float32Array(out);
}
