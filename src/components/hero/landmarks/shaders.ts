// The landmark hero's drawing (spec 0022), as GLSL for WebGL2. The colours are
// art values, like the pictures of spec 0021, not design tokens; a test holds
// the V, the eye and the ring to the brand's hues. Comments sit out here, not
// inside the strings: a string is sent to every visitor as it is.

import { material } from "./pieces";
import { vPlace } from "./world";

type Rgb = readonly [number, number, number];

/** `0xRRGGBB` as linear light. */
export const linear = (hex: number): Rgb => [
  (((hex >> 16) & 255) / 255) ** 2.2,
  (((hex >> 8) & 255) / 255) ** 2.2,
  ((hex & 255) / 255) ** 2.2,
];

/** A colour at dawn and in the morning. */
type Pair = readonly [dawn: number, morning: number];

/** The logo's own colours (held to the brand tokens by shaders.test.ts). */
export const logoPaint = {
  pale: [0x4fc3cf, 0x4dc0cb],
  deep: [0x17706e, 0x14605d],
  ring: [0x5ec6d0, 0x3fb3be],
  eye: [0xffb65c, 0xf29a2e],
} as const satisfies Record<string, Pair>;

const trunk: Pair = [0x5a4a3e, 0x9a7b5e];
const stone: Pair = [0x64807c, 0xe2d9c6];
const white: Pair = [0xc9d6d3, 0xfffdf8];

const bodies: Record<keyof typeof material, Pair> = {
  tile: [0x183b3e, 0xe9e6df],
  brick: [0x5b3d31, 0xb4754f],
  gypsum: white,
  mud: [0x6a5238, 0xd9b283],
  rock: [0x2a4f50, 0xb9b4a6],
  stone,
  leaf: [0x1e7a5e, 0x3f9c73],
  water: [0x0f4a55, 0x8fd6da],
  trunk,
  gate: stone,
  glass: [0x2f7f8e, 0x9cc9d2],
  carved: [0x7a5136, 0xd9a06b],
  coral: [0xa9b0a6, 0xf7eedc],
  wood: [0x5a3a28, 0x8e5b3c],
  light: white,
  quartz: [0x4a463f, 0xa08f7b],
  najd: [0x7a5638, 0xd8ae7c],
};

/** The lamps of the world: a colour at dawn and in the morning, with strengths. */
const lights = {
  uSunC: [
    [0xff9a55, 2.5],
    [0xfff0da, 1.35],
  ],
  uAirLow: [
    [0x173b3f, 0.95],
    [0xcfc9be, 0.92],
  ],
  uAirHigh: [
    [0x4e9aa0, 0.95],
    [0xf6fafa, 0.92],
  ],
  uFront: [
    [0x7fd5dc, 0.3],
    [0xffffff, 0.3],
  ],
  uLampC: [
    [0xffc987, 2.1],
    [0xffd9a8, 0.5],
  ],
} as const;

const blend = (
  [dawn, a = 1]: readonly [number, number?],
  [morning, b = 1]: readonly [number, number?],
  day: number,
): number[] => {
  const to = linear(morning);
  return linear(dawn).map(
    (value, i) => value * a * (1 - day) + (to[i] ?? 0) * b * day,
  );
};

/** Every colour that only the time of day changes, worked out once a frame. */
export function paints(day: number): Record<string, number[]> {
  return {
    uBody: Object.keys(material).flatMap((name) => {
      const [dawn, morning] = bodies[name as keyof typeof material];
      return blend([dawn], [morning], day);
    }),
    ...Object.fromEntries(
      Object.entries(lights).map(([name, [dawn, morning]]) => [
        name,
        blend(dawn, morning, day),
      ]),
    ),
  };
}

const number = (value: number) => value.toFixed(5);

/** GLSL with `hex(0xRRGGBB)` worked out here, not in every pixel. */
const glsl = (parts: TemplateStringsArray, ...values: (string | number)[]) =>
  String.raw(parts, ...values).replace(
    /hex\(0x([0-9a-f]{6})\)/gi,
    (_, digits: string) =>
      `vec3(${linear(Number.parseInt(digits, 16)).map(number).join()})`,
  );

