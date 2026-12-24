// Saudi Arabia (spec 0022, AC-1): Riyadh, Rijal Almaa in Asir, Hegra in
// AlUla, Diriyah, Historic Jeddah and the palms of Al-Ahsa, as lists of
// boxes. Drawn by eye against photographs; the numbers are the drawing.

import {
  material as made,
  reaction,
  seeded,
  type Kit,
  type Place,
} from "./pieces";

export const saudiPlaces: readonly Place[] = [
  {
    key: "riyadh",
    react: reaction.grow,
    x: -3.2,
    z: -2.7,
    base: 0.3,
    r: 1.6,
    h: 3.5,
  },
  {
    key: "asir",
    react: reaction.wave,
    x: 3.0,
    z: -3.7,
    base: 0.72,
    r: 1.6,
    h: 2.4,
  },
  {
    key: "alula",
    react: reaction.carve,
    x: 0.35,
    z: -1.5,
    base: 0,
    r: 0.95,
    h: 1.85,
  },
  {
    key: "diriyah",
    react: reaction.wave,
    x: -2.75,
    z: 1.2,
    base: 0,
    r: 1.2,
    h: 1.45,
  },
  {
    key: "jeddah",
    react: reaction.sea,
    x: 3.55,
    z: -0.5,
    base: 0,
    r: 1,
    h: 1.75,
    isDry: (dx, dz) => Math.hypot(dx, dz) < 1 && dz < 0.45,
    // The fountain.
    ringAt: [-0.1, 1.25],
  },
  {
    key: "ahsa",
    react: reaction.sway,
    x: 1.5,
    z: 1.95,
    base: -0.12,
    r: 1,
    h: 1.35,
    isDry: (dx, dz) => Math.hypot(dx, dz) < 0.8,
  },
];

export function buildSaudi(kit: Kit): void {
  riyadh(kit);
  asir(kit);
  alula(kit);
  diriyah(kit);
  jeddah(kit);
  ahsa(kit);
}

/** Kingdom Centre with its open arch, and Al Faisaliah with its ball. */
function riyadh({ start, put }: Kit): void {
  const p = start(0);
  const y = p.base;
  const x = p.x - 0.28;
  const z = p.z - 0.2;
  put(x, y + 0.09, z, 0.62, 0.09, 0.42, made.stone);
  for (let i = 0; i < 9; i++)
    put(
      x,
      y + 0.18 + 0.22 * (i + 0.5),
      z,
      0.4 - i * 0.012,
      0.108,
      0.17 - i * 0.004,
      made.glass,
    );
  const y1 = y + 0.18 + 0.22 * 9;
  const rows = 9;
  const rh = 0.105;
  for (let i = 0; i < rows; i++) {
    const w = 0.292 - i * 0.002;
    const gap = 0.225 * Math.sqrt((i + 0.6) / rows);
    for (const s of [-1, 1])
      put(
        x + (s * (w + gap)) / 2,
        y1 + rh * (i + 0.5),
        z,
        (w - gap) / 2,
        rh / 2 - 0.002,
        0.13,
        made.glass,
      );
  }
  put(x, y1 + rh * rows + 0.035, z, 0.28, 0.035, 0.12, made.glass);

  const fx = p.x + 0.72;
  const fz = p.z + 0.1;
  put(fx, y + 0.05, fz, 0.42, 0.05, 0.36, made.stone);
  for (let i = 0; i < 9; i++) {
    const w = 0.27 * (1 - i / 11.5);
    put(fx, y + 0.1 + 0.2 * (i + 0.5), fz, w, 0.098, w, made.glass, {
      taper: 0.09,
    });
  }
  for (const yaw of [0, 0.785])
    put(fx, y + 1.99, fz, 0.085, 0.085, 0.085, made.light, { yaw });
  put(fx, y + 2.24, fz, 0.03, 0.17, 0.03, made.glass, { taper: 0.8 });

  const around = [
    [-1.0, 0.45, 0.26, 0.5],
    [-0.62, 0.72, 0.22, 0.34],
    [0.12, 0.62, 0.24, 0.42],
    [0.2, -0.85, 0.24, 0.95],
    [1.12, -0.5, 0.2, 0.75],
    [-1.05, -0.55, 0.22, 0.85],
  ] as const;
  for (const [dx, dz, w, h] of around)
    put(p.x + dx, y + h / 2, p.z + dz, w, h / 2, w * 0.85, made.glass);
}

