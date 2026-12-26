// desk: things on a desk, seen exactly from above, for the AI agents page. The
// desk's plane is the picture's plane: x to the right, y up the picture, z off
// the desk toward the eye. One very long lens, one scale and one light for all,
// so the page can turn and move the lamp's parts flat.
// VARIANT 1 base, 2 arm, 3 forearm, 4 head lit, 5 head off, 6 delivery,
// 7 returns, 8 warranty, 9 branches, 10 rules, 11 orders, 12 tape, 13 tray,
// 14 bell; +100 is the black twin.

#define KIND (VARIANT % 100)
#if VARIANT > 100
#define BLACK
#endif
#define POOL_GAIN 0.
#define FLOATS
#define KEY_SOFT .11
#define KEY_FROM vec3(.70, .78, 1.05)
#define RIM_FROM vec3(-.80, -.55, .40)
#define GLASS_DEPTH 14.
#define HIT_GROW .000012
const vec3 O = vec3(0., 9., 0.);
const float FAR = 60.;

// FRAME: the middle of the picture (x, y) and how tall it is, in desk units.
#if KIND == 1
const vec3 BOX_MIN = O + vec3(-.80, -.80, -.01);
const vec3 BOX_MAX = O + vec3(.80, .80, .62);
#define FRAME vec3(0., 0., 2.0)
#elif KIND == 2
const vec3 BOX_MIN = O + vec3(-2.64, -.26, -.12);
const vec3 BOX_MAX = O + vec3(2.64, .26, .28);
#define FRAME vec3(0., 0., 1.12)
#elif KIND == 3
const vec3 BOX_MIN = O + vec3(-2.64, -.26, -.12);
const vec3 BOX_MAX = O + vec3(2.64, .26, .28);
#define FRAME vec3(0., 0., 1.12)
#elif KIND < 6
const vec3 BOX_MIN = O + vec3(-1.32, -.92, -.04);
const vec3 BOX_MAX = O + vec3(.92, .92, .96);
#define FRAME vec3(-.19, 0., 2.0)
#elif KIND < 12
#define DOC
const vec3 BOX_MIN = O + vec3(-1.60, -1.345, -.06);
const vec3 BOX_MAX = O + vec3(1.60, 1.345, .62);
#define FRAME vec3(0., 0., 2.7)
#elif KIND == 12
const vec3 BOX_MIN = O + vec3(-1.00, -.45, -.01);
const vec3 BOX_MAX = O + vec3(1.05, .43, .74);
#define FRAME vec3(0., -.01, .90)
#elif KIND == 13
const vec3 BOX_MIN = O + vec3(-1.54, -1.16, -.01);
const vec3 BOX_MAX = O + vec3(1.54, 1.16, .40);
#define FRAME vec3(0., 0., 2.4)
#else
const vec3 BOX_MIN = O + vec3(-1.02, -1.02, -.01);
const vec3 BOX_MAX = O + vec3(1.02, 1.02, 1.08);
#define FRAME vec3(0., 0., 2.2)
#endif

#include "desk-room.glsl"

#if KIND == 1
void base(vec3 q) {
  float r = length(q.xy);
  add(disc(q, 0., .105, .750, .045), INK_);
  // The stepped brass ring.
  add(disc(q, .05, .150 + turned(r), .655, .022), GOLD);
  add(disc(q, .05, .185 + turned(r), .600, .020), GOLD);
  // The enamel rises to the swivel in a hollow curve.
  float u = clamp((r - .24) / .30, 0., 1.);
  add(max(q.z - .175 - .150 * pow(1. - u, 2.2), r - .545) * .72, INK_);
  add(ringAt(q, .205, .548, .016), GOLD);
  add(disc(q, .18, .355 + turned(r), .285, .026), GOLD);
  add(disc(q, .18, .400 + turned(r), .225, .020), GOLD);
  add(max(disc(q, .18, .460 + turned(r), .165, .018), .085 - r), GOLD);
  add(disc(q, .18, .415, .10, .004), DARK_);
  // A small switch on the foot.
  vec3 s = q - vec3(.330, -.330, .20);
  add(smax(disc(s, -.06, .060, .078, .016), -(max(length(s.xy) - .050, .02 - s.z)), .01), GOLD);
  add(max(length(s - vec3(0, 0, -.015)) - .100, length(s.xy) - .044), BUTTON);
}
#endif