const pairOf = ([dawn, morning]: Pair) =>
  `mix(${[dawn, morning]
    .map((hex) => `hex(0x${hex.toString(16).padStart(6, "0")})`)
    .join()}, uDay)`;

const version = `#version 300 es
precision highp float; precision highp int;
`;

// The hashes work on whole numbers: one made with `sin` rounds differently on
// each graphics chip, and then other windows would light up when the live
// scene takes over from the picture.
const uniforms = `uniform mat4 uVP, uSunVP;
uniform vec3 uEyePos, uSun, uPointer3;
uniform float uTime, uDay, uLamp;
uniform vec4 uGroups[8], uRings[4];
uniform vec3 uCenters[8];
uniform bool uRinging;
const vec3 uV = vec3(${number(vPlace.x)}, ${number(vPlace.y)}, ${number(vPlace.z)});
const float vScale = ${number(vPlace.scale)};
uint stir(uint h) { h = (h ^ (h >> 16)) * 0x45D9F3Bu; h = (h ^ (h >> 16)) * 0x45D9F3Bu; return h ^ (h >> 16); }
float part(uint h) { return float(stir(h) >> 8) / 16777216.; }
float hash(float n) { return part(uint(int(floor(n * 64. + .5)))); }
float hash2(vec2 p) { ivec2 i = ivec2(floor(p * 8. + .5)); return part(uint(i.x) * 73856093u ^ uint(i.y) * 19349663u); }
float sq(float x) { return x * x; }
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
`;

/** The waves of light. Each ring is x, z, its age and its strength. */
const rings = `float rings(vec2 p) {
  float s = 0.;
  if (uRinging) for (int i = 0; i < 4; i++) { vec4 r = uRings[i]; if (r.w > 0.) s += r.w * exp(-sq(distance(p, r.xy) - r.z * 6.5) * 2.6 - r.z * 1.1); }
  return s;
}
`;

const sky = glsl`vec3 sky(vec3 d) {
  float h = d.y, a = max(dot(d, normalize(uV - uEyePos)), 0.);
  vec3 dawn = vec3(0.), day = vec3(0.);
  if (uDay < 1.) {
    dawn = mix(hex(0x1F5C5A) * .85, hex(0x0B191B), smoothstep(-.03, .34, h));
    dawn = mix(dawn, hex(0xC85A38), .62 * pow(a, 34.)) + hex(0xF2A541) * .38 * pow(a, 130.);
    dawn = mix(dawn, hex(0x8A4636), .38 * exp(-h * h * 90.) * pow(a, 5.));
  }
  if (uDay > 0.) {
    day = mix(hex(0xF5F3EF), hex(0xCFE6E6), smoothstep(.0, .45, h));
    day = mix(day, hex(0xFFE3B8), .75 * pow(a, 26.));
  }
  return mix(dawn, day, uDay);
}
`;

/** Linear light is kept as its square root in 8 bits, with a little grain. */
const keep = `vec3 keep(vec3 c) { return sqrt(clamp(c * .5, 0., 1.)) + (hash2(gl_FragCoord.xy) - .5) / 255.; }
`;

/**
 * One reaction (AC-5, AC-6), in lines that are GLSL and also JavaScript, so
 * world.test.ts runs these very lines and checks that every box comes back to
 * rest. In: `kind`, `q` (its clock, 0 to 1), `order` (0 at the foot of the
 * place, 1 at its top), the box's own place in it (`ox`, `oy`, `oz`). Out: a
 * move (`dx`, `dy`, `dz`), `tall` (how much taller), `turn` (about the
 * place's middle), `glow`, and `grow` for the pieces made of light.
 */