/** Rijal Almaa: tall stone houses up a hillside, with rows of white quartz. */
function asir({ start, put }: Kit): void {
  const p = start(1);
  const y = p.base;
  const houses = [
    [-0.95, 0.55, 0.52, 3, 0],
    [-0.3, 0.72, 0.5, 3, 0],
    [0.42, 0.62, 0.54, 4, 0],
    [1.02, 0.35, 0.46, 3, 0],
    [-0.72, -0.1, 0.52, 4, 0.22],
    [0.02, 0.02, 0.54, 5, 0.22],
    [0.72, -0.18, 0.5, 4, 0.22],
    [-0.35, -0.72, 0.52, 5, 0.44],
    [0.42, -0.78, 0.54, 5, 0.44],
  ] as const;
  houses.forEach(([dx, dz, w, floors, up], i) => {
    if (up)
      put(p.x + dx, y + up / 2, p.z + dz, w * 0.72, up / 2, w * 0.7, made.rock);
    const yaw = (seeded(i, 7) - 0.5) * 0.24;
    const f = 0.31;
    for (let k = 0; k < floors; k++) {
      const s = 1 - k * 0.045;
      put(
        p.x + dx,
        y + up + f * (k + 0.5),
        p.z + dz,
        (w / 2) * s,
        f / 2 - 0.012,
        w * 0.45 * s,
        made.quartz,
        { yaw },
      );
      put(
        p.x + dx,
        y + up + f * (k + 1) - 0.008,
        p.z + dz,
        (w / 2) * s + 0.014,
        0.012,
        w * 0.45 * s + 0.014,
        made.gypsum,
        { yaw },
      );
    }
  });
}

/** AlUla: the lone tomb of Hegra, cut into one great rock. */
function alula({ start, put }: Kit): void {
  const p = start(2);
  const y = p.base;
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9;
    const h = 1.25 + 0.42 * seeded(k, 3);
    put(
      p.x + Math.cos(a) * 0.36,
      y + h / 2,
      p.z - 0.32 + Math.sin(a) * 0.16,
      0.36,
      h / 2,
      0.28,
      made.carved,
      { yaw: a * 0.5, taper: 0.2 },
    );
  }
  put(p.x, y + 1.52, p.z - 0.3, 0.42, 0.2, 0.3, made.carved, {
    taper: 0.45,
    yaw: 0.2,
  });
  const z = p.z + 0.36;
  put(p.x, y + 0.68, z - 0.14, 0.47, 0.68, 0.14, made.carved);
  for (const s of [-0.38, -0.13, 0.13, 0.38])
    put(p.x + s, y + 0.42, z + 0.03, 0.04, 0.42, 0.03, made.stone);
  put(p.x, y + 0.87, z + 0.03, 0.45, 0.03, 0.045, made.stone);
  put(p.x, y + 1.0, z + 0.03, 0.45, 0.025, 0.045, made.stone);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      put(
        p.x + s * (0.36 - i * 0.045),
        y + 1.05 + i * 0.055,
        z + 0.02,
        0.085 - i * 0.004 + (3 - i) * 0.012,
        0.026,
        0.03,
        made.stone,
      );
  put(p.x, y + 0.21, z + 0.045, 0.1, 0.21, 0.02, made.stone);
  put(p.x, y + 0.18, z + 0.052, 0.062, 0.18, 0.018, made.light);
  put(p.x, y + 0.47, z + 0.045, 0.14, 0.03, 0.03, made.stone, { taper: 0.5 });
}

/** Diriyah: the mud palaces of At-Turaif, with stepped crowns. */
function diriyah({ start, put, round }: Kit): void {
  const p = start(3);
  const y = p.base;
  const keep = (dx: number, dz: number, w: number, d: number, h: number) => {
    put(p.x + dx, y + h / 2, p.z + dz, w, h / 2, d, made.najd, { taper: 0.07 });
    const n = Math.max(2, Math.round(w / 0.085));
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const q = ((i + 0.5) / n) * 2 - 1;
        put(
          p.x + dx + q * w * 0.92,
          y + h + 0.03,
          p.z + dz + s * d * 0.9,
          0.034,
          0.04,
          0.022,
          made.gypsum,
          { taper: 0.6 },
        );
      }
  };
  keep(0, 0.5, 1.0, 0.07, 0.34);
  keep(-0.5, -0.05, 0.42, 0.3, 0.72);
  keep(0.42, 0.0, 0.46, 0.3, 0.6);
  keep(0.02, -0.35, 0.36, 0.26, 0.92);
  const towers = [
    [-0.95, 0.42, 0.15, 0.95],
    [0.95, 0.42, 0.15, 0.8],
    [0.72, -0.4, 0.17, 1.2],
    [-0.82, -0.42, 0.14, 1.02],
  ] as const;
  for (const [dx, dz, r, h] of towers) {
    round(p.x + dx, y, p.z + dz, r, h, made.najd, 0.24);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047;
      put(
        p.x + dx + Math.cos(a) * r * 0.66,
        y + h + 0.03,
        p.z + dz + Math.sin(a) * r * 0.66,
        0.026,
        0.04,
        0.026,
        made.gypsum,
        { taper: 0.6, yaw: -a },
      );
    }
  }
}