#if KIND == 2 || KIND == 3
const float REACH_A = 2.40, REACH_F = 2.20;
#endif
#if KIND == 2
float coil(vec3 q, float R, float w, float pitch, float x0, float x1) {
  float a = atan(q.y, q.z) / (2. * PI), rho = length(q.yz);
  float k = q.x / pitch - a, x = (k - floor(k + .5)) * pitch;
  float d = length(vec2(rho - R, x * .94)) - w;
  return max(d, max(x0 - q.x, q.x - x1)) * .85;
}
void arm(vec3 q) {
  vec3 m = vec3(abs(q.x), abs(q.y), q.z);
  // Two rods.
  add(length(vec2(m.y - .128, q.z)) - .040 + max(m.x - 2.2, 0.), GOLD);
  // The clevis at each end: a plate that runs from the round eye to the rods.
  vec2 e = vec2(REACH_A - m.x, m.y);
  float w = mix(.176, .172, clamp(e.x / .40, 0., 1.));
  float plate = max(length(vec2(max(-e.x, 0.), e.y)) - w, e.x - .400);
  plate = smax(plate, -(length(e - vec2(.300, 0.)) - .062), .02);
  add(extrude(plate, q.z - .020 + .5 * e.y * e.y, .078, .020) * .9, GOLD);
  add(extrude(length(e) - .138, q.z - .080 - turned(length(e)), .048, .014), GOLD);
  add(screw(vec3(q.x - sign(q.x) * REACH_A, q.y, q.z - .125), .098, q.x > 0. ? .5 : -.9), GOLD);
  // Ferrules where the rods enter the plate.
  add(extrude(length(vec2(m.y - .128, q.z)) - .058, m.x - 1.965, .050, .012), GOLD);
  add(extrude(length(vec2(m.y - .128, q.z)) - .050, m.x - 1.900, .030, .010), GOLD);
  // The spring, held by two small bars across the rods.
  if (!skip(max(abs(q.x + 1.18) - .62, max(m.y - .10, abs(q.z) - .10)))) {
    add(coil(q, .058, .0155, .052, -1.62, -.74), STEEL);
    add(capsule(q, vec3(-1.74, 0, 0), vec3(-1.60, 0, 0), .020), STEEL);
    add(capsule(q, vec3(-.76, 0, 0), vec3(-.62, 0, 0), .020), STEEL);
  }
  float bx = min(abs(q.x + 1.745), abs(q.x + .600));
  add(box(vec3(bx, q.y, q.z), vec3(.032, .176, .056), .014), GOLD);
  // A clamp of ink enamel keeps the rods apart further out.
  vec3 c = q - vec3(.95, 0, 0);
  add(box(c, vec3(.095, .200, .074), .026), INK_);
  add(screw(c - vec3(0, 0, .070), .056, .35), GOLD);
}
#endif
#if KIND == 3
void forearm(vec3 q) {
  float x = abs(q.x), rho = length(q.yz);
  float s = sign(q.x);
  // One tube, a little slimmer toward the head.
  float tube = .070 - .010 * smoothstep(-1.8, 1.8, q.x);
  add(max(rho - tube, x - 1.95), GOLD);
  // Two collars, turned, with a groove.
  float cx = abs(x - .72);
  add(extrude(rho - .100, cx, .085, .014), GOLD);
  add(extrude(rho - .112, abs(cx - .062), .016, .008), GOLD);
  // The joint at each end: a neck, a flat eye, a washer and its screw.
  add(extrude(rho - .104, x - 1.640, .020, .010), GOLD);
  vec2 e = vec2(REACH_F - x, q.y);
  float eye = s < 0. ? .160 : .142;
  vec3 k = vec3(x, q.yz);
  float neck = cone_(k * vec3(1., 1., 1.12), vec3(1.60, 0, 0), vec3(REACH_F - .13, 0, 0), tube, .092) * .9;
  float crown = q.z - .010 + .55 * dot(e, e);
  add(smin(neck, extrude(length(e) - eye, crown, .086, .024) * .9, .075), GOLD);
  add(extrude(length(e) - eye * .80, q.z - .085, .030, .012), INK_);
  add(screw(vec3(q.x - s * REACH_F, q.y, q.z - .110), .088, s > 0. ? -.6 : .8), GOLD);
}
#endif