export const reactionLines = `
  float on = smoothstep(0., .12, q) * (1. - smoothstep(.62, 1., q));
  float begin = smoothstep(0., .08, q);
  float pass = begin * exp(-sq((q * 1.7 - .2 - order) * 5.5));
  grow = on * smoothstep(order * .28, order * .28 + .1, q);
  if (kind == 1) { float late = begin * exp(-sq((q * 2.1 - .25 - order * .75 - (ox + 1.2) * .22) * 4.5)); dy = late * .17; glow = max(late, on * .55); }
  if (kind == 2) { float up = on * smoothstep(0., .3, q); dy = oy * up * .22; tall = 1. + up * .22; glow = max(pass, up * .35); }
  if (kind == 3) { float sway = sin(q * 25.) * exp(-q * 3.2) * on * oy * oy; dx = sway * .32; dz = sway * .1; glow = on * .45; }
  if (kind == 4) { glow = max(pass, on * .4); }
  if (kind == 5) { float key = 0.; if (oy > .17 && abs(ox) < .75) { key = begin * exp(-sq((q * 1.6 - .2 - (ox + .7) * .6) * 7.)); } dy = key * .3; glow = max(key, on * .25); }
  if (kind == 6) { if (oy > .98) { turn = 6.28319 * smoothstep(.12, .85, q); dy = on * smoothstep(.9, 1.02, oy) * .22; } glow = max(pass, on * .4); }
  if (kind == 7) { float front = smoothstep(.2, .3, oz) * on; dz = front * .2; glow = max(front, pass * .5); }
`;

/**
 * The light that is the same all over a flat side, so it is worked out once
 * for the side: the sky's, a cool one from the viewer's upper left that keeps
 * the fronts readable, and the sun's.
 */
const steady = `uniform vec3 uSunC, uAirLow, uAirHigh, uFront;
vec3 airOn(vec3 n) { return mix(uAirLow, uAirHigh, n.y * .5 + .5) + uFront * max(dot(n, vec3(-.52086, .47351, .71027)), 0.); }
vec3 sunOn(vec3 n) { return uSunC * max(dot(n, uSun), 0.); }
`;

/** Far things go over into the sky, and the ground nearest the viewer into the page: a colour, and how much of it. */
const far = glsl`vec4 farAt(vec3 w) {
  vec3 v = w - uEyePos; float d = length(v), f = max(1. - exp(-max(0., d - 14.) * .042), smoothstep(1.4, 4.6, w.z));
  if (f <= 0.) return vec4(0.);
  v /= d; return vec4(mix(sky(vec3(v.x, max(v.y, .0), v.z)), mix(hex(0x0E1F21), hex(0xF5F3EF), uDay), smoothstep(-2., 4., w.z)), f);
}
`;

/**
 * A box: the ground lifts under the pointer and under a wave, a place moves
 * by its reaction. `shadow` is the same shape without the light, for the
 * sun's own view.
 */
const boxVertex = (
  shadow: boolean,
) => `${version}${uniforms}${rings}${shadow ? "" : sky + far + steady}
layout(location=0) in vec3 aCorner; layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 iPos; layout(location=3) in vec3 iHalf; layout(location=4) in vec3 iTurn;
layout(location=5) in vec4 iInfo;
${
  shadow
    ? ""
    : `uniform vec3 uBody[17];
out vec3 vWorld, vLocal; flat out vec3 vNormal, vHalf, vBody, vAir, vSun; flat out vec4 vInfo; out float vLight; out vec4 vFar;`
}
void main() {
  int g = int(iInfo.y + .5); float order = iInfo.z, seed = iInfo.w, light = 0., yaw = iTurn.x;
  vec3 p = aCorner * iHalf, at = iPos;
  p.xz *= 1. - iTurn.z * (aCorner.y * .5 + .5);
  if (g == 0) {
    vec2 d = at.xz - uPointer3.xz; float lift = uLamp > 0. ? exp(-dot(d, d) / 1.1) * uLamp : 0., ring = rings(at.xz);
    at.y += lift * .30 * (.55 + .45 * seed) + ring * .55;
    if (iInfo.x > 6.5) at.y += .035 * sin(uTime * 1.3 + at.x * 1.7 + at.z * 1.1) + .025 * sin(uTime * .9 - at.z * 2.3);
    light = lift * .9 + ring * 1.3;
  } else {
    vec4 s = uGroups[g]; vec3 c = uCenters[g], off = at - c; int kind = int(s.w + .5);
    float dx = 0., dy = 0., dz = 0., tall = 1., turn = 0., glow = 0., grow = 0.;
    if (s.y > 0.) { float q = s.y, ox = off.x, oy = off.y, oz = off.z;${reactionLines}}
    if (turn > 0.) { at.xz = c.xz + rot(-turn) * off.xz; yaw += turn; }
    at += vec3(dx, dy + s.z * .05 + s.x * .4, dz); p.y *= tall;
    light = s.z * .6 + glow * .8 + s.x * .8;
    if (iInfo.x > 13.5 && iInfo.x < 14.5 && (kind == 4 || kind == 5)) { p *= max(grow, kind == 4 ? .55 * step(order, .62 + .1 * sin(uTime * 2.)) : 0.); light += .4; }
  }
  p.yz = rot(-iTurn.y) * p.yz; p.xz = rot(-yaw) * p.xz;
  ${
    shadow
      ? "gl_Position = uSunVP * vec4(at + p, 1.);"
      : `vec3 n = aNormal; n.yz = rot(-iTurn.y) * n.yz; n.xz = rot(-yaw) * n.xz;
  int m = int(iInfo.x + .5);
  vWorld = at + p; vNormal = n; vLocal = aCorner * iHalf; vHalf = iHalf; vInfo = iInfo; vLight = light;
  vBody = uBody[m] * (m == 0 ? .80 + .35 * seed : m == 7 ? .8 + .4 * seed : .84 + .32 * seed);
  vAir = airOn(n); vSun = sunOn(n); vFar = farAt(vWorld);
  gl_Position = uVP * vec4(vWorld, 1.);`
  }
}`;

