// The small made things of the shared service page: the rail with its cells, the
// pins and the handle of a Built page, the glass and the runner of a Seen one,
// and the paper of the request. `node scripts/art/stage-parts.mjs [name ...]`
// draws them into public/art/stages/parts/. Run it without names to get the
// same files again: each thing takes its chance from the one before it.
//
// Each one is a height map lit by one room: a large soft window at the upper
// left, a dim sky and a thin lamp at the lower right.

import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const out =
  process.env.STAGE_PARTS_OUT ??
  fileURLToPath(new URL("../../public/art/stages/parts/", import.meta.url));
mkdirSync(out, { recursive: true });

/** Pixels for each CSS pixel. */
const S = 2;
/** Samples along each side of a pixel. */
const N = 6;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const norm = (v) => {
  const l = Math.hypot(...v);
  return v.map((x) => x / l);
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lin = (h) =>
  [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

// Chance with a fixed start, so every run draws the same files.
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const bell = () => rnd() + rnd() + rnd() - 1.5;

const sun = norm([-0.55, -0.62, 0.8]);
const rim = norm([0.62, 0.55, 0.5]);
/** What a mirror sees in this room. y goes down, z comes to the eye. */
function room(d) {
  const w = dot(d, sun),
    up = -d[1],
    sky =
      mix(0.05, 0.5, step(-0.55, 0.75, up)) *
      mix(0.75, 1.1, step(-1, 1, -d[0]));
  return (
    sky * 1.05 +
    3.6 * step(0.86, 0.95, w) +
    0.5 * step(0.3, 0.95, w) +
    0.9 * step(0.955, 0.985, dot(d, rim))
  );
}
const brass = lin("#ffa63f");
/** Light to a pixel, with soft highlights. */
const film = (v) =>
  255 * clamp((v * (1 + v / 9)) / (1 + v * 0.62)) ** (1 / 2.2);

/**
 * Draws one thing. `height(x, y)` is in CSS pixels; `look(x, y)` gives the
 * surface (rgb, metal, turned, lean, rough, coat, glow), or null for open
 * ground, where only the shadow shows.
 */
async function draw(
  name,
  { w, h, height, look, shadow = 0.62, quality = 90, frames = 1 },
) {
  const W = w * S,
    H = h * S,
    px = Buffer.alloc(W * H * 4 * frames),
    e = 0.12;
  for (let f = 0; f < frames; f++)
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const sum = [0, 0, 0];
        let a = 0;
        for (let s = 0; s < N * N; s++) {
          const x = (i + ((s % N) + rnd()) / N) / S,
            y = (j + (((s / N) | 0) + rnd()) / N) / S,
            z = height(x, y, f),
            m = look(x, y, f);
          // the shadow: walk toward the window, a little differently for each sample.
          const l = norm([
            sun[0] + bell() * 0.3,
            sun[1] + bell() * 0.3,
            sun[2],
          ]);
          let dark = 0;
          for (let t = 0.7; t < 34; t *= 1.22) {
            if (height(x + l[0] * t, y + l[1] * t, f) > z + l[2] * t + 0.15) {
              dark = 1;
              break;
            }
          }
          if (!m) {
            a += dark * shadow;
            continue;
          }
          let n = [
            height(x - e, y, f) - height(x + e, y, f),
            height(x, y - e, f) - height(x, y + e, f),
            2 * e,
          ];
          const r = m.rough ?? 0.05,
            q = (k) => {
              const u = (((s * k + f) % (N * N)) + 0.5) / (N * N) - 0.5;
              return u * (1.6 + 5.6 * u * u);
            };
          // An even spread instead of chance, so metal is smooth.
          n[0] += q(7) * r * e * 2;
          n[1] += q(11) * r * e * 2;
          if (m.lean) {
            n[0] += m.lean[0] * e * 2;
            n[1] += m.lean[1] * e * 2;
          }
          if (m.turned) {
            const k = q(5) * 0.34 * e * 2;
            n[0] += m.turned[0] * k;
            n[1] += m.turned[1] * k;
          }
          n = norm(n);
          const d = [2 * n[2] * n[0], 2 * n[2] * n[1], 2 * n[2] * n[2] - 1],
            see = room(d) * (dark ? 0.5 : 1),
            face = Math.max(0, dot(n, sun)) * (dark ? 0.25 : 1),
            f0 = m.metal ? 1 : 0.045 + 0.95 * (1 - n[2]) ** 5;
          for (let c = 0; c < 3; c++)
            sum[c] += m.metal
              ? m.rgb[c] * (see * 1.02 + face * 0.16)
              : m.rgb[c] * (face * 0.95 + 0.22) +
                see * f0 * (m.coat ?? 1) +
                (m.glow?.[c] ?? 0);
          a += 1;
        }
        const n = N * N,
          o = (j * W * frames + f * W + i) * 4,
          solid = a / n;
        // The colour is shared by all that was covered, so the shadow is black.

        for (let c = 0; c < 3; c++)
          px[o + c] = film(sum[c] / Math.max(a, 0.001));
        px[o + 3] = 255 * clamp(solid);
      }
  const r = await sharp(px, {
    raw: { width: W * frames, height: H, channels: 4 },
  })
    .webp({ quality, alphaQuality: 90, effort: 6 })
    .toFile(`${out}${name}.webp`);
  console.log(name, `${w * frames} by ${h}`, (r.size / 1024).toFixed(1), "KB");
}

/** A plate with round corners: how far inside its edge a point is. */
const inside = (x, y, x0, y0, x1, y1, r) => {
  const qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r,
    qy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r;
  return (
    r -
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) -
    Math.min(Math.max(qx, qy), 0)
  );
};
const bevel = (d, w, h) =>
  d <= 0 ? 0 : d >= w ? h : h * Math.sqrt(1 - (1 - d / w) ** 2);