/** Jeddah: Al Balad's coral houses, their wooden bays, and the fountain. */
function jeddah({ start, put }: Kit): void {
  const p = start(4);
  const y = p.base;
  const houses = [
    [-0.72, -0.35, 0.5, 4],
    [-0.08, -0.5, 0.52, 5],
    [0.55, -0.4, 0.5, 4],
    [-0.42, 0.12, 0.44, 3],
    [0.22, 0.1, 0.46, 3],
  ] as const;
  houses.forEach(([dx, dz, w, floors], i) => {
    const f = 0.29;
    const x = p.x + dx;
    const z = p.z + dz;
    const bays = floors > 3 || i % 2 ? [-0.24, 0.24] : [0];
    for (let k = 0; k < floors; k++) {
      put(x, y + f * (k + 0.5), z, w / 2, f / 2 - 0.004, w * 0.46, made.coral);
      if (!k) continue;
      for (const s of bays)
        put(
          x + s * w,
          y + f * (k + 0.5),
          z + w * 0.46 + 0.035,
          s ? 0.07 : 0.12,
          f * 0.42,
          0.045,
          made.wood,
        );
    }
    const top = y + f * floors;
    put(x, top + 0.02, z, w / 2 + 0.02, 0.022, w * 0.46 + 0.02, made.gypsum);
    for (let k = 0; k < 4; k++)
      put(
        x - w * 0.42 + k * w * 0.28,
        top + 0.07,
        z + w * 0.44,
        0.022,
        0.035,
        0.02,
        made.gypsum,
      );
  });
  const fx = p.x - 0.1;
  const fz = p.z + 1.25;
  put(fx, y - 0.2, fz, 0.13, 0.07, 0.13, made.stone);
  for (let k = 0; k < 9; k++) {
    const w = 0.026 + k * 0.005;
    put(fx, y - 0.1 + 0.19 * (k + 0.5), fz, w, 0.09, w, made.light, { yaw: k });
  }
}

/** Al-Ahsa: date palms. */
function ahsa({ start, put }: Kit): void {
  const p = start(5);
  const y = p.base;
  const palms = [
    [-0.32, 0.1, 1],
    [0.3, -0.3, 0.86],
    [0.42, 0.42, 0.66],
    [-0.62, -0.42, 0.72],
  ] as const;
  for (const [dx, dz, s] of palms) {
    const x = p.x + dx;
    const z = p.z + dz;
    for (let k = 0; k < 7; k++) {
      const w = (0.05 - k * 0.002) * s;
      put(x, y + 0.13 * s * (k + 0.5), z, w, 0.063 * s, w, made.trunk, {
        yaw: k * 0.5,
      });
    }
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * 6.283;
      const up = k % 2;
      put(
        x + Math.sin(a) * 0.17 * s,
        y + (0.98 + up * 0.05) * s,
        z + Math.cos(a) * 0.17 * s,
        0.035 * s,
        0.014 * s,
        0.17 * s,
        made.leaf,
        { yaw: -a, tilt: up ? -0.5 : -0.12 },
      );
      put(
        x + Math.sin(a) * 0.4 * s,
        y + (0.93 + up * 0.14) * s,
        z + Math.cos(a) * 0.4 * s,
        0.028 * s,
        0.012 * s,
        0.13 * s,
        made.leaf,
        { yaw: -a, tilt: up ? 0.35 : 0.75 },
      );
    }
    for (const a of [0, 2.1, 4.2])
      put(
        x + Math.sin(a) * 0.075 * s,
        y + 0.86 * s,
        z + Math.cos(a) * 0.075 * s,
        0.028 * s,
        0.055 * s,
        0.028 * s,
        made.wood,
      );
  }
}
