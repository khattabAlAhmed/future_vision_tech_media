// Yemen (spec 0022, AC-1): Old Sana'a, Shibam, Dar al-Hajar, Marib, Sira in
// Aden and Socotra, as lists of boxes. Drawn by eye against photographs; the
// numbers are the drawing.

import {
  material as made,
  reaction,
  seeded,
  type Kit,
  type Place,
} from "./pieces";

export const yemenPlaces: readonly Place[] = [
  {
    key: "sanaa",
    react: reaction.wave,
    x: -3.15,
    z: -2.7,
    base: 0.3,
    r: 1.7,
    h: 2.5,
  },
  {
    key: "shibam",
    react: reaction.wave,
    x: 3.35,
    z: -3.5,
    base: 0.3,
    r: 1.55,
    h: 2.6,
  },
  {
    key: "hajar",
    react: reaction.turn,
    x: 0.35,
    z: -1.5,
    base: 0,
    r: 0.95,
    h: 2.2,
  },
  {
    key: "marib",
    react: reaction.keys,
    x: -2.75,
    z: 1.3,
    base: 0,
    r: 1.1,
    h: 1.35,
  },
  {
    key: "aden",
    react: reaction.sea,
    x: 3.35,
    z: -0.05,
    base: -0.2,
    r: 0.95,
    h: 1.7,
    isDry: (dx, dz) => Math.hypot(dx, dz) < 0.5,
  },
  {
    key: "socotra",
    react: reaction.sway,
    x: 1.55,
    z: 1.95,
    base: -0.12,
    r: 1,
    h: 1.4,
    isDry: (dx, dz) => Math.hypot(dx, dz) < 0.8,
  },
];

export function buildYemen(kit: Kit): void {
  sanaa(kit);
  shibam(kit);
  hajar(kit);
  marib(kit);
  aden(kit);
  socotra(kit);
}

/** The old city, its gate (Bab al-Yemen) and a minaret. */
function sanaa({ start, put, house, round }: Kit): void {
  const p = start(0);
  const y = p.base;
  const houses = [
    [-1.0, -0.75, 0.62, 5],
    [-0.25, -1.05, 0.7, 6],
    [0.55, -0.85, 0.6, 5],
    [1.12, -0.35, 0.56, 4],
    [-1.15, 0.05, 0.56, 4],
    [-0.45, -0.25, 0.58, 5],
    [0.35, -0.1, 0.56, 4],
  ] as const;
  houses.forEach(([dx, dz, width, floors], i) =>
    house(p.x + dx, y, p.z + dz, width, width * 0.92, floors, {
      room: i % 2 === 0,
      yaw: (seeded(i, 3) - 0.5) * 0.3,
    }),
  );

  const mx = p.x - 0.8;
  const mz = p.z + 0.62;
  round(mx, y, mz, 0.15, 0.5, made.gypsum);
  round(mx, y + 0.5, mz, 0.105, 1.15, made.brick, 0.12);
  round(mx, y + 1.65, mz, 0.15, 0.06, made.gypsum);
  round(mx, y + 1.71, mz, 0.085, 0.26, made.gypsum);
  round(mx, y + 1.97, mz, 0.09, 0.16, made.gypsum, 0.85);

  const gx = p.x + 0.35;
  const gz = p.z + 0.95;
  round(gx - 0.42, y, gz, 0.17, 0.62, made.stone, 0.12);
  round(gx + 0.42, y, gz, 0.17, 0.62, made.stone, 0.12);
  put(gx, y + 0.36, gz, 0.3, 0.36, 0.11, made.gate);
  put(gx, y + 0.76, gz, 0.33, 0.035, 0.13, made.gypsum);
  for (let i = 0; i < 5; i++)
    put(gx - 0.24 + i * 0.12, y + 0.83, gz, 0.03, 0.04, 0.05, made.gypsum);
}

/** Shibam in Hadhramaut: tall mud towers, shoulder to shoulder, white on top. */
function shibam({ start, put, house }: Kit): void {
  const p = start(1);
  const y = p.base;
  put(p.x, y + 0.12, p.z + 1.12, 1.2, 0.12, 0.05, made.mud);
  put(p.x - 1.2, y + 0.12, p.z + 0.1, 0.05, 0.12, 1.05, made.mud);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const k = i * 4 + j;
      if (k === 3) continue;
      house(
        p.x - 0.88 + i * 0.585 + (seeded(k, 1) - 0.5) * 0.1,
        y,
        p.z - 0.85 + j * 0.53 + (seeded(k, 2) - 0.5) * 0.08,
        0.47,
        0.43,
        5 + Math.round(seeded(k, 5) * 2.4) - (j === 3 ? 2 : 0),
        { material: made.mud, whiteTop: true, floor: 0.295, lean: 0.03 },
      );
    }
}

