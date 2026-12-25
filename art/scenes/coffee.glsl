// coffee: the picture on the sample site of the "Why us" section (spec 0023.1,
// AC-W8). A brass coffee pot, a cup and fresh coffee cherries on an enamel
// tray. VARIANT 2 is the same table on a Ramadan night: dates in place of the
// cherries, and a lit lantern. The sample has a brand of its own, so its ground
// is not our page colour. Hero part: the pot.

const vec3 BOX_MIN = vec3(-1.85, 0., -1.62);
const vec3 BOX_MAX = vec3(1.95, 2.75, 1.62);
#define POOL vec4(0, 0., .25, 3.0)
#define KEY_FROM vec3(.80, .85, .62)

#undef GROUND
#undef POOL_LIGHT
#if VARIANT == 2
#define GROUND hex(0x141A4A)
#define POOL_LIGHT (hex(0x4A56B8) * .50)
#define TRAY hex(0x2B3A9C)
#elif defined(LIGHT)
#define GROUND hex(0xDDE6D6)
#define POOL_LIGHT vec3(0)
#define TRAY hex(0xB3213A)
#else
#define GROUND hex(0x2C0B16)
#define POOL_LIGHT (hex(0x8A2A40) * .42)
#define TRAY hex(0xA31C34)
#endif

// The room round the metal takes the brand's colour, not the workshop's teal.
vec3 roomLight(vec3 d) {
  float up = .5 + .5 * d.y;
#ifdef LIGHT
  return mix(vec3(.46, .50, .44), vec3(.93, .94, .91), up);
#elif VARIANT == 2
  return mix(vec3(.022, .026, .070), vec3(.120, .140, .300), up);
#else
  return mix(vec3(.050, .020, .028), vec3(.230, .165, .160), up);
#endif
}
#define ambient roomLight

#define TRAY_ 1
#define RIM 2
#define POT 3
#define TRIM 4
#define CUP 5
#define COFFEE 6
#define CHERRY 7
#define LEAF 8
#define STEM 9
#define DATE 10
#define FRAME 11
#define PANE_ 12

const float TOP = .085;                       // the tray's face
const vec3 POT_C = vec3(-.22, TOP, -.10);
const vec3 CUP_C = vec3(.86, TOP, .72);
const vec3 LAMP_C = vec3(1.22, TOP, -.52);
const float LAMP_S = .92;

float bodyR(float y) {
  float r = mix(.47, .63, smoothstep(-.05, .46, y));
  r = mix(r, .265, smoothstep(.46, 1.16, y));
  return mix(r, .365, smoothstep(1.20, 1.52, y));
}
float lidR(float y) {
  float r = mix(.375, .16, smoothstep(.0, .30, y));
  return mix(r, .03, smoothstep(.26, .56, y));
}
float ringAt(vec3 q, float y, float r, float w) { return torus((q - vec3(0, y, 0)).xzy, r, w); }

void pot(vec3 p) {
  vec3 q = p - POT_C;
  float r = length(q.xz);
  add(max(r - bodyR(q.y), abs(q.y - .76) - .75) * .72 - .012, POT);
  add(max(r - lidR(q.y - 1.54), abs(q.y - 1.83) - .29) * .66 - .010, POT);
  add(length(q - vec3(0, 2.17, 0)) - .070, TRIM);
  add(length((q - vec3(0, 2.29, 0)) * vec3(1., .62, 1.)) - .036, TRIM);
  add(ringAt(q, .035, .490, .034), TRIM);
  add(ringAt(q, 1.155, .275, .026), TRIM);
  add(ringAt(q, 1.530, .385, .030), TRIM);
  // The beak: a crescent, wide at the neck and thin at the tip.
  vec2 s = q.xy;
  float moon = max(length(s - vec2(-.60, 1.77)) - .66, .69 - length(s - vec2(-.565, 1.975)));
  moon = max(max(moon, s.x + .12), s.y - 1.93);
  float wide = mix(.030, .135, smoothstep(-1.24, -.30, s.x));
  add(extrude(moon, q.z, wide, .016) * .62, POT);
  // The handle.
  vec3 h = q - vec3(.52, 1.00, 0);
  float grip = torus(h, .50, .052 + .014 * smoothstep(-.1, .5, h.x));
  add(max(grip, -h.x - .26) * .9, TRIM);
  add(length(h - vec3(.50, 0, 0) * vec3(1)) - .074, TRIM);
}