/** The sun is the eye, behind the V. Its soft shadows, and the pointer's lamp. */
const lit = `uniform highp sampler2DShadow uShadowMap;
uniform vec3 uLampC;
float shade(vec3 w, vec3 n) {
  if (distance(w, uEyePos) > 27.) return 1.;
  vec4 q = uSunVP * vec4(w + n * .03, 1.); vec3 s = q.xyz * .5 + .5; s.z -= .0016;
  if (any(lessThan(s, vec3(0.))) || any(greaterThan(s, vec3(1.)))) return 1.;
  float a = hash2(gl_FragCoord.xy) * 6.28; vec2 r = vec2(cos(a), sin(a)) * .00072, t = vec2(-r.y, r.x);
  return .25 * (texture(uShadowMap, vec3(s.xy + r * .6, s.z)) + texture(uShadowMap, vec3(s.xy - r * 1.1, s.z))
    + texture(uShadowMap, vec3(s.xy + t * 1.55, s.z)) + texture(uShadowMap, vec3(s.xy - t * 2., s.z)));
}
vec3 lightAt(vec3 w, vec3 n, vec3 air, vec3 sun, float ao) {
  vec3 c = air * ao;
  if (sun.r > 0.) c += sun * shade(w, n);
  if (uLamp > 0.) { vec3 l = uPointer3 + vec3(0., .75, .45) - w; float d2 = dot(l, l); c += uLampC * max(dot(n, l) * inversesqrt(d2) * .7 + .3, 0.) / (1. + d2 * .9) * uLamp; }
  return c;
}
`;

/** Ground: light runs along the seams, away from the V. */
const ground = glsl`
    ao = fy ? 1. : clamp(1. - (vHalf.y - vLocal.y) * 1.8, .12, 1.);
    glow = line * turq * mix(.10, .0, uDay) * float(fy);
    if (fy) {
      vec2 g = vWorld.xz * 2., id = floor(g + .5), f = abs(fract(g + .5) - .5) * .5, row = vec2(hash(id.y * 3.1 + 1.), hash(id.x * 5.7 + 2.));
      vec2 run = fract(vec2(abs(vWorld.x), vWorld.z) * .085 - uTime * (.045 + .05 * row) + row * vec2(7., 5.));
      vec2 r3 = run * run * run; run = r3 * r3 * r3 * step(vec2(.55, .50), row);
      float w = .014 + px * .6; vec2 seam = 1. - smoothstep(vec2(w * .3), vec2(w), f); float flow = run.x * seam.y + run.y * seam.x;
      glow += turq * flow * mix(1.6, .0, uDay); body = mix(body, hex(0x2F8F92), uDay * .8 * flow);
    }
    body *= 1. - line * uDay * .25;
    glow += mix(turq, amber, .35) * vLight * mix(.22, .05, uDay) * (fy ? .5 + line * 2.5 : .8);`;