#if KIND == 4 || KIND == 5
const float SLOTS = 20.;
const float LENS_R = .400;
float skirtAt(float r) { return .56 * (1. - pow(r / .875, 3.)); }
float capAt(float r) { return .385 + .20 * (1. - pow(r / .66, 2.4)); }
// The point turned back to the first vent: along it, and across it.
vec2 ventAt(vec2 p) {
  float k = 2. * PI / SLOTS, a = atan(p.y, p.x) + .5 * k, b = a - k * floor(a / k + .5);
  return length(p) * vec2(cos(b), sin(b));
}
float slot2(vec2 p) { return segment2(ventAt(p), vec2(.516, 0.), vec2(.602, 0.)) - .0225; }
const vec3 JOINT = vec3(-1.14, 0., .40);
void head(vec3 q) {
  float r = length(q.xy);
  float skirt = max(max((q.z - skirtAt(r)) * .46, r - .850), -q.z);
  add(max(skirt, .635 - r), SHADE);
  add(ringAt(q, .030, .842, .036), GOLD);
  float cap = smax((q.z - capAt(r)) * .74, r - .652, .030);
  cap = max(cap, .18 - q.z);
  float s = slot2(q.xy);
  cap = smax(cap, -max(s, capAt(r) - .115 - q.z), .016);
  add(max(cap, .43 - r), SHADE);
  add(ringAt(q, .352, .662, .018), GOLD);
  // The window: a brass ring, amber glass with pressed rings, the bulb below.
  float top = .594 - 7. * (r - .432) * (r - .432) + turned(r);
  add(smax(disc(q, .24, top, .466, .012) * .9, -(max(r - .403, .25 - q.z)), .010), GOLD);
  add(ringAt(q, .520, .468, .012), GOLD);
  add(max(r - .405, q.z - .20 - .15 * smoothstep(.12, .400, r)), SOCKET);
  add(length(q - vec3(0, 0, .345)) - .150, BULB);
  float dome = .556 + .085 * (1. - r * r / .16) + .0019 * cos(r * 2. * PI / .0500) * smoothstep(.12, .20, r);
  float lens_ = max(max((q.z - dome) * .80, r - LENS_R), .512 - q.z);
#ifdef BLACK
  add(lens_, GLASS_);
#else
  addGlass(lens_, GLASS_);
#endif
  // The neck that carries the shade, over the rim and down to the joint.
  vec3 j = q - JOINT;
  if (!skip(max(abs(q.y) - .18, max(q.x + .34, .20 - q.z)))) {
    float neck = cone_(q, JOINT + vec3(.06, 0, .06), vec3(-.495, 0, .575), .060, .048);
    neck = smin(neck, length(q - vec3(-.470, 0, .580)) - .064, .05);
    add(neck, GOLD);
    vec3 at = q - vec3(-.900, 0, .503);
    at.xz *= rot(-.20);
    add(extrude(length(at.yz) - .076, at.x, .030, .012), GOLD);
    add(disc(j, -.06, .085, .140, .022), GOLD);
    add(disc(j, .0, .115, .108, .012), INK_);
    add(screw(j - vec3(0, 0, .112), .080, .9), GOLD);
  }
}
#endif

#ifdef DOC
// A sheet or a board that follows a gently bent surface `h`.
float sheet(float outline, float z, float h, float t, float b) { return extrude(outline, z - h, t, b) * .82; }
// How far past a line near a corner p lies, squared: a corner that lifts.
float curl(vec2 p, vec2 way, float from, float k) { float s = max(0., dot(p, normalize(way)) - from); return k * s * s; }
#endif