const things = {
  // Built: a machined brass rail, crowned, with fine lines from the tool. Ends 24, a middle that stretches.
  rail: () => {
    const w = 112,
      h = 44,
      y0 = 10,
      y1 = 32,
      streak = Array.from({ length: 80 }, () => (rnd() - 0.5) * 0.12);
    return [
      "rail",
      {
        w,
        h,
        height: (x, y) => bevel(inside(x, y, 3, y0, w - 3, y1, 4), 2.4, 7),
        look: (x, y) =>
          inside(x, y, 3, y0, w - 3, y1, 4) <= 0
            ? null
            : {
                metal: 1,
                rgb: brass,
                turned: [0, 1],
                lean: [0, ((y - 21) / 11) * 0.42 + streak[((y - y0) * 3) | 0]],
                rough: 0.04,
              },
      },
    ];
  },
  // A cell cut into the rail for each stage: empty, and filled with enamel. Ends 12, a middle that stretches.
  ...Object.fromEntries(
    ["off", "on"].map((n) => [
      `cell-${n}`,
      () => {
        const w = 40,
          h = 16,
          cut = (x, y) => inside(x, y, 2, 2.4, w - 2, 13.6, 5.6),
          on = n === "on";
        return [
          `cell-${n}`,
          {
            w,
            h,
            shadow: 0,
            height: (x, y) => {
              const g = cut(x, y);
              return g <= 0
                ? 7
                : on && g > 1
                  ? 4.6 + 2 * Math.sqrt(clamp(1 - ((y - 8) / 5.4) ** 2))
                  : 7 - bevel(g, 1.5, on ? 2.6 : 5);
            },
            look: (x, y) => {
              const g = cut(x, y);
              if (g <= -0.4) return null;
              if (g <= 1) return { metal: 1, rgb: brass, rough: 0.05 };
              return on
                ? {
                    rgb: lin("#1f959c"),
                    coat: 1.7,
                    rough: 0.05,
                    glow: [0.004, 0.05, 0.06],
                  }
                : { rgb: lin("#0a1718"), coat: 0.6, rough: 0.15 };
            },
          },
        ];
      },
    ]),
  ),
  // A brass pin at each stage.
  pin: () => {
    const height = (x, y) => {
      const r = Math.hypot(x - 11, y - 11);
      return r > 5.2 ? 0 : 6 + 2.4 * Math.sqrt(clamp(1 - (r / 5.4) ** 2));
    };
    return [
      "pin",
      {
        w: 22,
        h: 22,
        height,
        shadow: 0.7,
        look: (x, y) =>
          Math.hypot(x - 11, y - 11) > 5.2
            ? null
            : { metal: 1, rgb: brass, rough: 0.1 },
      },
    ];
  },
  // The handle: a knurled wheel. Six frames, one step of the knurl, so it rolls while the light stays.
  knob: () => {
    const C = 46,
      R = 28,
      teeth = 44,
      height = (x, y, f = 0) => {
        const dx = x - C,
          dy = y - C,
          r = Math.hypot(dx, dy);
        if (r > R + 0.6) return 0;
        const a = Math.atan2(dy, dx) - (f / 6) * ((2 * Math.PI) / teeth),
          wave = (s) =>
            Math.abs(
              (((((a * teeth) / (2 * Math.PI) + s * (r - 24) * 0.17) % 1) + 1) %
                1) -
                0.5,
            ) * 2,
          k = Math.min(wave(1), wave(-1));
        if (r > 21) {
          const out = clamp((R - r + 0.5) / 2);
          return (
            10 * Math.sqrt(out) * 0.8 +
            5 * step(28, 21, r) +
            (r > 21.8 && r < R - 0.4 ? 2.1 * k : 0)
          );
        }

        // The groove round the face.
        if (r > 19.8) return 9;
        const face = 15.5 - 1.9 * step(17.2, 19.8, r);
        if (r > 9.6) return face - 1.3 * step(17, 9.6, r);
        if (r > 8) return 16.4 - 2.6 * Math.abs(r - 8.8);
        return 13.6 + 2.6 * Math.sqrt(clamp(1 - (r / 8.6) ** 2));
      };
    return [
      "knob",
      {
        w: 92,
        h: 92,
        frames: 6,
        height,
        shadow: 0.66,
        quality: 88,
        look: (x, y) => {
          const dx = x - C,
            dy = y - C,
            r = Math.hypot(dx, dy);
          if (r > R + 0.2) return null;
          if (r < 8)
            return {
              rgb: lin("#1f8f97"),
              coat: 1.6,
              rough: 0.04,
              glow: [0, 0.015, 0.02],
            };
          return {
            metal: 1,
            rgb: brass,
            rough: 0.05,
            turned: r < 19.8 && r > 9.6 ? [dx / r, dy / r] : null,
          };
        },
      },
    ];
  },
  // Seen: one piece of coloured glass in a brass foot. Ends 14, a middle that stretches.
  ...Object.fromEntries(
    [
      ["off", "#33484a"],
      ["coral", "#ff6a45"],
      ["amber", "#ffab3d"],
      ["turq", "#4fd0dc"],
      ["teal", "#2f9a90"],
    ].map(([n, hex]) => [
      `glass-${n}`,
      () => {
        const w = 60,
          h = 60,
          x0 = 3,
          x1 = w - 3,
          y0 = 6,
          y1 = 37,
          fy0 = 35,
          fy1 = 45,
          c = lin(hex),
          on = n !== "off";
        const height = (x, y) => {
          const f = inside(x, y, x0 + 3, fy0, x1 - 3, fy1, 1.6),
            g = inside(x, y, x0, y0, x1, y1, 5);
          return Math.max(
            f <= 0 ? 0 : bevel(f, 2, 9),
            g <= 0 ? 0 : bevel(g, 3.6, 6.5),
          );
        };
        return [
          `glass-${n}`,
          {
            w,
            h,
            height,
            shadow: on ? 0 : 0.5,
            look: (x, y) => {
              if (inside(x, y, x0 + 3, fy0, x1 - 3, fy1, 1.6) > 0)
                return {
                  metal: 1,
                  rgb: on
                    ? brass.map((v, i) =>
                        mix(
                          v,
                          v * c[i] * 1.6 + 0.1 * c[i],
                          0.55 * step(fy1, fy0, y),
                        ),
                      )
                    : brass.map((v) => v * 0.62),
                  turned: [0, 1],
                  rough: 0.05,
                };
              const g = inside(x, y, x0, y0, x1, y1, 5);
              if (g <= 0) return null;
              const t = (y - y0) / (y1 - y0),
                back = inside(x, y, x0 + 3.6, y0 + 3.4, x1 - 3.6, y1 + 4, 3),
                wall = back <= 0 ? 1 : 0,
                line = step(0.9, 0.1, Math.abs(back - 0.3)),
                deep = c.map((v) => v ** 1.5);
              // a pane with real thickness: its wall is deeper in colour, the back edge shows through as a bright line, light comes up from the foot.
              if (!on)
                return {
                  rgb: c.map((v) => v * (wall ? 0.5 : 0.12)),
                  coat: wall ? 1.5 : 0.8,
                  rough: 0.03,
                  glow: c.map(
                    (v) => v * (wall ? 0.16 : 0.05 + 0.1 * t) + 0.12 * line,
                  ),
                };
              const lamp = wall ? 0.75 + 0.5 * t : 0.4 + 0.78 * step(0, 1, t);
              return {
                rgb: c.map((v) => v * 0.1),
                coat: wall ? 1.6 : 0.9,
                rough: 0.03,
                glow: c.map(
                  (v, i) =>
                    (wall ? deep[i] * 0.95 + v * 0.1 : v) * lamp +
                    (wall ? 0 : 0.16 * step(0.45, 1, t) * (0.3 + v)) +
                    line * (0.35 + 0.5 * v),
                ),
              };
            },
          },
        ];
      },
    ]),
  ),
  // The runner on the glass: a brass clip that stands over the piece.
  runner: () => {
    const w = 44,
      h = 76,
      height = (x, y) => {
        const d = inside(x, y, 12, 5, 32, 60, 4.5);
        if (d <= 0) return 0;
        const win = inside(x, y, 17.5, 14, 26.5, 40, 3),
          rib =
            y > 45 && y < 57 && d > 2.4
              ? 1.6 * Math.abs((((x - 12) / 2.5) % 1) - 0.5) * 2
              : 0;
        return bevel(d, 3.2, 13) - bevel(win, 1.6, 5) - rib;
      };
    return [
      "runner",
      {
        w,
        h,
        height,
        shadow: 0.7,
        look: (x, y) => {
          if (inside(x, y, 12, 5, 32, 60, 4.5) <= 0) return null;
          if (inside(x, y, 17.5, 14, 26.5, 40, 3) > 1.4)
            return {
              rgb: lin("#f5efe2"),
              coat: 1.2,
              rough: 0.05,
              glow: [0.34, 0.27, 0.16],
            };
          return { metal: 1, rgb: brass, turned: [0, 1], rough: 0.07 };
        },
      },
    ];
  },
};