void cup(vec3 p) {
  vec3 q = p - CUP_C;
  float r = length(q.xz);
  float y = clamp(q.y / .46, 0., 1.);
  float outer = .125 + .165 * pow(y, .62);
  float shell = max(max(r - outer, abs(q.y - .23) - .23), -max(r - outer + .030, .05 - q.y));
  add(shell * .74 - .006, CUP);
  add(cylinder(r, q.y - .37, outer - .022, .012, .004), COFFEE);
  add(ringAt(q, .463, .288, .010), TRIM);
  add(cylinder(r, q.y - .012, .165, .014, .006), CUP);
}

float leafD(vec3 q) {
  q.y -= .10 * sin(q.x * 3.2) - .9 * q.z * q.z;
  vec2 a = vec2(q.x, abs(q.z));
  float lens2 = length(a - vec2(.40, -.40)) - .575;
  return max(lens2, abs(q.y) - .010) * .6 - .005;
}
void cherries(vec3 p) {
  vec3 q = p - vec3(-1.02, TOP, .80);
  vec3 c[6];
  c[0] = vec3(0, .150, 0); c[1] = vec3(.29, .145, .10); c[2] = vec3(.12, .140, .29);
  c[3] = vec3(-.21, .135, .20); c[4] = vec3(.13, .345, .13); c[5] = vec3(.52, .130, .36);
  for (int i = 0; i < 6; i++) {
    vec3 a = q - c[i];
    float R = c[i].y > .3 ? .140 : c[i].y - .005;
    add(length(a * vec3(1., .94, 1.)) - R, CHERRY);
  }
  vec3 l = q - vec3(-.02, .285, -.02);
  l.xz *= rot(2.55);
  add(leafD(l), LEAF);
  vec3 m = q - vec3(.10, .200, -.10);
  m.xz *= rot(-.55);
  add(leafD(m), LEAF);
  add(capsule(q, vec3(.13, .47, .13), vec3(-.02, .56, .00), .014), STEM);
}

// Dates in a loose heap.
void dates(vec3 p) {
  vec3 q = p - vec3(-1.00, TOP, .80);
  for (int i = 0; i < 7; i++) {
    float f = float(i);
    vec3 c = i < 5 ? vec3(-.26 + .15 * f, .088, .10 * sin(f * 2.4) + .06) : vec3(-.06 + .20 * (f - 5.), .235, .05);
    vec3 a = q - c;
    a.xz *= rot(f * 1.15 + .4);
    a.xy *= rot(.10 * sin(f * 3.));
    add((length(a * vec3(.50, 1., 1.)) - .092) * .8, DATE);
  }
}

// A six sided lantern: brass bars, coloured panes, a dome and a ring.
void lantern(vec3 p) {
  vec3 q = (p - LAMP_C) / LAMP_S;
  q.xz *= rot(.26);
  float hx = hexagon2(q.xz, .34);
  float k = LAMP_S * .8;
  add(extrude(hexagon2(q.xz, .43), q.y - .05, .05, .014) * k, FRAME);
  add(extrude(hexagon2(q.xz, .37), q.y - .15, .05, .012) * k, FRAME);
  add(extrude(hexagon2(q.xz, .42), q.y - 1.27, .045, .014) * k, FRAME);
  add(extrude(hx, q.y - .71, .52, .004) * k, PANE_);
  // Bars at the corners, and a plain diamond lattice on each side.
  float a = atan(q.z, q.x);
  float seg = PI / 3.;
  float s = a - seg * floor(a / seg) - .5 * seg;
  float rr = length(q.xz);
  vec2 f = vec2(rr * sin(s), rr * cos(s));   // across the pane, out from it
  float off = f.y - .345;
  float edge = abs(abs(f.x) - .196) - .022;
  vec2 g = vec2(f.x + (q.y - .71) * .70, f.x - (q.y - .71) * .70) / .196;
  vec2 lines = abs(fract(g) - .5);
  float mesh = min(lines.x, lines.y) * .196 * .8 - .009;
  float bars = max(min(edge, mesh), abs(off) - .020);
  add(max(bars, abs(q.y - .71) - .53) * k * .8, FRAME);
  // The dome.
  float y = q.y - 1.31;
  float dome = mix(.37, .10, smoothstep(.0, .42, y)) * (1. + .10 * sin(clamp(y / .42, 0., 1.) * PI));
  add(max(rr - dome, abs(y - .21) - .21) * k * .7, FRAME);
  add((length(q - vec3(0, 1.79, 0)) - .075) * k, FRAME);
  add(torus(q - vec3(0, 1.93, 0), .095, .020) * k, FRAME);
}