#if KIND == 6
const float PERF = .092;
float torn2(vec2 p) {
  // The top edge: a row of half holes, and the fibres left between them.
  float d = rect2(p, vec2(1.42, 1.20));
  float i = floor(p.x / PERF), x = p.x - (i + .5) * PERF;
  float bit = .012 + .030 * hash21(vec2(i, 3.)), w = .010 + .008 * hash21(vec2(i, 8.));
  d = max(d, -(length(vec2(x, p.y - 1.20)) - .029));
  float e = (abs(x) - .5 * PERF);
  d = min(d, max(max(max(abs(e) - w, p.y - 1.20 - bit - .008 * sin(p.x * 210.)), 1.15 - p.y), abs(p.x) - 1.42));
  return d;
}
void delivery(vec3 q) {
  vec2 a = q.xy - vec2(-.045, .045), b = rot(.018) * (q.xy - vec2(.075, -.060));
  float up = .060 + curl(a, vec2(1.0, -.85), 1.12, .72) + curl(a, vec2(-1., -.9), 1.45, .5) + .012 * sin(a.x * 1.7 + .4) * smoothstep(0., 1.2, abs(a.y));
  add(sheet(torn2(a), q.z, up, .011, .006), SHEET);
  add(sheet(rect2(b, vec2(1.42, 1.18)), q.z, .012 + .020 * smoothstep(.8, 1.5, b.x), .011, .006), UNDER);
}
#endif
#if KIND == 7
// A cord of two strands laid along a chain of points.
float twine(vec3 q, float r) {
  const int N = 15;
  vec2 P[N] = vec2[N](vec2(-.015, .930), vec2(.020, 1.050), vec2(.090, 1.140), vec2(.200, 1.205), vec2(.340, 1.245), vec2(.490, 1.255),
    vec2(.630, 1.235), vec2(.735, 1.190), vec2(.775, 1.125), vec2(.740, 1.070), vec2(.640, 1.050), vec2(.500, 1.065), vec2(.340, 1.070), vec2(.170, 1.030), vec2(.030, .945));
  float best = 1e4, at = 0., s = 0., off = 0.;
  for (int i = 0; i < N - 1; i++) {
    vec2 a = P[i], d = P[i + 1] - a;
    float len = length(d), k = clamp(dot(q.xy - a, d) / (len * len), 0., 1.);
    vec2 w = q.xy - a - d * k;
    float l = dot(w, w);
    if (l < best) { best = l; at = s + k * len; off = (d.x * w.y - d.y * w.x) / len; }
    s += len;
  }
  float z = q.z - mix(.060, .125, smoothstep(.0, .13, min(at, s - at))) - .02 * sin(at * 5.);
  float rho = sqrt(best + z * z), a = atan(z, off) - at * 70.;
  return (rho - r * (.80 + .22 * abs(cos(a)))) * .55;
}
void returns(vec3 q) {
  vec2 a = q.xy - vec2(0., -.06);
  float d = rect2(a, vec2(1.46, 1.19) - .04) - .04;
  d = max(d, (abs(a.x) + a.y - 2.31) * .7071);
  vec2 eye = q.xy - vec2(0., .930);
  d = max(d, .062 - length(eye));
  float up = .036 + curl(a, vec2(1., -.9), 1.36, .60) + curl(a, vec2(-.9, -1.), 1.36, .45);
  add(sheet(d, q.z, up, .034, .012), SHEET);
  // A round patch makes the hole strong; the eyelet is rolled over it.
  add(sheet(max(length(eye) - .150, .06 - length(eye)), q.z, up + .036, .012, .008), UNDER);
  add(torus(vec3(eye, (q.z - .086) * 1.25), .078, .026) * .8, GOLD);
  if (!skip(max(abs(q.x - .38) - .44, max(abs(q.y - 1.08) - .22, abs(q.z - .1) - .12)))) add(twine(q, .030), TWINE);
}
#endif
#if KIND == 8
const vec3 SEAL = vec3(1.342, -1.090, .075);
float frame2(vec2 p, float inset) { vec2 h = vec2(1.50, 1.255) - inset; return max(rect2(p, h), .150 - length(abs(p) - h)); }
void warranty(vec3 q) {
  float a = frame2(q.xy, .085), b = frame2(q.xy, .165);
  float up = .030 + .016 * exp(-a * a / .00030) + .010 * exp(-b * b / .00012);
  // Small pressed pearls between the two lines.
  vec2 h = vec2(1.50, 1.255) - .125, m = abs(q.xy);
  bool side_ = m.x - h.x > m.y - h.y;
  float run = side_ ? q.y : q.x;
  float k = run - .075 * floor(run / .075 + .5), side = frame2(q.xy, .125);
  if (abs(run) < (side_ ? h.y : h.x) - .195) up += .013 * smoothstep(.024, .010, length(vec2(k, side)));
  up += curl(q.xy, vec2(-1., -.9), 1.36, .60) + curl(q.xy, vec2(1., 1.), 1.44, .70);
  add(extrude(rect2(q.xy, vec2(1.50, 1.255) - .02) - .02, q.z - up, .030, .010) * .62, SHEET);
  // The seal: poured wax, pressed with a round stamp of rays.
  vec3 w = q - SEAL;
  float r = length(w.xy), t = atan(w.y, w.x);
  if (!skip(max(r - .27, abs(w.z) - .10))) {
    float edge = .222 + .010 * sin(3. * t + .6) + .006 * sin(5. * t + 2.) + .004 * sin(9. * t);
    float wax = length(vec2(max(r - edge + .046, 0.), w.z * 1.05)) - .046;
    wax = smax(wax, -(max(r - .166, .022 - w.z)), .020);
    float rays = .0075 * cos(t * 18.) * smoothstep(.045, .075, r) * smoothstep(.150, .125, r);
    wax = min(wax, max(r - .170, abs(w.z) - .020 - rays) * .8);
    wax = min(wax, torus(vec3(w.xy, w.z - .018), .140, .0085));
    wax = min(wax, length(w - vec3(0, 0, -.018)) - .058);
    add(wax * .72, WAX);
  }
}
#endif
#if KIND == 9
void branches(vec3 q) {
  // Folded once and opened again: two leaves that never lie quite flat.
  float x = q.x + .004 * sin(q.y * 9.) , bend = sqrt(x * x + .0016);
  float up = .020 + .190 * bend - .052 * bend * bend - .010 * exp(-x * x / .00006) + curl(q.xy, vec2(1., -1.), 1.34, .85) + curl(q.xy, vec2(-1., 1.), 1.45, .55);
  float d = rect2(q.xy, vec2(1.50, 1.25) - .03) - .03;
  add(sheet(d, q.z, up, .013, .007), SHEET);
}
#endif
#if KIND == 10
void rules(vec3 q) {
  float d = rect2(q.xy, vec2(1.50, 1.25) - .13) - .13, in_ = d + .105;
  float up = .060 - .036 * dot(q.xy, q.xy) * .5 + .020 * exp(-in_ * in_ / .00055);
  vec2 m = abs(q.xy) - vec2(1.335, 1.085);
  float hole = length(m);
  up -= .020 * smoothstep(.105, .075, hole);
  add(extrude(d, q.z - up, .040, .026) * .74, PLATE);
  float k = q.x > 0. ? (q.y > 0. ? .4 : 1.2) : (q.y > 0. ? -.3 : .9);
  add(screw(vec3((q.xy - sign(q.xy) * vec2(1.335, 1.085)), q.z - .008), .074, k), GOLD);
}
#endif
#if KIND == 11
void orders(vec3 q) {
  float d = rect2(q.xy, vec2(1.52, 1.26) - .11) - .11;
  vec2 s = q.xy - vec2(0., .065);
  float r = rect2(s, vec2(1.335, 1.045) - .06) - .06;
  // The brass frame slopes in to the glass.
  float ring = max(r - .085, -r);
  add(smax(extrude(d, q.z - .06, .085, .035), -(r + .02), .01), INK_);
  add(max(extrude(ring, q.z - .14, .060, .010), (q.z - .204 + 15. * (r - .040) * (r - .040)) * .62), GOLD);
  add(max(r - .01, q.z - .150 + .019 * dot(s, s)) * .95, SCREEN);
  // Two milled knobs at the lower edge, and a small lens between them.
  vec2 m = vec2(abs(q.x) - 1.20, q.y + 1.180);
  float rr = length(m), t = atan(m.y, m.x);
  add(extrude(rr - .098 - .0045 * cos(t * 26.), q.z - .15, .075, .014) * .8, GOLD);
  add(extrude(rr - .070, q.z - .220 - turned(rr), .022, .012), GOLD);
  add(max(abs(rot(q.x > 0. ? .5 : -.35) * m).x - .007, max(abs(rr - .045) - .022, abs(q.z - .24) - .02)), DARK_);
}
#endif