const water = `
    float spark = pow(.5 + .5 * sin(uTime * 1.7 + seed * 40.), 12.);
    if (fy) glow += turq * (spark * .16 + line * .35) * mix(1., .25, uDay);
    glow += turq * vLight * .5; ao = fy ? 1. : .5;`;

/** Arched windows in a white frame. Some are lit; the pointer wakes the rest. */
const arches = glsl`
      float each = m == 1 ? .165 : .135, count = max(1., floor(2. * hv.x / each)), cw = 2. * hv.x / count, c = floor((uv.x + hv.x) / cw);
      vec2 l = vec2(uv.x + hv.x - (c + .5) * cw, uv.y + .01); float r = m == 1 ? .032 : .024;
      float top = hv.y * .22, arch = l.y > top ? length(l - vec2(0., top)) - r : max(abs(l.x) - r, -l.y - hv.y * .5);
      float frame = 1. - smoothstep(.013, .013 + px, arch), hole = 1. - smoothstep(-px * .5, px * .5, arch);
      float id = hash(c * 13.7 + seed * 71. + (fx ? 5. : 0.) + sign(vNormal.x + vNormal.z) * 3.);
      float on = smoothstep(id - .12, id + .12, mix(.46, .10, uDay) + .06 * sin(uTime * .5 + id * 40.) + wake * 1.3 + vLight * 1.4);
      body = mix(body, white, frame * (m == 1 ? .95 : .45)); body = mix(body, mix(hex(0x0E1F21), hex(0x2C5C60), uDay), hole);
      glow += hole * on * amber * mix(1.9, .95, uDay);`;

const gate = glsl`
      vec2 l = uv + vec2(0., .06); float arch = l.y > .06 ? length(l - vec2(0., .06)) - .17 : abs(l.x) - .17;
      body = mix(body, white, 1. - smoothstep(.03, .035, arch)); float hole = 1. - smoothstep(-px * .5, px * .5, arch);
      body = mix(body, hex(0x0E1F21), hole); glow += amber * hole * (.5 + vLight) * smoothstep(.2, -.3, l.y) * mix(1., .4, uDay);`;

/** Glass: thin floors, and offices that light up. */
const glass = `
      vec2 cell = vec2(uv.x / .062, vWorld.y / .073), in1 = fract(cell); float id = hash2(floor(cell) + floor(seed * 90.) + (fx ? 7. : 0.));
      float pane = step(.12, in1.x) * step(.2, in1.y), on = smoothstep(id - .1, id + .1, mix(.17, .04, uDay) + wake * .9 + vLight * 1.1);
      body = mix(body * .55, body * (1. + .25 * id), pane); glow += pane * on * mix(amber, turq, step(.8, id)) * mix(.95, .5, uDay);`;

/** A wooden bay window: a fine lattice with light behind it. */
const wood = `
      vec2 g = fract(uv / .026); float hole = step(.35, g.x) * step(.35, g.y) * step(.012, edge);
      float on = smoothstep(seed - .15, seed + .15, mix(.55, .12, uDay) + wake * 1.2 + vLight * 1.3);
      body = mix(body, body * .45, hole); glow += hole * on * amber * mix(.95, .5, uDay);`;

/** Dry stone in courses, a line of white quartz, and small bright windows. */
const quartz = glsl`
      vec2 g = vec2(uv.x / .07 + step(.5, fract(uv.y / .09)) * .5, uv.y / .045); body *= .82 + .3 * hash2(floor(g) + seed * 9.);
      body = mix(body, white, step(abs(uv.y - hv.y * .72), .012)); vec2 l = vec2(abs(abs(uv.x) - hv.x * .45), uv.y + .015); float d = max(l.x - .03, abs(l.y) - .048);
      float id = hash(seed * 77. + sign(uv.x) * 3. + (fx ? 5. : 0.)), on = smoothstep(id - .12, id + .12, mix(.5, .1, uDay) + wake * 1.3 + vLight * 1.3);
      vec3 paint = id < .33 ? hex(0x2C8F8A) : id < .66 ? hex(0xC9562E) : hex(0xE2A93B);
      body = mix(body, mix(white, paint, .75), step(d, .014)); body = mix(body, hex(0x14292B), step(d, 0.)); glow += step(d, 0.) * on * amber * mix(1.7, .9, uDay);`;