/** Heavy cotton paper: a tile of soft fibres, lit from the same window. */
async function paper() {
  const n = 256,
    z = new Float32Array(n * n),
    at = (x, y) => z[(((y % n) + n) % n) * n + (((x % n) + n) % n)];
  for (const [cell, amp] of [
    [2, 0.5],
    [5, 0.9],
    [13, 1.1],
  ]) {
    const m = Math.round(n / cell),
      g = Float32Array.from({ length: m * m }, () => rnd()),
      q = (i, j) => g[(((j % m) + m) % m) * m + (((i % m) + m) % m)];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x / n) * m,
          v = (y / n) * m,
          i = Math.floor(u),
          j = Math.floor(v),
          a = step(0, 1, u - i),
          b = step(0, 1, v - j);
        z[y * n + x] +=
          amp *
          mix(
            mix(q(i, j), q(i + 1, j), a),
            mix(q(i, j + 1), q(i + 1, j + 1), a),
            b,
          );
      }
  }
  for (let k = 0; k < 260; k++) {
    let x = rnd() * n,
      y = rnd() * n,
      a = rnd() * 6.3;
    for (let s = 0; s < 14 + rnd() * 20; s++) {
      z[(((y | 0) + n) % n) * n + (((x | 0) + n) % n)] += 0.35;
      a += bell() * 0.4;
      x += Math.cos(a);
      y += Math.sin(a);
    }
  }
  const px = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v =
          ((at(x + 1, y) - at(x - 1, y)) * 0.55 +
            (at(x, y + 1) - at(x, y - 1)) * 0.6) *
          2.2,
        o = (y * n + x) * 3;
      px[o] = clamp(252 + v * 6, 0, 255);
      px[o + 1] = clamp(250 + v * 6, 0, 255);
      px[o + 2] = clamp(244 + v * 6.5, 0, 255);
    }
  const r = await sharp(px, { raw: { width: n, height: n, channels: 3 } })
    .webp({ quality: 80, effort: 6 })
    .toFile(`${out}paper.webp`);
  console.log("paper", (r.size / 1024).toFixed(1), "KB");
}
const want = process.argv.slice(2);
for (const [n, f] of Object.entries(things))
  if (!want.length || want.includes(n)) await draw(...f());
if (!want.length || want.includes("paper")) await paper();