#if KIND == 12
// The printer: the roll at the left, the tape runs through it and out at the right.
void tapeBox(vec3 q) {
  float d = rect2(q.xy - vec2(-.015, 0.), vec2(.980, .400) - .07) - .07;
  add(extrude(d, q.z - .040, .040, .016), GOLD);
  add(extrude(d + .030, q.z - .070, .050, .018), INK_);
  // The case, with a window over the roller.
  vec2 c = q.xy - vec2(.390, 0.);
  float body = rect2(c, vec2(.510, .345) - .09) - .09;
  float case_ = extrude(body, q.z - .24, .22, .075);
  float win = rect2(c - vec2(.040, 0.), vec2(.215, .262) - .035) - .035;
  case_ = smax(case_, -max(win, .20 - q.z), .02);
  add(case_, INK_);
  add(extrude(abs(win - .018) - .018, q.z - .462 + 9. * (win - .018) * (win - .018), .022, .008) * .9, GOLD);
  vec2 w = vec2(c.x - .040, q.z - .235);
  add(max(length(w) - .190, abs(q.y) - .250), RUBBER);
  add(max(abs(length(w) - .198) - .006, abs(q.y) - .218), ROLL);
  // The jaw the tape leaves by, with teeth to tear it on.
  add(smax(box(q - vec3(.945, 0., .25), vec3(.048, .290, .160), .020), (q.z - .400 + .9 * (q.x - .930)) * .74, .02), GOLD);
  float tooth = 1. - 2. * abs(fract(q.y / .0725) - .5);
  add(max(extrude(max((q.x - .990 - .042 * tooth) * .62, .95 - q.x), q.z - .300, .016, .004), abs(q.y) - .2538), GOLD);
  // The roll on its spindle, between two brass cheeks.
  vec3 r = q - vec3(-.625, 0., .40);
  float rho = length(r.xz), y = abs(r.y);
  float turnings = .0011 * sin(rho * 520.);
  add(extrude(rho - .300, r.y, .214 + turnings, .008), ROLL);
  add(extrude(rho - .085, r.y, .230, .010), INK_);
  add(max(rho - .036, y - .330), GOLD);
  add(extrude(smin(rho - .115, rect2(vec2(r.x, r.z + .20), vec2(.13, .16)), .10), y - .272, .018, .008), GOLD);
  add(extrude(rho - .072, y - .322, .030, .012), GOLD);
  // The paper runs out from under the roll and in between two brass lips.
  float line = mix(.115, .250, smoothstep(-.62, -.12, q.x));
  add(max(max(abs(q.z - line) - .006, y - .212), max(-.62 - q.x, q.x + .06)) * .9, ROLL);
  add(box(q - vec3(-.128, 0., .295), vec3(.026, .262, .022), .012), GOLD);
  // The wheel that feeds by hand, at the near edge.
  vec3 k = q - vec3(.120, -.395, .22);
  float kr = length(k.xz), ka = atan(k.z, k.x);
  add(extrude(kr - .115 - .005 * cos(ka * 26.), k.y, .034, .010) * .8, GOLD);
  // A small lens on the case.
  vec3 l = q - vec3(.020, .230, .455);
  add(torus(l, .034, .011), GOLD);
  add(length(l - vec3(0, 0, -.030)) - .044, BUTTON);
}
#endif
#if KIND == 13
void tray(vec3 q) {
  vec2 h = vec2(1.46, 1.08);
  float d = rect2(q.xy, h - .05) - .05, in_ = rect2(q.xy, h - .125) + .0;
  float top = .270;
  // A hollow in the front edge, for the fingers.
  d = smax(d, -(length(q.xy - vec2(0., -1.27)) - .40), .06);
  float wall = extrude(d, q.z - .5 * top, .5 * top, .018);
  wall = smax(wall, -max(in_, .060 - q.z), .016);
  add(wall * .9, WOOD);
  // Brass corners, each with two small screws.
  vec2 m = h - abs(q.xy);
  float corner = max(d - .016, min(m.x, m.y) - 10.);
  corner = max(corner, -(in_ + .010));
  corner = max(corner, m.x + m.y - .40);
  add(max(extrude(corner, q.z - .145 + 5. * (d + .052) * (d + .052), .145, .012) * .85, 0. - q.z), GOLD);
  vec2 a = m - vec2(.215, .062), b = m - vec2(.062, .215);
  add(max(min(length(a), length(b)) - .026, length(vec2(min(length(a), length(b)), q.z - .262)) - .038), GOLD);
}
#endif
#if KIND == 14
const vec3 KNOB = vec3(.172, .84, 1.01);   // the button: its radius, foot and top
void bell(vec3 q) {
  float r = length(q.xy);
  // A turned walnut foot in two steps, much wider than the dome.
  add(disc(q, 0., .115, .930, .050), WOOD);
  add(disc(q, .05, .165, .815, .030), WOOD);
  // The dome with its rolled lip.
  add(max((length(vec3(q.xy, (q.z - .17) * 1.21)) - .620) * .82, .165 - q.z), GOLD);
  add(ringAt(q, .185, .632, .030), GOLD);
  // The button, high over the dome on its thin neck.
  add(disc(q, .64, .715, .098, .018), GOLD);
  add(disc(q, .64, .90, .050, .004), GOLD);
  add(smax(disc(q, KNOB.y, KNOB.z + .02, KNOB.x, .030), length(q - vec3(0, 0, KNOB.z - .36)) - .36, .030), GOLD);
}
#endif