/** Najd: rows of small triangles near the top, and a white line. */
const najd = glsl`
      float cw = .09; vec2 l = vec2((fract(uv.x / cw + .5) - .5) * cw, uv.y - hv.y * .45); float d = max(abs(l.x) * 1.7 + l.y - .03, -l.y - .018);
      float id = hash(floor(uv.x / cw + .5) + seed * 60. + (fx ? 5. : 0.)), on = smoothstep(id - .12, id + .12, mix(.45, .08, uDay) + wake * 1.3 + vLight * 1.3);
      if (abs(uv.x) < hv.x * .86) { float hole = 1. - smoothstep(-px * .5, px * .5, d); body = mix(body, hex(0x1B2A2A), hole * .9); glow += hole * on * amber * mix(1.6, .8, uDay); }
      body = mix(body, white, .7 * step(abs(uv.y - hv.y * .78), .008));`;

/**
 * What a box looks like. Which face it is: the two directions along it are
 * the ones not at their end. The alpha says how much it glows, for the bloom.
 */
const boxFragment = glsl`${version}${uniforms}${keep}${lit}
in vec3 vWorld, vLocal; flat in vec3 vNormal, vHalf, vBody, vAir, vSun; flat in vec4 vInfo; in float vLight; in vec4 vFar;
layout(location=0) out vec4 o;
void main() {
  int m = int(vInfo.x + .5); float seed = vInfo.w; vec3 q = vHalf - abs(vLocal);
  float s0 = min(q.x, min(q.y, q.z)); bool fx = q.x == s0, fy = q.y == s0 && !fx;
  vec2 uv = fx ? vec2(vLocal.z, vLocal.y) : fy ? vLocal.xz : vLocal.xy, hv = fx ? vHalf.zy : fy ? vHalf.xz : vHalf.xy;
  vec2 e2 = hv - abs(uv); float edge = min(e2.x, e2.y), px = fwidth(uv.x) + fwidth(uv.y);
  float line = 1. - smoothstep(.006, .006 + px * 1.1, edge); line *= clamp(.022 / px, 0., 1.);
  vec3 body = vBody, glow = vec3(0.), turq = hex(0x5EC6D0), amber = hex(0xFFB04A); float ao = 1.;
  if (m == 0) {${ground}
  } else if (m == 7) {${water}
  } else {
    vec3 white = mix(hex(0xC9D6D3), hex(0xFFFDF8), uDay);
    ao = .45 + .55 * smoothstep(0., .5, vWorld.y - uCenters[int(vInfo.y + .5)].y);
    vec3 p3 = vWorld - uPointer3; float wake = uLamp > 0. ? exp(-dot(p3, p3) * .55) * uLamp : 0.;
    if (fy) {
    } else if ((m == 1 || m == 3 || (m == 2 && vHalf.y > .1)) && hv.y > .06 && hv.x > .1) {${arches}
    } else if (m == 9 && abs(vNormal.z) > .5) {${gate}
    } else if (m == 10) {${glass}
    } else if (m == 12) { body *= .93 + .07 * step(.08, fract(vWorld.y / .06));
    } else if (m == 13) {${wood}
    } else if (m == 11) { body *= .9 + .12 * sin(vWorld.y * 26. + 3. * hash(floor(vWorld.y * 4.)));
    } else if (m == 15) {${quartz}
    } else if (m == 16 && hv.y > .12) {${najd}
    }
    if (m == 14) glow += (vHalf.x > .08 || vHalf.z < .03 ? amber * 1.1 : turq) * mix(.9, .55, uDay);
    if (m == 6) glow += turq * .05 * (1. - uDay);
    glow += line * mix(turq, vec3(1.), .1) * (mix(.09, .0, uDay) + vLight * mix(.7, .25, uDay)); body *= 1. - line * uDay * .18;
    glow += body * vLight * mix(.30, .10, uDay);
  }
  vec3 c = body * lightAt(vWorld, vNormal, vAir, vSun, ao) * (1. + line * .5) + glow;
  o = vec4(keep(mix(c, vFar.rgb, vFar.a)), clamp(max(glow.r, max(glow.g, glow.b)) * .55, 0., 1.));
}`;

