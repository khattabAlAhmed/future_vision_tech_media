// A tall cut through a tower house, a fine model. Six floors, a stair that
// turns, one thing on each floor. VARIANT 1 all lamps out, 11 to 16 only the lamp
// of one floor (1 is the ground floor), 101 its outline (white on black).
#include "shop.glsl"
#include "shop-pattern.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-2.12, -.32, -1.5);
const vec3 BOX_MAX = vec3(2.12, 10.35, 1.05);
#define BRICK 1
#define SLAB 2
#define STEP_ 3
#define PLASTER_ 4
#define WOOD 5
#define BRASS_ 6
#define PAPER_ 7
#define DARK_ 8
#define FRAME_ 9
#define PANE_ 10
#define BULB 11
#define CORAL_ 12
#define TEAL_ 13
#define LENS_ 14
#define SKY_ 15
#define HONEY_ 16
#define GLOW_PANE .02
const float F = 1.62;                       // from floor to floor
float floorNo(float y) { return clamp(floor(y / F), 0., 5.); }
float dirOf(float k) { return mod(k, 2.) < .5 ? 1. : -1.; }
// The lamp of each floor hangs over its thing.
vec3 lampOf(float k) { return vec3(-dirOf(k) * .02, k * F + 1.24, .30); }
const float BIG = 1.30;                     // the things stand larger than life, to be read when small
float arch(vec2 p, vec2 h) { return max(length(vec2(p.x, max(p.y + h.y - (2. * h.y - h.x), 0.))) - h.x, -p.y - h.y); }
// A sheet that leans back on a frame: board, paper, its foot. w stands on its lower edge.
void thing(vec3 q, float k) {
  // q: on the floor, in the thing's own size. x to the right of the picture.
  if (k < .5) {
    // 1. A table; prints stand on it against the wall; a big magnifying glass before them.
    float t = box(q - vec3(0, .40, 0), vec3(.60, .034, .30), .012);
    vec3 l = vec3(abs(q.x) - .52, q.y - .19, abs(q.z) - .22); t = min(t, box(l, vec3(.036, .20, .036), .008));
    add(t, WOOD);
    vec3 w = q - vec3(-.42, .435, -.10); w.yz = turn(w.yz, -.22);
    add(box(w - vec3(0, .20, 0), vec3(.145, .20, .008), .004) * .9, PAPER_);
    vec3 v = q - vec3(-.09, .435, -.06); v.yz = turn(v.yz, -.22);
    add(box(v - vec3(0, .17, 0), vec3(.135, .17, .008), .004) * .9, CORAL_);
    vec3 g = q - vec3(.31, .73, .08); g.xy = turn(g.xy, .62);
    add(min(torus(g, .185, .026), capsule(g, vec3(0, -.20, 0), vec3(0, -.43, 0.), .032)), BRASS_);
    add(cylinder(length(g.xy), g.z, .17, .006, .003), LENS_);
  } else if (k < 1.5) {
    // 2. A board on the wall with two rows of cards.
    vec3 w = q - vec3(.0, .60, -.52);
    add(box(w, vec3(.62, .40, .025), .01), WOOD);
    vec2 c = vec2(clamp(floor(w.x / .28), -2., 1.), clamp(floor(w.y / .36), -1., 0.));
    vec3 u = w - vec3((c + .5) * vec2(.28, .36), .036); u.xy = turn(u.xy, (hash21(c + 3.) - .5) * .10);
    add(box(u, vec3(.105, .135, .006), .003) * .8, c.x == -1. && c.y == 0. ? CORAL_ : c.x == 0. && c.y == -1. ? TEAL_ : c.x == 1. && c.y == 0. ? HONEY_ : PAPER_);
  } else if (k < 2.5) {
    // 3. A camera on three legs, and a lamp on a stand.
    vec3 s = q - vec3(.06, 0, .10); float a = atan(s.z, s.x) + .5, m = a - 2.0944 * floor(a / 2.0944 + .5), r = length(s.xz); vec3 v = vec3(r * cos(m), s.y, r * sin(m));
    add(capsule(v, vec3(.02, .56, 0), vec3(.30, 0., 0), .026), WOOD);
    vec3 c = s - vec3(-.03, .72, 0); c.xz = turn(c.xz, .22);
    add(box(c, vec3(.215, .145, .11), .025), DARK_);
    add(min(cylinder(length(c.yz), c.x - .27, .085, .075, .012), cylinder(length(c.yz), c.x - .355, .110, .020, .008)), BRASS_);
    add(min(cylinder(length(c.xy - vec2(-.10, .215)), c.z, .085, .05, .01), cylinder(length(c.xy - vec2(.085, .200)), c.z, .070, .05, .01)), DARK_);
    vec3 w = q - vec3(-.56, 0, -.20); a = atan(w.z, w.x); m = a - 2.0944 * floor(a / 2.0944 + .5); r = length(w.xz); v = vec3(r * cos(m), w.y, r * sin(m));
    add(min(capsule(w, vec3(0, .1, 0), vec3(0, .90, 0), .019), capsule(v, vec3(0, .20, 0), vec3(.17, 0, 0), .016)), BRASS_);
    vec3 h = w - vec3(.03, .92, .03); h.xy = turn(h.xy, -.38); h.xz = turn(h.xz, .30); float R = length(h.yz);
    add(max(abs(R - .055 - .34 * clamp(h.x + .02, 0., .2)) - .012, abs(h.x - .06) - .12) * .8, TEAL_);
    add(length(h - vec3(.10, 0, 0)) - .055, HONEY_);
  } else if (k < 3.5) {
    // 4. A desk; on it a sheet on a stand, sealed in coral, and the stamp.
    float t = box(q - vec3(0, .38, 0), vec3(.60, .038, .30), .012);
    t = min(t, box(vec3(abs(q.x) - .42, q.y - .18, q.z), vec3(.15, .18, .26), .012)); add(t, WOOD);
    vec3 d = vec3(abs(q.x) - .42, abs(q.y - .18) - .08, q.z - .268); add(length(d) - .022, BRASS_);
    vec3 s = q - vec3(-.12, .420, -.02); s.yz = turn(s.yz, -.24);
    add(box(s - vec3(0, .235, 0), vec3(.190, .235, .008), .004) * .9, PAPER_);
    add(extrude(length(s.xy - vec2(.085, .105)) - .062, s.z - .014, .014, .008), CORAL_);
    vec3 m = q - vec3(.32, .420, .06); float r = length(m.xz);
    add(smin(extrude(r - .085, m.y - .045, .045, .012), smin(max(r - .030, abs(m.y - .16) - .09), length(m - vec3(0, .29, 0)) - .070, .03), .03), BRASS_);
  } else if (k < 4.5) {
    // 5. The big window stands open (cut in the back wall): its two wings, a plant on the sill.
    add(box(q - vec3(0, .143, -.56), vec3(.40, .022, .115), .008), SLAB);
    vec3 j = q - vec3(.20, .165, -.54); float r = length(j.xz);
    add(max(length(vec3(j.x, (j.y - .10) * .9, j.z)) - .105, j.y - .17), CORAL_);
    float st = 9.; for (int i = 0; i < 5; i++) { float n = float(i); vec3 e = vec3((n - 2.) * .062, .36 + .06 * sin(n * 1.57), .03 * sin(n * 2.4)); st = min(st, capsule(j, vec3(0, .1, 0), e, .009)); st = min(st, length((j - e) * vec3(1., .55, 1.)) - .040); }
    add(st * .6, TEAL_);
  } else {
    // 6. A brass telescope on its legs, looking up and out.
    vec3 s = q - vec3(.0, 0, .05); float a = atan(s.z, s.x) + 1., m = a - 2.0944 * floor(a / 2.0944 + .5), r = length(s.xz); vec3 v = vec3(r * cos(m), s.y, r * sin(m));
    add(capsule(v, vec3(.02, .48, 0), vec3(.30, 0., 0), .026), WOOD);
    vec3 c = s - vec3(0, .60, 0); c.xz = turn(c.xz, -.18); c.xy = turn(c.xy, -.44); float l = length(c.yz);
    float t = cylinder(l, c.x - .16, .088, .25, .012); t = min(t, cylinder(l, c.x + .21, .066, .17, .010)); t = min(t, cylinder(l, c.x + .42, .046, .08, .008));
    t = min(t, cylinder(l, c.x - .43, .108, .034, .010)); t = min(t, cylinder(l, c.x + .10, .096, .024, .008)); t = min(t, length(c + vec3(0, .09, 0)) - .050);
    add(t, BRASS_); add(cylinder(l, c.x - .455, .088, .012, .004), LENS_);
  }
}
void shapes(vec3 p) {
  float k = floorNo(p.y), y = p.y - k * F, s = dirOf(k);
  // The walls at both sides: courses of brick, cut open toward us.
  float side = abs(p.x) - 1.80;
  float course = p.y / .162, row = floor(course), fr = fract(course) - .5;
  float B = (p.z + mod(row, 2.) * .18) / .36, bz = (fract(B) - .5) * .36;
  float wall = max(max(abs(side) - .20, abs(p.z + .28) - 1.10), max(p.y - 6. * F - .34, -p.y - .30));
  float joint = max(smoothstep(.36, .47, abs(fr)), smoothstep(.158, .174, abs(bz)));
  float jx = (p.x + mod(row, 2.) * .10) / .2; joint = p.z > .80 ? max(smoothstep(.36, .47, abs(fr)), smoothstep(.40, .47, abs(fract(jx) - .5))) : joint;
  if (abs(side) < .32) { float r = hash21(vec2(row, floor(B))); add((wall + .014 * joint + .010 * r) * .8, BRICK); } else add(max(wall, .02), BRICK);
  // Bands of plaster in relief between the floors, on the outside only.
  float band = abs(p.y - (floor(p.y / F + .5)) * F) - .075; add(max(max(band, abs(abs(p.x) - 2.03) - .035), abs(p.z + .28) - 1.115), PLASTER_);
  // Back wall.
  float back = max(max(abs(p.z + 1.30) - .09, abs(p.x) - 1.78), max(p.y - 6. * F - .02, -p.y - .1));
  float home = -s * .55;                      // where the thing stands
  vec2 w = vec2(p.x - s * .92, y - 1.12);
  float win = arch(w, vec2(.205, .150));
  bool open_ = k > 3.5 && k < 4.5;
  float big = open_ ? arch(vec2(p.x - home, y - .76), vec2(.40, .56)) : 9.;
  back = max(back, -max(min(win, big), abs(p.z + 1.25) - .2));
  add(back, PLASTER_);
  if (open_) add(extrude(abs(big - .035) - .035, p.z + 1.20, .035, .01), FRAME_);
  // What stands behind the open window: the evening, or its light.
  if (open_) add(box(p - vec3(home, k * F + .76, -1.375), vec3(.44, .60, .012), 0.), SKY_);
  if (!(abs(win) < .2 && p.z < -1.)) solidD = min(solidD, max(p.z + 1.13, abs(win) - .18));
  else {
    float f = extrude(abs(win) - .020, p.z + 1.20, .030, .008);
    float ray = max(min(abs(w.x), min(abs(w.x * .5 + (w.y + .15) * .866), abs(w.x * .5 - (w.y + .15) * .866))) - .010, win); f = min(f, extrude(ray, p.z + 1.22, .012, .004));
    add(f, FRAME_);
    add(max(win, abs(p.z + 1.27) - .008), PANE_);
  }
  // The slabs, each with a hole where the stair comes up.
  float n = clamp(floor(p.y / F + .5), 0., 6.), up = dirOf(n - 1.);
  float slab = max(max(abs(p.y - n * F + .055) - .055, abs(p.x) - 1.65), abs(p.z + .24) - 1.06);
  if (n > .5 && n < 5.5) slab = max(slab, -box(p - vec3(up * .95, n * F, -.86), vec3(.66, .3, .36), .01));
  add(slab, n > 5.5 ? SLAB : SLAB);
  if (n < .5) add(box(p - vec3(0, -.19, -.24), vec3(2.06, .10, 1.24), .02), STEP_);
  // Beams under each slab.
  if (n > .5) add(max(max(abs(p.y - n * F + .145) - .038, abs(abs(fract(p.x / .55) - .5) * .55 - .0) - .040), max(abs(p.x) - 1.62, abs(p.z + .20) - .98)), WOOD);
  // The stair: nine stone steps along the back wall, the other way on every floor.
  if (k < 4.5) {
    float run = 1.24, x = s * p.x + .02, N = 9., i = clamp(floor((x - .22) / run * N + .0), 0., N - 1.);
    float sx = .22 + (i + .5) * run / N - .0, st = 9.;
    for (int j = -1; j < 2; j++) { float e = clamp(i + float(j), 0., N - 1.); float hh = (e + 1.) * (F - .13) / N; st = min(st, box(vec3(x - .22 - (e + .5) * run / N, y - hh + .10, p.z + .88), vec3(run / N * .5 + .012, .10, .30), .010)); }
    add(st, STEP_);
    // A rail of brass.
    vec2 a = vec2(.24, .62), b = vec2(1.42, F + .42); vec2 u = vec2(x, y);
    add(max(length(vec2(segment2(u, a, b), p.z + .575)) - .013, -9.), BRASS_);
    float pn = clamp(floor((x - .24) / .236 + .5), 0., 5.); add(max(length(vec2(x - .24 - pn * .236, p.z + .575)) - .008, max(y - .62 - pn * .278, pn * .26 + .1 - y)), BRASS_);
  }
  // The lamp: a cord, a small shade, a bulb.
  vec3 l = p - lampOf(k); float r = length(l.xz);
  add(max(r - .006, abs(l.y - .20) - .14), DARK_);
  float shade = max(abs(r - .035 - .42 * (.085 - l.y)) - .007, abs(l.y - .015) - .075); add(shade * .85, BRASS_);
  add(length(l + vec3(0, .045, 0)) - .036, BULB);
  vec3 q = (p - vec3(home, k * F, .0)) / BIG;
  float tb = box(q - vec3(0, .55, -.10), vec3(.80, .58, .62), 0.) * BIG;
  if (tb < .05) { float before = solidD; solidD = min(before, 9.) / BIG; thing(q, k); solidD *= BIG; } else solidD = min(solidD, tb);
  // The roof's edge: steps of plaster, as on the old houses.
  float X = abs(fract(p.x / .34) - .5) * .34, crown = max(p.y - 6. * F - .24 - .10 * step(X, .085), 6. * F - .02 - p.y);
  if (p.y > 6. * F - .4) add(max(max(crown, abs(p.x) - 1.98), abs(p.z + 1.28) - .07) * .7, PLASTER_);
  // Neither floor may be jumped over.
  solidD = min(solidD, min(k > .5 ? y : 9., k < 4.5 ? F - y : 9.) + .03);
}
Mat material(int id, vec3 p, vec3 n) {
#if VARIANT > 100
  return glowing(vec3(1.), .70);
#endif
  float k = floorNo(p.y);
  if (id == BULB) {
#if VARIANT > 10
    if (int(k) == VARIANT - 11) return glowing(vec3(1., .74, .42), 9.);
#endif
    return solid(vec3(.80, .76, .68), .2, .05);
  }
  if (id == BRICK) {
    float row = floor(p.y / .162); vec2 c = abs(n.x) > .6 ? vec2(row, floor((p.z + mod(row, 2.) * .18) / .36)) : vec2(row, floor((p.x + mod(row, 2.) * .10) / .2) + 40.);
    float fr = abs(fract(p.y / .162) - .5), h = hash21(c);
    // Inside, the bricks are plastered.
    if (abs(p.x) < 1.615) return solid(vec3(.72, .64, .53) * (.92 + .12 * fbm2(p.zy * 3.)), .8, 0.);
    vec3 b = mix(vec3(.300, .128, .062), vec3(.460, .225, .115), h) * (.85 + .3 * noise2(p.yz * 30.));
    return solid(mix(b, vec3(.50, .43, .34), smoothstep(.36, .44, fr) * .8), .8, .015);
  }
  if (id == PLASTER_) return solid(vec3(.76, .69, .585) * (.92 + .12 * fbm2(p.xy * 3.)), .8, 0.);
  if (id == SLAB) return solid(vec3(.52, .45, .36) * (.85 + .25 * noise2(p.xz * 9.)), .5, .03);
  if (id == STEP_) return solid(vec3(.46, .405, .33) * (.85 + .3 * noise2(p.xz * 11. + p.y)), .55, .03);
  if (id == WOOD) return solid(mix(vec3(.235, .095, .038), vec3(.40, .185, .075), noise2(vec2(p.x * 3. + p.z * 5., p.y * 24.))), .35, .045);
  if (id == BRASS_) return metal(vec3(.93, .66, .30), .22);
  if (id == PAPER_) return solid(vec3(.90, .86, .77), .6, .02);
  if (id == DARK_) return solid(vec3(.022, .026, .028), .30, .05);
  if (id == FRAME_) return solid(vec3(.86, .80, .70), .7, 0.);
  if (id == CORAL_) return solid(vec3(.92, .155, .07), .35, .045);
  if (id == HONEY_) return solid(HONEY, .4, .045);
  if (id == TEAL_) return solid(vec3(.030, .165, .150), .35, .045);
  if (id == SKY_) {
    float h = (p.y - 4. * F - .2) / 1.1;
#if VARIANT == 15
    return glowing(mix(vec3(1., .60, .26), vec3(1., .80, .50), h), 2.6);
#elif VARIANT > 10
    return solid(vec3(.02), .8, 0.);
#endif
    return glowing(mix(vec3(.075, .115, .135), vec3(.020, .045, .070), h), 1.);
  }
  if (id == LENS_) return solid(vec3(.36, .52, .53), .06, .07);
  // The panes of the half moons: coloured, dark without a lamp.
  vec2 w = vec2(p.x - dirOf(k) * .92, p.y - k * F - .97); float a = atan(w.y, w.x);
  vec3 g = a < 1.047 ? vec3(.65, .22, .02) : a < 2.094 ? vec3(.03, .30, .36) : vec3(.62, .10, .05);
  Mat m = solid(g * .5, .1, .05);
  m.glow = g * GLOW_PANE;
#if VARIANT > 10
  m.glow = int(k) == VARIANT - 11 ? g * .75 : vec3(0);
#endif
  return m;
}
#if VARIANT > 100
#define LAMPS 1
Lamp lampNo(int i) { return panel(vec3(0, 30, 0), vec3(0), .01, .01, vec3(0)); }
vec3 room(vec3 d) { return vec3(0); }
#elif VARIANT > 10
#define LAMPS 2
Lamp lampNo(int i) {
  float k = float(VARIANT - 11); vec3 at = lampOf(k);
  // The open window of the fifth floor pours light in.
  if (i == 1 && VARIANT == 15) return ball(vec3(-dirOf(k) * .55, k * F + .80, -.98), .10, vec3(1., .66, .34) * 70.);
  return ball(at + vec3(0, -.10, .02), .055, vec3(1., .66, .34) * 92.);
}
vec3 room(vec3 d) { return vec3(0); }
#else
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-9., 9., 14.), vec3(0, 4.6, -.4), 3.0, 4.4, vec3(.86, .94, 1.) * 10.5);
  return panel(vec3(12., 5., 9.), vec3(0, 4.6, -.4), 2.4, 5., vec3(.62, .82, .95) * 3.0);
}
vec3 room(vec3 d) { return mix(vec3(.060, .070, .078), vec3(.21, .25, .28), smoothstep(-.4, .8, d.y)); }
#endif
vec3 backdrop(vec3 d) { return vec3(0); }

void camera() {
  look(vec3(0., 5.6, 40.), vec3(0., 5.06, 0.), 40. / 11.05);
}