void shapes(vec3 p) {
  vec3 q = p - O;
#if KIND == 1
  base(q);
#elif KIND == 2
  arm(q);
#elif KIND == 3
  forearm(q);
#elif KIND < 6
  head(q);
#elif KIND == 6
  delivery(q);
#elif KIND == 7
  returns(q);
#elif KIND == 8
  warranty(q);
#elif KIND == 9
  branches(q);
#elif KIND == 10
  rules(q);
#elif KIND == 11
  orders(q);
#elif KIND == 12
  tapeBox(q);
#elif KIND == 13
  tray(q);
#else
  bell(q);
#endif
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return solid(vec3(0), 1., 0.);
#endif
  vec3 q = p - O;
  if (id == INK_) return enamel(hex(0x143536));
  if (id == STEEL) { sees = SEES_BRASS; return metal(hex(0xBFC9C6), .16); }
  if (id == BUTTON) return enamel(TURQUOISE * .8);
  if (id == DARK_) return solid(vec3(.01), .6, 0.);
#if KIND == 4 || KIND == 5
#if KIND == 4
  const float LIT = 1.;
#else
  const float LIT = 0.;
#endif
  float r = length(q.xy);
  const vec3 HONEY = vec3(1., .50, .055);
  if (id == SHADE) {
    vec3 body = hex(0x1F818A);
    float warm = 0.;
    if (r < .665) {
      float s = slot2(q.xy), deep = capAt(r) - q.z;
      if (s < .006 && deep > .018) {
        float k = smoothstep(.0, .115, deep);
        return Mat(KIND_SOLID, vec3(.10, .07, .04), .5, 0., LIT * mix(vec3(.62, .21, .015), vec3(1.55, 1.10, .34), k * k));
      }
      warm = .80 * exp(-max(s, 0.) / .010) + .16 * exp(-max(s, 0.) / .040);
    }
    // The window's own light lies round it, and a streak runs out of each vent.
    warm += .50 * exp(-max(r - .466, 0.) / .030) + .24 * exp(-max(r - .466, 0.) / .095);
    vec2 v = ventAt(q.xy);
    warm += .17 * smoothstep(.052, .0, abs(v.y)) * smoothstep(.58, .64, v.x) * exp(-max(v.x - .625, 0.) / .060);
    warm = LIT * min(warm, .92);
    Mat m = enamel(body * pow(1. - warm, 1.8));
    m.glow = HONEY * warm * .80;
    return m;
  }
  if (id == GLASS_) { sees = SEES_GLASS; return glass(LIT > .5 ? vec3(.995, .93, .62) : vec3(.98, .62, .16)); }
  if (id == BULB) {
    // The hot wire, a loop open to the right, in a bulb that is bright round it.
    float wire = abs(length(q.xy) - .055) + .06 * smoothstep(-.02, .02, q.x - .042);
    vec3 hot = mix(vec3(1.16, .74, .150), vec3(2.9, 2.55, 1.55), smoothstep(.150, .010, r));
    return Mat(KIND_SOLID, LIT > .5 ? vec3(.20, .17, .12) : vec3(.75, .70, .60), .2, .04, LIT * (hot + vec3(3.4, 3.3, 2.9) * exp(-wire * wire / .00026)));
  }
  if (id == SOCKET) {
    // The bowl under the glass: gold near the bulb, deep honey at its edge.
    vec3 honey = mix(vec3(1.16, .70, .125), vec3(.52, .175, .006), smoothstep(.12, .405, r));
    return Mat(KIND_SOLID, LIT > .5 ? vec3(.10, .05, .012) : vec3(.42, .26, .10), .4, 0., LIT * honey);
  }
#endif
#if KIND == 6
  if (id == UNDER) return paper(hex(0xA9CBD6), q.xy, .035);
  if (id == SHEET) {
    vec3 c = hex(0xF6EFE0);
    vec2 a = abs(q.xy - vec2(-.045, .045));
    // Two fine printed rules, over and under the words.
    float y = q.y - .045, rule = min(abs(y - 1.062) - .006, abs(abs(y + 1.075) - .014) - .004);
    if (rule < 0. && a.x < 1.28) c = hex(0x7FB0BE);
    return paper(c, q.xy, .030);
  }
#elif KIND == 7
  if (id == SHEET) {
    vec3 c = hex(0xC4925C);
    // Kraft: short dark and light fibres.
    vec2 k = rot(.5) * q.xy, j = rot(-.8) * q.xy + 3.;
    float f = noise2(k * vec2(34., 190.)) * noise2(k * vec2(13., 21.));
    float g_ = noise2(j * vec2(38., 200.)) * noise2(j * vec2(19., 12.));
    c = mix(c, hex(0x8A5C33), .24 * smoothstep(.45, .80, f));
    c = mix(c, hex(0xEBCB9F), .20 * smoothstep(.45, .80, g_));
    return paper(c, q.xy, .040);
  }
  if (id == UNDER) return paper(hex(0x8E4A2B), q.xy, .05);
  if (id == TWINE) { sees = SEES_ENAMEL; return solid(hex(0xEDE0C4) * (.86 + .2 * noise2(q.xy * 160.)), .7, 0.); }
#elif KIND == 8
  if (id == SHEET) return paper(hex(0xF3E6C6), q.xy, .022);
  if (id == WAX) { sees = SEES_ENAMEL; return Mat(KIND_SOLID, hex(0x8E4C0A), .16, .055, hex(0x8E4C0A) * .05); }
#elif KIND == 9
  if (id == SHEET) {
    vec3 c = hex(0xBFE3E6);
    if (abs(q.y + 1.165) < .035) c = hex(0x2F8F97);
    // Along the crease the colour is worn to the white of the paper.
    float w = abs(q.x + .004 * sin(q.y * 9.)) - .006 * noise2(vec2(q.y * 30., 2.));
    c = mix(c, hex(0xF2F7F4), .8 * smoothstep(.007, .001, w));
    return paper(c, q.xy, .022);
  }
#elif KIND == 10
  if (id == PLATE) { sees = SEES_PLATE; return solid(hex(0x1B5250), .12, .050); }
#elif KIND == 11
  if (id == SCREEN) { sees = SEES_PLATE; return solid(hex(0x07191C), .07, .045); }
#elif KIND == 12
  if (id == ROLL) return paper(hex(0xF4ECDB), q.xy, .020);
  if (id == RUBBER) return solid(hex(0x15191A), .45, .03);
#elif KIND == 13
  if (id == WOOD) {
    // Walnut: long dark lines, bent a little, and fine pores along them.
    vec2 g_ = abs(q.x) > 1.335 && abs(q.y) < 1.08 && q.z > .07 ? q.yx : q.xy;
    float wave = noise2(g_ * vec2(1.1, 3.)) * 1.3 + g_.y * 9. + .35 * noise2(g_ * vec2(3., 14.));
    float line = .5 + .5 * sin(wave * 6.2 + 2. * noise2(g_ * vec2(.8, 5.)));
    float pore = noise2(g_ * vec2(16., 210.));
    vec3 c = mix(hex(0x3B2114), hex(0x693F24), .25 + .60 * line * noise2(g_ * vec2(1.6, 11.)) + .25 * noise2(g_ * vec2(2., 40.)));
    c *= 1. - .42 * smoothstep(.62, .86, pore);
    sees = SEES_ENAMEL;
    return solid(c, .32, .035);
  }
#endif
#if KIND == 14
  if (id == WOOD) {
    vec2 g_ = q.xy * 1.25 + 3.;
    float wave = noise2(g_ * vec2(1.1, 3.)) * 1.3 + g_.y * 9. + .35 * noise2(g_ * vec2(3., 14.));
    float line = .5 + .5 * sin(wave * 6.2 + 2. * noise2(g_ * vec2(.8, 5.)));
    vec3 c = mix(hex(0x351D12), hex(0x643B22), .25 + .55 * line * noise2(g_ * vec2(1.6, 11.)) + .28 * noise2(g_ * vec2(2., 40.)));
    c *= 1. - .40 * smoothstep(.62, .86, noise2(g_ * vec2(16., 190.)));
    sees = SEES_ENAMEL;
    return solid(c, .26, .040);
  }
  if (id == GOLD && q.z > .80) { sees = SEES_KNOB; return warmBrass(vec3(.93, .74, .40), .05, .026, p, n); }
  if (length(q.xy) < .60) {
    // Metal hides a shadow, so the button's is laid on the dome by hand.
    float up_ = (.5 * (KNOB.y + KNOB.z) - q.z) / 1.05;
    float far = length(q.xy + vec2(-.70, .78) * up_), soft = .02 + .07 * up_;
    float shade = smoothstep(KNOB.x - soft, KNOB.x + soft, far) * smoothstep(.04, .16, length(q.xy) + .02);
    sees = SEES_BELL;
    return warmBrass(vec3(.89, .645, .265) * mix(.13, 1., shade), .045, .026, p, n);
  }
#endif
  Mat g = gold(p, n);
#if KIND == 4
  // The light under the shade touches the very edge of its rim.
  if (id == GOLD) g.glow += HONEY * (.42 * exp(-abs(r - .425) / .030) + .10 * exp(-max(r - .466, 0.) / .060));
  if (id == GOLD && length(q.xy) > .84 && q.x > -.98) g.glow += vec3(1.5, .62, .14) * smoothstep(.45, .0, n.z) * smoothstep(.075, .02, q.z);
#endif
  return g;
}

void camera() {
  vec3 at = O + vec3(FRAME.xy, 0.);
  look(at + vec3(0, 0, FAR), at, FAR / FRAME.z);
}