/** The V: four thick plates, true to the logo's corners. `uOpen` parts them. */
const vVertex = (shadow: boolean) => `${version}${uniforms}
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aN; layout(location=2) in vec2 aInfo;
uniform float uOpen;
${shadow ? "" : "out vec3 vWorld, vNormal, vP; flat out float vFacet, vFace;"}
void main() {
  vec3 p = aPos; float side = aInfo.x < 1.5 ? -1. : 1., inner = aInfo.x == 1. || aInfo.x == 2. ? 1. : 0.;
  mat2 r = rot(side * uOpen * (.55 + .25 * (1. - inner)));
  p.x += .1485; p.xz = r * p.xz; p.x += side * uOpen * (.10 + .10 * (1. - inner)) - .1485; p.z += uOpen * .1 * inner;
  vec3 w = uV + p * vScale;
  ${
    shadow
      ? "gl_Position = uSunVP * vec4(w, 1.);"
      : "vec3 n = aN; n.xz = r * n.xz; vWorld = w; vNormal = n; vP = aPos; vFacet = aInfo.x; vFace = aInfo.y; gl_Position = uVP * vec4(w, 1.);"
  }
}`;

/** Its panels wake up in a slow wave that climbs the wings. */
const vFragment = glsl`${version}${uniforms}${sky}${keep}${far}${steady}${lit}
in vec3 vWorld, vNormal, vP; flat in float vFacet, vFace; uniform float uVHover;
layout(location=0) out vec4 o;
void main() {
  bool pale = vFacet == 0. || vFacet == 2.; vec3 v = normalize(uEyePos - vWorld), n = normalize(vNormal); if (dot(n, v) < 0.) n = -n;
  vec3 body = pale ? ${pairOf(logoPaint.pale)} : ${pairOf(logoPaint.deep)};
  vec2 g = vP.xy * 11., px = fwidth(g), f = abs(fract(g) - .5); float grid = max(smoothstep(.5 - px.x * 1.2, .5, f.x), smoothstep(.5 - px.y * 1.2, .5, f.y));
  float id = hash2(floor(g) + vFacet * 9.), wave = pow(max(0., sin(vP.y * 3.2 - uTime * .55 + id * 1.2)), 14.);
  vec3 glow = vFace > .5 ? (pale ? hex(0xBDF3F7) : hex(0x5EC6D0)) * (wave * step(.62, id) * .55 + grid * .07 + uVHover * .10) * mix(1., .35, uDay) : hex(0xFFB56B) * mix(.45, .15, uDay);
  body *= vFace > .5 ? 1. - grid * .22 : .8;
  vec4 haze = farAt(vWorld);
  vec3 c = body * lightAt(vWorld, n, airOn(n), sunOn(n), 1.) * mix(1.25, 1., uDay) + body * mix(.42, .22, uDay) + sky(reflect(-v, n)) * (.02 + .22 * pow(1. - max(dot(n, v), 0.), 5.)) + glow;
  o = vec4(keep(mix(c, haze.rgb, haze.a * .22)), clamp(max(glow.g, glow.r) * .8, 0., 1.));
}`;

/** The eye, on a flat board behind the V: the ring, and the pupil as the sun. */
const eyeVertex = `${version}${uniforms}
layout(location=0) in vec2 aQ; out vec2 vQ;
void main() { vQ = aQ * 2.6; gl_Position = uVP * vec4(uV + vec3(vQ, -.10) * vScale, 1.); }`;