/** Dar al-Hajar: the palace on its rock. */
function hajar({ start, put, house }: Kit): void {
  const p = start(2);
  let y = p.base;
  const rock = [
    [0.72, 0.62, 0.3],
    [0.62, 0.54, 0.26],
    [0.52, 0.48, 0.26],
    [0.44, 0.42, 0.2],
  ] as const;
  rock.forEach(([w, d, h], i) => {
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + i;
      put(
        p.x + Math.cos(a) * w * 0.32,
        y + h / 2,
        p.z + Math.sin(a) * d * 0.32,
        w * 0.55,
        h / 2 + seeded(i, k) * 0.05,
        d * 0.5,
        made.rock,
        { yaw: a * 0.6, taper: 0.16 },
      );
    }
    y += h;
  });
  house(p.x - 0.05, y, p.z - 0.02, 0.6, 0.52, 3, { floor: 0.27, room: true });
  house(p.x + 0.33, y - 0.04, p.z + 0.12, 0.3, 0.34, 2, { floor: 0.25 });
}

/** Marib: the temple's columns. One is broken, and finishes in light. */
function marib({ start, put }: Kit): void {
  const p = start(3);
  const y = p.base;
  put(p.x, y + 0.05, p.z, 1.02, 0.05, 0.5, made.stone);
  put(p.x, y + 0.14, p.z, 0.9, 0.04, 0.4, made.stone);
  for (let i = 0; i < 6; i++) {
    const x = p.x - 0.7 + i * 0.28;
    const broken = i === 5;
    const h = broken ? 0.42 : 0.95;
    const n = broken ? 2 : 4;
    for (let k = 0; k < n; k++)
      put(
        x,
        y + 0.18 + (h / n) * (k + 0.5),
        p.z - 0.05,
        0.062,
        h / n / 2 - 0.004,
        0.075,
        made.stone,
      );
    if (broken) continue;
    put(x, y + 0.18 + h + 0.03, p.z - 0.05, 0.085, 0.03, 0.098, made.gypsum);
    put(x, y + 0.18 + h + 0.085, p.z - 0.05, 0.05, 0.025, 0.06, made.gypsum);
  }
  for (let k = 0; k < 3; k++)
    put(
      p.x + 0.7,
      y + 0.6 + 0.19 * (k + 0.5),
      p.z - 0.05,
      0.062,
      0.09,
      0.075,
      made.light,
    );
  put(p.x + 0.62, y + 0.24, p.z + 0.26, 0.2, 0.06, 0.07, made.stone, {
    yaw: 0.5,
  });
}

/** Aden: Sira fortress on its rock in the sea. */
function aden({ start, put, round }: Kit): void {
  const p = start(4);
  let y = p.base - 0.1;
  const rock = [
    [0.82, 0.3],
    [0.66, 0.26],
    [0.5, 0.24],
  ] as const;
  rock.forEach(([w, h], i) => {
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + i * 0.7;
      put(
        p.x + Math.cos(a) * w * 0.4,
        y + h / 2,
        p.z + Math.sin(a) * w * 0.34,
        w * 0.44,
        h / 2 + seeded(i, k + 9) * 0.07,
        w * 0.4,
        made.rock,
        { yaw: a, taper: 0.2 },
      );
    }
    y += h;
  });
  round(p.x - 0.3, y - 0.05, p.z + 0.12, 0.19, 0.5, made.stone, 0.08);
  round(p.x + 0.32, y - 0.05, p.z - 0.02, 0.16, 0.62, made.stone, 0.08);
  put(p.x, y + 0.13, p.z, 0.3, 0.18, 0.15, made.stone);
  for (let i = 0; i < 5; i++)
    put(
      p.x - 0.22 + i * 0.11,
      y + 0.345,
      p.z + 0.1,
      0.03,
      0.035,
      0.03,
      made.stone,
    );
  const towers = [
    [-0.3, 0.12, 0.19, 0.45],
    [0.32, -0.02, 0.16, 0.57],
  ] as const;
  for (const [x, z, r, t] of towers)
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047;
      put(
        p.x + x + Math.cos(a) * r * 0.82,
        y + t + 0.03,
        p.z + z + Math.sin(a) * r * 0.82,
        0.03,
        0.035,
        0.03,
        made.stone,
        { yaw: -a },
      );
    }
}

/** Socotra: dragon blood trees, an umbrella of branches and a flat crown. */
function socotra({ start, put }: Kit): void {
  const p = start(5);
  const y = p.base;
  const trees = [
    [-0.3, 0.05, 1.0],
    [0.42, -0.28, 0.72],
    [0.38, 0.42, 0.55],
  ] as const;
  const crown = [
    [0.52, 15, 0.93],
    [0.36, 11, 1.0],
    [0.17, 6, 1.055],
  ] as const;
  for (const [dx, dz, s] of trees) {
    const x = p.x + dx;
    const z = p.z + dz;
    put(x, y + 0.3 * s, z, 0.055 * s, 0.32 * s, 0.055 * s, made.trunk, {
      taper: 0.25,
      yaw: 0.4,
    });
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * 6.283;
      const l = 0.25 * s;
      put(
        x + Math.sin(a) * l * 0.62,
        y + 0.74 * s,
        z + Math.cos(a) * l * 0.62,
        0.017 * s,
        l * 0.9,
        0.017 * s,
        made.trunk,
        { yaw: -a, tilt: 0.72 },
      );
    }
    crown.forEach(([r, n, h], q) => {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283 + q;
        put(
          x + Math.sin(a) * r * s,
          y + h * s,
          z + Math.cos(a) * r * s,
          0.1 * s,
          0.045 * s,
          0.13 * s,
          made.leaf,
          { yaw: -a, tilt: 0.16 },
        );
      }
    });
  }
}
