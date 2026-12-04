// Generates the showcase cover art in seed/assets/showcase/: abstract
// compositions built from the V facets of the logo, one per service, plus a
// wide hero poster and a share image. Deterministic (seeded), so running it
// again gives the same files. Brand colors only.
//
//   node scripts/generate-art.mjs

import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "seed", "assets", "showcase");
mkdirSync(outDir, { recursive: true });

const c = {
  ink950: "#0E1F21",
  ink900: "#16302F",
  ink800: "#24403F",
  teal: "#1F5C5A",
  turquoise: "#5EC6D0",
  amber: "#F2A541",
  coral: "#FF7A59",
  paper: "#F5F3EF",
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const defs = (accent, glow) => `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c.ink950}"/>
      <stop offset="0.55" stop-color="${c.ink900}"/>
      <stop offset="1" stop-color="${c.ink950}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.68" cy="0.42" r="0.6">
      <stop offset="0" stop-color="${glow}" stop-opacity="0.55"/>
      <stop offset="0.45" stop-color="${glow}" stop-opacity="0.12"/>
      <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="facetA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.95"/>
      <stop offset="1" stop-color="${c.teal}" stop-opacity="0.85"/>
    </linearGradient>
    <linearGradient id="facetB" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c.teal}" stop-opacity="0.9"/>
      <stop offset="1" stop-color="${c.ink800}" stop-opacity="0.7"/>
    </linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${accent}" stop-opacity="0"/>
      <stop offset="0.5" stop-color="${accent}" stop-opacity="1"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="dots" width="36" height="36" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.6" fill="${c.paper}" fill-opacity="0.12"/>
    </pattern>
    <pattern id="grid" width="120" height="120" patternUnits="userSpaceOnUse">
      <path d="M120 0H0V120" fill="none" stroke="${c.paper}" stroke-opacity="0.06" stroke-width="1.5"/>
    </pattern>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/>
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.07 0"/>
    </filter>
    <filter id="soft"><feGaussianBlur stdDeviation="40"/></filter>
  </defs>`;

/** The V: two wings meeting at a point, cut into facets. */
function vMark(cx, cy, size, accent, opacity = 1) {
  const s = size;
  const left = `M${cx - s} ${cy - s * 0.9} L${cx - s * 0.52} ${cy - s * 0.9} L${cx} ${cy + s * 0.25} L${cx} ${cy + s * 0.95} Z`;
  const leftInner = `M${cx - s * 0.52} ${cy - s * 0.9} L${cx - s * 0.2} ${cy - s * 0.9} L${cx} ${cy - s * 0.38} L${cx} ${cy + s * 0.25} Z`;
  const right = `M${cx + s} ${cy - s * 0.9} L${cx + s * 0.52} ${cy - s * 0.9} L${cx} ${cy + s * 0.25} L${cx} ${cy + s * 0.95} Z`;
  const rightInner = `M${cx + s * 0.52} ${cy - s * 0.9} L${cx + s * 0.2} ${cy - s * 0.9} L${cx} ${cy - s * 0.38} L${cx} ${cy + s * 0.25} Z`;
  return `<g opacity="${opacity}">
    <path d="${left}" fill="url(#facetA)"/>
    <path d="${leftInner}" fill="${accent}" fill-opacity="0.35"/>
    <path d="${right}" fill="url(#facetB)"/>
    <path d="${rightInner}" fill="${c.paper}" fill-opacity="0.08"/>
    <path d="${left} ${right}" fill="none" stroke="${accent}" stroke-opacity="0.7" stroke-width="2"/>
  </g>`;
}

// Motifs: each draws the service's subject in thin technical lines.
const motifs = {
  browser(w, h, a, r) {
    let out = "";
    for (let i = 0; i < 4; i += 1) {
      const x = w * 0.08 + i * 60;
      const y = h * 0.18 + i * 70;
      const bw = w * 0.5;
      const bh = h * 0.46;
      out += `<g opacity="${0.3 + i * 0.2}">
        <rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${c.ink950}" fill-opacity="0.7" stroke="${a}" stroke-opacity="0.6" stroke-width="2"/>
        <line x1="${x}" y1="${y + 44}" x2="${x + bw}" y2="${y + 44}" stroke="${a}" stroke-opacity="0.5" stroke-width="2"/>
        ${[0, 1, 2].map((k) => `<circle cx="${x + 24 + k * 22}" cy="${y + 22}" r="6" fill="${a}" fill-opacity="${0.3 + k * 0.2}"/>`).join("")}
        ${[0, 1, 2, 3].map((k) => `<rect x="${x + 40}" y="${y + 90 + k * 52}" width="${bw * (0.3 + r() * 0.5)}" height="14" fill="${c.paper}" fill-opacity="0.12"/>`).join("")}
      </g>`;
    }
    return out;
  },
  phone(w, h, a) {
    let out = "";
    for (let i = 0; i < 3; i += 1) {
      const pw = w * 0.17;
      const ph = pw * 2.05;
      const x = w * 0.1 + i * pw * 1.18;
      const y = h * 0.2 + (i % 2) * 90;
      out += `<g>
        <rect x="${x}" y="${y}" width="${pw}" height="${ph}" rx="44" fill="${c.ink950}" fill-opacity="0.75" stroke="${a}" stroke-opacity="${0.4 + i * 0.2}" stroke-width="3"/>
        <rect x="${x + pw * 0.35}" y="${y + 18}" width="${pw * 0.3}" height="12" rx="6" fill="${a}" fill-opacity="0.4"/>
        ${[0, 1, 2, 3, 4].map((k) => `<rect x="${x + 30}" y="${y + 80 + k * 90}" width="${pw - 60}" height="60" fill="${k === 1 ? a : c.paper}" fill-opacity="${k === 1 ? 0.35 : 0.08}"/>`).join("")}
      </g>`;
    }
    return out;
  },
  store(w, h, a, r) {
    let out = "";
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const s = 170;
        const x = w * 0.07 + col * (s + 30);
        const y = h * 0.16 + row * (s + 70);
        const hot = r() > 0.7;
        out += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${hot ? a : c.ink800}" fill-opacity="${hot ? 0.45 : 0.55}" stroke="${a}" stroke-opacity="0.35" stroke-width="2"/>
          <rect x="${x}" y="${y + s + 14}" width="${s * 0.7}" height="10" fill="${c.paper}" fill-opacity="0.15"/>`;
      }
    }
    return out;
  },
  network(w, h, a, r) {
    const nodes = Array.from({ length: 26 }, () => [
      w * (0.06 + r() * 0.55),
      h * (0.12 + r() * 0.76),
    ]);
    let out = "";
    nodes.forEach(([x, y], i) => {
      nodes.slice(i + 1).forEach(([x2, y2]) => {
        const d = Math.hypot(x - x2, y - y2);
        if (d < 330) {
          out += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${a}" stroke-opacity="${0.5 - d / 900}" stroke-width="2"/>`;
        }
      });
    });
    nodes.forEach(([x, y], i) => {
      out += `<circle cx="${x}" cy="${y}" r="${i % 5 === 0 ? 14 : 7}" fill="${i % 5 === 0 ? a : c.paper}" fill-opacity="${i % 5 === 0 ? 0.9 : 0.5}"/>`;
    });
    return out;
  },
  dashboard(w, h, a, r) {
    let out = `<rect x="${w * 0.06}" y="${h * 0.14}" width="${w * 0.58}" height="${h * 0.72}" fill="${c.ink950}" fill-opacity="0.65" stroke="${a}" stroke-opacity="0.4" stroke-width="2"/>`;
    for (let i = 0; i < 12; i += 1) {
      const bh = h * (0.08 + r() * 0.3);
      out += `<rect x="${w * 0.1 + i * 90}" y="${h * 0.8 - bh}" width="52" height="${bh}" fill="${a}" fill-opacity="${0.25 + (i / 12) * 0.6}"/>`;
    }
    let path = `M${w * 0.1} ${h * 0.4}`;
    for (let i = 1; i < 14; i += 1)
      path += ` L${w * 0.1 + i * 80} ${h * (0.24 + r() * 0.2)}`;
    out += `<path d="${path}" fill="none" stroke="${c.paper}" stroke-opacity="0.7" stroke-width="3"/>`;
    return out;
  },
  pipes(w, h, a) {
    let out = "";
    for (let i = 0; i < 7; i += 1) {
      const y = h * (0.16 + i * 0.11);
      const mid = w * (0.2 + (i % 3) * 0.12);
      out += `<path d="M${w * 0.04} ${y} H${mid} q40 0 40 40 V${y + 80} q0 40 40 40 H${w * 0.62}" fill="none" stroke="${i % 2 ? a : c.paper}" stroke-opacity="${i % 2 ? 0.7 : 0.25}" stroke-width="4"/>
        <circle cx="${mid + 40}" cy="${y + 60}" r="10" fill="${a}"/>`;
    }
    return out;
  },
  wireframe(w, h, a) {
    let out = "";
    const cols = [0.06, 0.24, 0.42];
    cols.forEach((cx, i) => {
      out += `<rect x="${w * cx}" y="${h * 0.14}" width="${w * 0.16}" height="${h * 0.72}" fill="none" stroke="${a}" stroke-opacity="${0.3 + i * 0.2}" stroke-width="2" stroke-dasharray="${i === 1 ? "0" : "12 10"}"/>
        <line x1="${w * cx}" y1="${h * 0.14}" x2="${w * (cx + 0.16)}" y2="${h * 0.86}" stroke="${c.paper}" stroke-opacity="0.12" stroke-width="2"/>
        <line x1="${w * (cx + 0.16)}" y1="${h * 0.14}" x2="${w * cx}" y2="${h * 0.86}" stroke="${c.paper}" stroke-opacity="0.12" stroke-width="2"/>`;
    });
    return out;
  },
  rising(w, h, a, r) {
    let out = "";
    for (let k = 0; k < 5; k += 1) {
      let path = `M${w * 0.04} ${h * (0.85 - k * 0.02)}`;
      for (let i = 1; i <= 12; i += 1) {
        path += ` L${w * 0.04 + i * 75} ${h * (0.85 - k * 0.02) - i * i * (3 + k) - r() * 30}`;
      }
      out += `<path d="${path}" fill="none" stroke="${k === 4 ? a : c.paper}" stroke-opacity="${k === 4 ? 0.95 : 0.12 + k * 0.06}" stroke-width="${k === 4 ? 5 : 2}"/>`;
    }
    return out;
  },
  servers(w, h, a) {
    let out = "";
    for (let i = 0; i < 6; i += 1) {
      const y = h * 0.14 + i * 120;
      out += `<rect x="${w * 0.08}" y="${y}" width="${w * 0.46}" height="92" fill="${c.ink950}" fill-opacity="0.75" stroke="${a}" stroke-opacity="0.45" stroke-width="2"/>
        ${[0, 1, 2].map((k) => `<circle cx="${w * 0.08 + 40 + k * 30}" cy="${y + 46}" r="8" fill="${k === 0 ? a : c.paper}" fill-opacity="${k === 0 ? 0.95 : 0.3}"/>`).join("")}
        ${Array.from({ length: 14 }, (_, k) => `<rect x="${w * 0.08 + 200 + k * 34}" y="${y + 30}" width="18" height="32" fill="${c.paper}" fill-opacity="0.1"/>`).join("")}`;
    }
    return out;
  },
  rings(w, h, a) {
    let out = "";
    for (let i = 0; i < 8; i += 1) {
      out += `<circle cx="${w * 0.32}" cy="${h * 0.5}" r="${80 + i * 70}" fill="none" stroke="${i % 3 === 0 ? a : c.paper}" stroke-opacity="${i % 3 === 0 ? 0.7 : 0.12}" stroke-width="${i % 3 === 0 ? 4 : 2}" stroke-dasharray="${i % 2 ? "4 14" : "0"}"/>`;
    }
    return out;
  },
  construction(w, h, a) {
    let out = "";
    for (let i = 0; i < 6; i += 1) {
      out += `<circle cx="${w * 0.3}" cy="${h * 0.5}" r="${120 + i * 90}" fill="none" stroke="${c.paper}" stroke-opacity="0.08" stroke-width="2"/>`;
    }
    out += `<line x1="0" y1="${h * 0.5}" x2="${w}" y2="${h * 0.5}" stroke="${a}" stroke-opacity="0.4" stroke-width="2"/>
      <line x1="${w * 0.3}" y1="0" x2="${w * 0.3}" y2="${h}" stroke="${a}" stroke-opacity="0.4" stroke-width="2"/>
      <line x1="0" y1="0" x2="${w * 0.6}" y2="${h}" stroke="${c.paper}" stroke-opacity="0.1" stroke-width="2"/>
      <line x1="${w * 0.6}" y1="0" x2="0" y2="${h}" stroke="${c.paper}" stroke-opacity="0.1" stroke-width="2"/>
      <circle cx="${w * 0.3}" cy="${h * 0.5}" r="64" fill="none" stroke="${a}" stroke-width="5"/>
      <circle cx="${w * 0.3}" cy="${h * 0.5}" r="22" fill="${a}"/>`;
    return out;
  },
  aperture(w, h, a) {
    const cx = w * 0.32;
    const cy = h * 0.5;
    const R = h * 0.36;
    let out = `<circle cx="${cx}" cy="${cy}" r="${R + 30}" fill="none" stroke="${a}" stroke-opacity="0.5" stroke-width="3"/>`;
    for (let i = 0; i < 8; i += 1) {
      const t = (i / 8) * Math.PI * 2;
      const t2 = t + Math.PI / 3.2;
      out += `<path d="M${cx + Math.cos(t) * R} ${cy + Math.sin(t) * R} L${cx + Math.cos(t2) * R} ${cy + Math.sin(t2) * R} L${cx + Math.cos(t + 1.2) * R * 0.3} ${cy + Math.sin(t + 1.2) * R * 0.3} Z" fill="${i % 2 ? c.ink800 : c.teal}" fill-opacity="0.85" stroke="${a}" stroke-opacity="0.5" stroke-width="2"/>`;
    }
    out += `<circle cx="${cx}" cy="${cy}" r="${R * 0.24}" fill="${a}" fill-opacity="0.9"/>`;
    return out;
  },
  ribbons(w, h, a) {
    let out = "";
    for (let i = 0; i < 9; i += 1) {
      out += `<path d="M${-100} ${h * (0.3 + i * 0.05)} C ${w * 0.25} ${h * (0.0 + i * 0.08)}, ${w * 0.35} ${h * (1 - i * 0.06)}, ${w * 0.7} ${h * (0.4 + i * 0.03)}" fill="none" stroke="${i % 3 === 0 ? a : c.paper}" stroke-opacity="${i % 3 === 0 ? 0.85 : 0.15}" stroke-width="${i % 3 === 0 ? 6 : 2}"/>`;
    }
    return out;
  },
  cards(w, h, a) {
    let out = "";
    for (let i = 0; i < 5; i += 1) {
      const x = w * 0.08 + i * 70;
      const y = h * 0.14 + i * 50;
      out += `<g transform="rotate(${-8 + i * 4} ${x + 200} ${y + 250})">
        <rect x="${x}" y="${y}" width="${w * 0.26}" height="${w * 0.26}" fill="${i === 4 ? a : c.ink900}" fill-opacity="${i === 4 ? 0.55 : 0.9}" stroke="${a}" stroke-opacity="0.5" stroke-width="2"/>
        <circle cx="${x + 40}" cy="${y + w * 0.26 + 40}" r="16" fill="${c.paper}" fill-opacity="0.2"/>
      </g>`;
    }
    return out;
  },
  target(w, h, a) {
    const cx = w * 0.3;
    const cy = h * 0.5;
    let out = `<ellipse cx="${cx}" cy="${cy}" rx="${w * 0.3}" ry="${h * 0.5}" fill="url(#glow)" opacity="0.6"/>`;
    for (let i = 5; i > 0; i -= 1) {
      out += `<circle cx="${cx}" cy="${cy}" r="${i * 70}" fill="${i % 2 ? c.ink900 : c.ink800}" fill-opacity="0.85" stroke="${a}" stroke-opacity="${0.2 + (5 - i) * 0.15}" stroke-width="3"/>`;
    }
    out += `<circle cx="${cx}" cy="${cy}" r="30" fill="${a}"/>
      <line x1="${cx - 420}" y1="${cy}" x2="${cx + 420}" y2="${cy}" stroke="${a}" stroke-opacity="0.5" stroke-width="2"/>
      <line x1="${cx}" y1="${cy - 420}" x2="${cx}" y2="${cy + 420}" stroke="${a}" stroke-opacity="0.5" stroke-width="2"/>`;
    return out;
  },
  type(w, h, a, r) {
    let out = `<text x="${w * 0.06}" y="${h * 0.62}" font-family="serif" font-size="${h * 0.62}" fill="${a}" fill-opacity="0.85">Aa</text>`;
    for (let i = 0; i < 10; i += 1) {
      out += `<rect x="${w * 0.06}" y="${h * 0.7 + i * 26}" width="${w * (0.2 + r() * 0.35)}" height="10" fill="${c.paper}" fill-opacity="0.14"/>`;
    }
    return out;
  },
};