void shapes(vec3 p) {
  float r = length(p.xz * vec2(1., 1.));
  add(cylinder(r, p.y - .035, 1.50, .050, .016), TRAY_);
  add(ringAt(p, .095, 1.50, .046), RIM);
  if (!skip(box(p - vec3(-.22, 1.25, -.10), vec3(1.32, 1.24, .70), 0.))) pot(p);
  if (!skip(box(p - CUP_C - vec3(0, .24, 0), vec3(.32, .26, .32), 0.))) cup(p);
#if VARIANT == 2
  if (!skip(box(p - vec3(-1.0, .30, .80), vec3(.52, .30, .42), 0.))) dates(p);
  if (!skip(box(p - LAMP_C - vec3(0, 1.0, 0), vec3(.46, 1.0, .46), 0.))) lantern(p);
#else
  if (!skip(box(p - vec3(-.95, .42, .82), vec3(.88, .42, .78), 0.))) cherries(p);
#endif
}

// Marks cut in the belly: a band of diamonds between two lines.
float engraved(vec3 q) {
  float a = atan(q.z, q.x) / (2. * PI) * 18.;
  float x = abs(fract(a) - .5) * 2.;
  float y = (q.y - .50) / .17;
  float d = abs(abs(y) + x - 1.);
  float line = min(abs(abs(q.y - .50) - .20), abs(abs(q.y - .50) - .235));
  float cut = smoothstep(.10, .05, d) * step(abs(y), 1.02);
  cut = max(cut, smoothstep(.007, .004, line));
  return max(cut, smoothstep(.30, .22, abs(y) + x) * step(abs(y), 1.));
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef LIGHT
  if (id == TRAY_) return solid(TRAY * .72, .22, .030);
#else
  if (id == TRAY_) return solid(TRAY, .16, .055);
#endif
  if (id == POT) {
    vec3 q = p - POT_C;
    Mat m = warmBrass(hex(0xF1B360), .15, .13, p, n);
    float cut = q.y < 1.0 && length(q.xz) > .40 ? engraved(q) : 0.;
    m.color *= mix(1., .30, cut);
    m.glow *= 1. - .8 * cut;
    m.rough = mix(m.rough, .45, cut);
    return m;
  }
  if (id == TRIM || id == RIM || id == FRAME) return warmBrass(hex(0xF6C274), .17, .16, p, n);
  if (id == CUP) {
    float y = (p.y - TOP) / .46;
    bool band = y > .58 && y < .80 && length(p.xz - CUP_C.xz) > .20;
    if (band) return solid(TRAY, .22, .045);
    return solid(PAPER * .95, .24, .05);
  }
  if (id == COFFEE) return solid(hex(0x34150A), .30, .015);
  if (id == CHERRY) {
    vec3 c = mix(hex(0xC9152E), hex(0x7D0A22), smoothstep(.1, -.9, n.y));
    float crown = dot(n, normalize(vec3(-.25, .35, .90)));
    c *= mix(1., .42, smoothstep(.9935, .9965, crown));
    return Mat(KIND_SOLID, c, .14, .055, c * .05);
  }
  if (id == LEAF) return solid(hex(0x2E7A45), .26, .045);
  if (id == STEM) return solid(hex(0x4E6B2E), .40, .02);
  if (id == DATE) return Mat(KIND_SOLID, hex(0x7A3312), .20, .06, hex(0x7A3312) * .06);
  if (id == PANE_) {
    float h = (p.y - LAMP_C.y) / LAMP_S;
    float k = exp(-pow((h - .62) * 2.1, 2.));
    return glowing(mix(vec3(1., .36, .07), vec3(1., .80, .42), k), .75 + 2.6 * k);
  }
  return BRASS;
}

void camera() { look(vec3(-1.3, 3.1, 9.2), vec3(.03, 1.04, 0), 2.62); }
