// board: the parts of a telephone switchboard, seen exactly from the front, for
// the AI agents page. Same long lens, room and light as desk.glsl; here z runs
// out of the panel toward the eye.
// VARIANT 1 jack, 2 jack with its lamp lit, 3 plug; +100 is the black twin.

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

#if KIND < 3
const vec3 BOX_MIN = O + vec3(-.58, -.58, -.50);
const vec3 BOX_MAX = O + vec3(.58, .90, .40);
#define FRAME vec3(0., .150, 1.56)
#else
const vec3 BOX_MIN = O + vec3(-1.95, -.30, -.30);
const vec3 BOX_MAX = O + vec3(1.92, .30, .30);
#define FRAME vec3(0., 0., 1.12)
#endif

#include "desk-room.glsl"

#define AMBER_ 20
#define CORD 21
#define BAND 22

#if KIND < 3
const vec2 LAMP_AT = vec2(0., .690);
void jack(vec3 q) {
  float r = length(q.xy), l = length(q.xy - LAMP_AT);
  // One plate carries the socket and its lamp.
  float plate = smin(r - .520, l - .165, .16);
  float hole = r - .205;
  add(smax(extrude(plate, q.z - .015 - (plate < -.06 ? turned(r) : 0.), .045, .020), -hole, .01), GOLD);
  // The collar: a milled ring, then a thick round lip down into the hole.
  float t = atan(q.y, q.x);
  add(max(extrude(r - .452 - .005 * cos(t * 48.), q.z - .070, .040, .012) * .8, -hole), GOLD);
  add(max(extrude(r - .425, q.z - .085, .040, .012), -hole), INK_);
  float lip = length(vec2(r - .292, (q.z - .110) * .82)) - .098;
  add(max(lip, .0 - q.z - .10), GOLD);
  
  // The dark inside, and the sprung leaf that will hold the plug.
  float tube = max(max(.198 - r, r - .26), q.z - .10);
  add(max(tube, -.44 - q.z), DARK_);
  add(max(r - .25, q.z + .40), DARK_);
  add(max(abs(r - .165) - .012, max(abs(q.z + .20) - .05, abs(abs(t) - 2.3) - .5)) * .8, GOLD);
  // The lamp.
  vec3 v = q - vec3(LAMP_AT, .060);
  add(max(extrude(l - .118, v.z - .025, .035, .014), .080 - l), GOLD);
  float bead = length(vec3(v.xy, (v.z + .020) * 1.05)) - .098;
  add(max(bead, -v.z - .02), AMBER_);
}
#else
float round2(float x, float r, float a, float b, float R, float bevel) { return extrude(r - R, x - .5 * (a + b), .5 * (b - a), bevel); }
void plug(vec3 q) {
  float r = length(q.yz), x = q.x, t = atan(q.z, q.y);
  // The contact: a turned nose, a waist, two dark rings, the sleeve.
  float nose = .078 * sqrt(max(0., 1. - pow(clamp((-1.640 - x) / .130, 0., 1.), 2.)));
  float body = x < -1.640 ? nose : .078 - .030 * exp(-pow((x + 1.520) / .038, 2.));
  add(max(max(r - body, -1.770 - x) * .55, x + 1.420), GOLD);
  add(round2(x, r, -1.440, -1.395, .074, .004), BAND);
  add(round2(x, r, -1.395, -1.235, .080, .010), GOLD);
  add(round2(x, r, -1.240, -1.195, .074, .004), BAND);
  add(round2(x, r, -1.195, -.620, .080, .010), GOLD);
  // The brass shoulder.
  add(round2(x, r, -.650, -.560, .150, .020), GOLD);
  add(round2(x, r, -.560, -.470, .190 + .004 * cos(t * 34.), .016) * .8, GOLD);
  add(round2(x, r, -.475, -.430, .168, .012), GOLD);
  // The barrel, amber enamel, a little full in the middle, with three grooves.
  float full = .196 + .022 * (1. - pow((x - .02) / .50, 2.));
  float g = abs(x - .22 - .060 * clamp(floor((x - .22) / .060 + .5), -1., 1.));
  full -= .010 * smoothstep(.014, .006, g);
  add(smax((r - full) * .85, abs(x - .015) - .455, .035), AMBER_);
  // A brass ring, and the sleeve the cord comes out of.
  add(round2(x, r, .465, .560, .172, .022), GOLD);
  add(round2(x, r, .555, .610, .150, .014), GOLD);
  float sleeve = mix(.140, .118, smoothstep(.60, .92, x));
  add(max(r - sleeve, abs(x - .765) - .165) * .95, INK_);
  add(round2(x, r, .905, .945, .132, .012), GOLD);
  // The cord: threads that cross over and under.
  float a = t / (2. * PI) * 8., b = x / .118;
  float weave = .5 + .5 * sin(PI * (a + b)) * sin(PI * (a - b));
  add(max(r - .104 - .009 * weave, max(.93 - x, x - 1.90)) * .72, CORD);
}
#endif

void shapes(vec3 p) {
  vec3 q = p - O;
#if KIND < 3
  jack(q);
#else
  plug(q);
#endif
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return solid(vec3(0), 1., 0.);
#endif
  vec3 q = p - O;
  if (id == INK_) return enamel(hex(0x143536));
  if (id == DARK_) return solid(vec3(.006, .008, .008), .5, .02);
  if (id == BAND) return enamel(hex(0x10201F));
#if KIND < 3
  float l = length(q.xy - LAMP_AT);
  if (id == AMBER_) {
#if KIND == 2
    sees = SEES_GLASS;
    float k = smoothstep(.100, .0, length(q.xy - LAMP_AT - vec2(.004, -.006)));
    return Mat(KIND_SOLID, vec3(.08, .04, .01), .06, .045, mix(vec3(.80, .33, .018), vec3(2.3, 1.75, .70), k * k));
#else
    sees = SEES_GLASS;
    return Mat(KIND_SOLID, hex(0x7A3F08), .06, .050, hex(0x7A3F08) * .10);
#endif
  }
  Mat g = gold(p, n);
#if KIND == 2
  g.glow += vec3(1., .50, .055) * (.85 * exp(-max(l - .098, 0.) / .022) + .20 * exp(-max(l - .098, 0.) / .090));
#endif
  return g;
#else
  if (id == AMBER_) { sees = SEES_BRASS; return Mat(KIND_SOLID, hex(0xE8941F), .10, .050, hex(0xF27A1E) * .05); }
  if (id == CORD) {
    // Amber and cream threads, four of each, wound against one another.
    float t = atan(q.z, q.y), a = t / (2. * PI) * 8., b = q.x / .118;
    float over = sin(PI * (a + b)) * sin(PI * (a - b));
    vec3 c = over > 0. ? hex(0xE9932A) : hex(0xF3E7CF);
    c *= .55 + .45 * smoothstep(.0, .16, abs(over));
    float strand = fract((over > 0. ? a + b : a - b) * 3.);
    c *= .84 + .16 * smoothstep(.0, .3, min(strand, 1. - strand));
    sees = SEES_ENAMEL;
    return solid(c * .80, .6, .02);
  }
  return gold(p, n);
#endif
}

void camera() {
  vec3 at = O + vec3(FRAME.xy, 0.);
  look(at + vec3(0, 0, FAR), at, FAR / FRAME.z);
}