function compose({ width, height, side, motif, seed }) {
  const accent = side === "seen" ? c.amber : c.turquoise;
  const r = rng(seed);
  // Each cover places the V differently: small and calm, or huge and cropped.
  const vScale = 0.24 + r() * 0.42;
  const vx = 0.64 + r() * 0.2;
  const vy = 0.4 + r() * 0.2;
  const draw = motifs[motif] ?? (() => "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${defs(accent, accent)}
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <rect width="100%" height="100%" fill="url(#grid)"/>
    <rect width="100%" height="100%" fill="url(#dots)" opacity="0.6"/>
    <ellipse cx="${width * 0.7}" cy="${height * 0.42}" rx="${width * 0.42}" ry="${height * 0.5}" fill="url(#glow)"/>
    <g>${draw(width, height, accent, r)}</g>
    ${vMark(width * vx, height * vy, height * vScale, accent)}
    <rect x="0" y="${height * 0.5}" width="${width}" height="2" fill="url(#edge)" opacity="0.35"/>
    <rect width="100%" height="100%" filter="url(#grain)"/>
  </svg>`;
}

async function render(name, svg) {
  const file = join(outDir, `${name}.jpg`);
  await sharp(Buffer.from(svg))
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(file);
  console.log("wrote", file);
}

export const artList = [
  ["web", "built", "browser"],
  ["mobile", "built", "phone"],
  ["commerce", "built", "store"],
  ["ai-agents", "built", "network"],
  ["systems", "built", "dashboard"],
  ["integrations", "built", "pipes"],
  ["ux", "built", "wireframe"],
  ["seo", "built", "rising"],
  ["hosting", "built", "servers"],
  ["support", "built", "rings"],
  ["identity", "seen", "construction"],
  ["video", "seen", "aperture"],
  ["motion", "seen", "ribbons"],
  ["social", "seen", "cards"],
  ["ads", "seen", "target"],
  ["content", "seen", "type"],
];

let seed = 11;
for (const [name, side, motif] of artList) {
  seed += 17;
  await render(name, compose({ width: 2400, height: 1800, side, motif, seed }));
}

// Wide hero poster and the default share image: both doors at once.
function heroSvg(width, height) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${defs(c.turquoise, c.turquoise)}
    <radialGradient id="glow2" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${c.amber}" stop-opacity="0.45"/>
      <stop offset="1" stop-color="${c.amber}" stop-opacity="0"/>
    </radialGradient>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <rect width="100%" height="100%" fill="url(#grid)"/>
    <rect width="100%" height="100%" fill="url(#dots)" opacity="0.5"/>
    <ellipse cx="${width * 0.3}" cy="${height * 0.45}" rx="${width * 0.35}" ry="${height * 0.6}" fill="url(#glow)"/>
    <ellipse cx="${width * 0.72}" cy="${height * 0.6}" rx="${width * 0.3}" ry="${height * 0.55}" fill="url(#glow2)"/>
    <g opacity="0.55">${motifs.network(width * 0.9, height, c.turquoise, rng(3))}</g>
    <g transform="translate(${width * 0.42} 0)" opacity="0.6">${motifs.aperture(width * 0.9, height, c.amber)}</g>
    ${vMark(width * 0.5, height * 0.46, height * 0.36, c.turquoise)}
    <rect width="100%" height="100%" filter="url(#grain)"/>
  </svg>`;
}
await render("hero", heroSvg(2560, 1440));
await render("share", heroSvg(1200, 630));
