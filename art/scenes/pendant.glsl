// pendant: a small hanging lamp, seen from the front and a little from below,
// for the AI agents page. y is up; the rim of the shade is at y = 0.
// VARIANT 1 lit, 2 off; +100 is the black twin.

#define KIND (VARIANT % 100)
#if VARIANT > 100
#define BLACK
#endif
#define POOL_GAIN 0.
#define FLOATS
#define KEY_SOFT .11
#define KEY_FROM vec3(.80, .70, .85)
#define RIM_FROM vec3(-1., .20, .10)
#define GLASS_DEPTH 6.
#define HIT_GROW .000012
const vec3 O = vec3(0., 9., 0.);
const float FAR = 60.;
const vec3 BOX_MIN = O + vec3(-.70, -.26, -.70);
const vec3 BOX_MAX = O + vec3(.70, 1.52, .70);
#define FRAME vec3(0., .555, 1.80)
#define PITCH .235

#include "desk-room.glsl"

#define AMBER_ 20
#define CORD 21
#define LINING 22

float bellAt(float y) {
  float k = clamp(y / .760, 0., .985);
  return .120 + .350 * sqrt(1. - k * k) + .170 * exp(-max(y, 0.) / .100);
}
void shapes(vec3 p) {
  vec3 q = p - O;
  float r = length(q.xz), y = q.y;
  // The shade: enamel outside, cream inside, a rolled rim.
  float wall = (r - bellAt(y)) * mix(.62, .38, smoothstep(.45, .74, y));
  float shell = max(max(wall, -(wall + .016)), max(-y, y - .742));
  add(shell, wall > -.008 ? SHADE : LINING);
  add(torus(vec3(q.xz, y + .002), .640, .017), GOLD);
  // Cap, turned in steps, and the cord.
  add(cylinder(r, y - .752, .158, .026, .012), GOLD);
  add(cylinder(r, y - .800, .118, .040, .014), GOLD);
  add(torus(vec3(q.xz, y - .845), .092, .020), GOLD);
  add(max(r - mix(.088, .046, smoothstep(.85, .97, y)), abs(y - .905) - .065) * .8, GOLD);
  add(cylinder(r, y - .985, .052, .020, .010), GOLD);
  float t = atan(q.z, q.x), a = t / (2. * PI) * 6., b = y / .062;
  float weave = .5 + .5 * sin(PI * (a + b)) * sin(PI * (a - b));
  add(max(r - .026 - .004 * weave, max(.98 - y, y - 1.50)) * .8, CORD);
  // Socket and bulb.
  add(cylinder(r, y - .330, .085, .150, .020), GOLD);
  add(cylinder(r, y - .185, .098, .018, .010), GOLD);
  float bulb = smin(length(q - vec3(0, -.020, 0)) - .172, max(r - .075, abs(y - .14) - .07), .10);
#ifdef BLACK
  add(bulb, AMBER_);
#else
#if KIND == 1
  add(bulb, AMBER_);
#else
  addGlass(max(bulb, -(bulb + .012)), GLASS_);
  add(length(vec3(q.x, y - .02, q.z)) - .030, BULB);
  add(cylinder(r, y - .08, .012, .08, .004), STEEL);
#endif
#endif
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return solid(vec3(0), 1., 0.);
#endif
  vec3 q = p - O;
  const vec3 HONEY = vec3(1., .50, .055);
  float LIT = KIND == 1 ? 1. : 0.;
  if (id == SHADE) {
    Mat m = enamel(hex(0x1A5A5B));
    return m;
  }
  if (id == LINING) {
    vec3 to = q - vec3(0, -.02, 0);
    float far = length(to), face = max(dot(n, -to / far), 0.);
    sees = SEES_ENAMEL;
    Mat m = solid(hex(0xF1E4C8) * .9, .5, .03);
    m.glow = LIT * vec3(1., .60, .16) * (.045 + .23 * face / (far * far + .035));
    return m;
  }
  if (id == GLASS_) { sees = SEES_GLASS; return glass(vec3(.96, .56, .12)); }
  if (id == BULB) { sees = SEES_ENAMEL; return solid(hex(0xC9B48A), .3, .04); }
  if (id == STEEL) { sees = SEES_BRASS; return metal(hex(0xBFC9C6), .16); }
  if (id == AMBER_) {
    sees = SEES_GLASS;
    vec2 at = vec2(dot(p - O, camRight), dot(p - O - vec3(0, -.02, 0), camUp));
    float r = length(at), wire = abs(length(at - vec2(0, .005)) - .040) + .05 * smoothstep(-.01, .02, at.y - .030);
    vec3 c = mix(vec3(1.35, 1.00, .34), vec3(.90, .42, .032), smoothstep(.02, .165, r));
    return Mat(KIND_SOLID, vec3(.08, .04, .01), .06, .045, c + vec3(4.5, 4.1, 2.9) * exp(-wire * wire / .00030));
  }
  if (id == CORD) {
    float t = atan(q.z, q.x), a = t / (2. * PI) * 6., b = q.y / .062;
    float over = sin(PI * (a + b)) * sin(PI * (a - b));
    vec3 c = over > 0. ? hex(0xE9932A) : hex(0xF3E7CF);
    sees = SEES_ENAMEL;
    return solid(c * .8 * (.6 + .4 * smoothstep(0., .2, abs(over))), .6, .02);
  }
  Mat g = gold(p, n);
#if KIND == 1
  float r = length(q.xz);
  if (q.y < .03 && r > .5) g.glow += HONEY * (.55 * smoothstep(.2, -.8, n.y) + .10);
  if (q.y > .1 && q.y < .5) g.glow += HONEY * .5 * smoothstep(.45, .16, q.y);
#endif
  return g;
}

void camera() {
  vec3 at = O + vec3(0., FRAME.y, 0.);
  look(at + FAR * vec3(0., -sin(PITCH), cos(PITCH)), at, FAR / FRAME.z);
}