const eyeFragment = glsl`${version}${uniforms}${keep}
in vec2 vQ; uniform vec2 uLook; uniform float uBlink, uVHover; layout(location=0) out vec4 o;
float above(vec2 p) { vec2 v = vec2(-.1485, -.3445), l = normalize(v - vec2(-1., .3586)), r = normalize(vec2(1., .7232) - v);
  return max(dot(p - v, vec2(l.y, -l.x)), dot(p - v, vec2(r.y, -r.x))); }
void main() {
  vec2 c = vec2(-.1335, .1452); float r = length(vQ - c), px = fwidth(r);
  float ring = (1. - smoothstep(.0244, .0244 + px * 1.5, abs(r - .6429))) * (1. - smoothstep(-px, px, above(vQ)));
  vec2 d = vQ - vec2(-.141, .1292) - uLook * .17; d.y /= max(1. - uBlink, .05);
  float R = .235 * (1. + .05 * uVHover), pr = length(d);
  float disc = 1. - smoothstep(R - px * 1.5, R, pr), bite = 1. - smoothstep(-px, px, length(d - vec2(.152, .152) - uLook * .02) - .118);
  vec3 sunC = ${pairOf(logoPaint.eye)} * mix(1.35, 1.05, uDay), ringC = ${pairOf(logoPaint.ring)} * mix(.95, 1., uDay);
  float halo = exp(-max(pr - R, 0.) * 4.2) * (1. - disc) * .55 * (1. - uBlink * .6);
  vec3 col = mix(ringC * ring, mix(sunC, hex(0xFFF3DC) * 1.2, bite), disc); float al = max(ring, disc);
  col += (1. - al) * hex(0xF08A3C) * halo * mix(1., .35, uDay);
  float A = max(al, halo * mix(.35, .3, uDay)); o = vec4(keep(col / max(A, .001)) * A, A);
}`;

const wholeScreen = `#version 300 es
out vec2 uv; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., .9999, 1.); }`;

/** The sky, with stars as a fine digital raster before the sun is up. Under the ground's near edge it is the page. */
const skyFragment = glsl`${version}${uniforms}${sky}${keep}
in vec2 uv; uniform mat4 uInv; layout(location=0) out vec4 o;
void main() { vec4 f = uInv * vec4(uv * 2. - 1., 1., 1.); vec3 d = normalize(f.xyz / f.w - uEyePos), c = sky(d);
  if (d.y < 0.) c = mix(c, mix(hex(0x0E1F21), hex(0xF5F3EF), uDay), smoothstep(-2., 4., uEyePos.z - uEyePos.y / d.y * d.z));
  if (uDay < 1.) {
    vec2 g = vec2(atan(d.x, -d.z), d.y) * 62., id = floor(g), l = abs(fract(g) - .5); float r = hash2(id);
    if (r > .965) c += vec3(.62, .95, 1.) * step(max(l.x, l.y), .055) * (.5 + .5 * sin(uTime * (.6 + hash2(id + 3.)) + r * 60.)) * .55 * smoothstep(.05, .3, d.y) * (1. - uDay);
  }
  o = vec4(keep(c), 0.); }`;

const blurWeights = Array.from({ length: 11 }, (_, i) =>
  Math.exp(-((i - 5) ** 2) * 0.09),
);
const blurSum = blurWeights.reduce((sum, weight) => sum + weight, 0);

/** One way of the glow's blur. `pick` takes only what glows. */
const blurFragment = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 d; uniform bool pick; out vec4 o;
vec3 at(float i) { vec4 s = texture(t, uv + d * i); return pick ? 2. * s.rgb * s.rgb * s.a : s.rgb; }
void main() { o = vec4(${blurWeights.map((w, i) => `at(${i - 5}.)*${number(w / blurSum)}`).join("+")}, 1.); }`;

/** The glow over the picture, then back to screen colours, with a fine grain. */
const lastFragment = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t, b, b2; uniform float uDay; out vec4 o;
float n(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() { vec3 c = texture(t, uv).rgb; c = 2. * c * c + (texture(b, uv).rgb * .75 + texture(b2, uv).rgb * .95) * mix(1., .28, uDay);
  float p = max(c.r, max(c.g, c.b)); if (p > .75) c *= (1. - .0625 / (p - .5)) / p;
  c = pow(max(c, 0.), vec3(1. / 2.2)); o = vec4(c + (n(gl_FragCoord.xy) - .5) / 255., 1.); }`;

const nothing = `#version 300 es
void main() {}`;

/** Every program: its vertex shader, then its fragment shader. */
export const programSources = {
  box: [boxVertex(false), boxFragment],
  boxShadow: [boxVertex(true), nothing],
  v: [vVertex(false), vFragment],
  vShadow: [vVertex(true), nothing],
  eye: [eyeVertex, eyeFragment],
  sky: [wholeScreen, skyFragment],
  blur: [wholeScreen, blurFragment],
  last: [wholeScreen, lastFragment],
} as const satisfies Record<string, readonly [string, string]>;

export type ProgramName = keyof typeof programSources;
