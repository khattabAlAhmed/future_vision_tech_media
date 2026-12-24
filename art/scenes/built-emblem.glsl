// built-emblem: the V as a monument, being measured. Four thick plates cut to
// the logo's own corners stand in a brass measuring frame: a pointer on each
// side touches a corner, and the eye hangs from the top bar like a surveyor's
// plumb bob. Under it, the drawing grid is cut into the floor. Hero part: the V.

const vec3 BOX_MIN = vec3(-1.56, 0., -.66);
const vec3 BOX_MAX = vec3(1.56, 2.46, .66);
#define POOL vec4(0., .1, .25, 5.0)
#define KEY_FROM vec3(.95, .80, .40)
#define RIM_FROM vec3(-1., .22, .55)
#define POOL_GAIN 1.7
#define FLOOR_CUT
#ifdef LIGHT
#undef AO_SHADE
#define AO_SHADE .30
#undef POOL_SHADE
#define POOL_SHADE .50
#define SURROUND
#else
// A cool lamp from the right finds the V's far side.
#undef RIM_COLOR
#define RIM_COLOR (vec3(.62, .95, 1.) * 1.9)
#endif

#define PLATE 0
#define SEAM 1
#define BRONZE 2
#define EYE 3
#define GLINT 4
#define BASE 5
#define INLAY 6
#define RULE 7
#define CORE 8

const vec3 V_AT = vec3(0., 1.24, .0);  // the V's centre
const vec2 HALF = vec2(1.30, 1.04);    // the frame, to the middle of its bars
const float BACK = .22;                // how far the V goes back
int vFacet;

// The drawing grid: fine lines, and a stronger one every fourth.
float floorCut(vec2 p) {
  vec2 a = abs(fract(p / .31 + .5) - .5) * .31, b = abs(fract(p / 1.24 + .5) - .5) * 1.24;
  float fine = 1. - smoothstep(.0045, .0075, min(a.x, a.y));
  float strong = 1. - smoothstep(.010, .014, min(b.x, b.y));
#ifdef LIGHT
  return 1. - .22 * fine - .26 * strong;
#else
  return 1. + 1.5 * fine + 2.2 * strong;
#endif
}

// A pointer: a slider on a bar of the frame with a fine tip at a corner.
void pointer(vec3 q, vec2 from, vec2 to) {
  vec2 d = normalize(to - from);
  float len = length(to - from);
  vec3 v = vec3(dot(q.xy - from, d), dot(q.xy - from, vec2(-d.y, d.x)), q.z);
  add(box(v, vec3(.064, .052, .074), .010), BRONZE);
  float r = length(v.yz);
  add(cylinder(r, v.x - len * .5 + .06, .017, len * .5 - .06, .006), BRONZE);
  // The tip: a slim cone that ends just before the corner.
  float cone = (r - .034 * clamp((len - .012 - v.x) / .16, 0., 1.)) * .95;
  add(max(max(cone, v.x - len + .012), len - .172 - v.x), BRONZE);
  add(cylinder(length(v.xy), v.z - .085, .026, .016, .006), BRONZE);
}

void shapes(vec3 p) {
  vec3 q = p - V_AT;
  // The V: four plates on a dark core, with a fine seam between them.
  if (!skip(box(q - vec3(0, -.02, .0), vec3(1.02, .84, .42), 0.))) {
    int f;
    float d = foldedV(q, 1.25, BACK, .0045, .013, f);
    if (d < solidD) vFacet = f;
    add(d, PLATE);
    float core = 1e5;
    for (int i = 0; i < 4; i++) core = min(core, vFacet2(q.xy, i, .0));
    add(max(core + .014, abs(q.z + .04) - .15) * .9, CORE);
    // The eye's ring.
    add(extrude(eyeRing2(q.xy), q.z - .02, .10, .012), BRONZE);
  }
  // The eye, hung on a wire.
  {
    vec2 e = q.xy - EYE_PUPIL;
    float pupil = length(e) - EYE_PUPIL_R, glint = length(q.xy - EYE_LIGHT) - EYE_LIGHT_R;
    float z = q.z - .06;
    add(extrude(max(pupil, -glint + .012), z, .125, .022), EYE);
    add(extrude(max(pupil, glint), z, .140, .016), GLINT);
    add(extrude(abs(pupil - .004) - .010, z, .060, .006), BRONZE);
    float wire = length(vec2(e.x, q.z - .03));
    add(cylinder(wire, q.y - .68, .0085, .39, .002), BRONZE);
    add(cylinder(wire, q.y - EYE_PUPIL.y - .222, .030, .030, .008), BRONZE);
    add(cylinder(wire, q.y - HALF.y + .085, .036, .045, .010), BRONZE);
  }
  // The frame: four square bars, corner blocks and their screws.
  {
    vec2 a = abs(q.xy);
    float bar = max(abs(rect2(q.xy, HALF)) - .034, 0.);
    add(box(vec3(abs(rect2(q.xy, HALF)), 0., q.z), vec3(.040, 1., .052), .010), RULE);
    vec3 c = vec3(a - HALF, q.z);
    add(box(c, vec3(.076, .076, .070), .012), BRONZE);
    add(cylinder(length(c.xy), abs(c.z) - .076, .036, .014, .006), BRONZE);
  }
  if (!skip(box(q, vec3(1.42, .86, .12), 0.))) {
    pointer(q, vec2(-HALF.x, V_LEFT_TIP.y), V_LEFT_TIP);
    pointer(q, vec2(HALF.x, V_RIGHT_TIP.y), V_RIGHT_TIP);
    pointer(q, vec2(HALF.x, V_RIGHT_BASE.y), V_RIGHT_BASE);
    pointer(q, vec2(-HALF.x, V_LEFT_BASE.y), V_LEFT_BASE);
  }
  // The foot the frame and the V's point stand on.
  {
    vec3 b = p - vec3(0, .062, 0);
    add(box(b, vec3(1.50, .078, .46), .016), BASE);
    add(box(b - vec3(0, .080, 0), vec3(1.40, .022, .36), .008), BASE);
    add(box(vec3(abs(b.x), b.y, abs(b.z)) - vec3(.72, .082, .41), vec3(.74, .004, .007), .002), INLAY);
    // The cradle under the V's point.
    vec3 k = p - vec3(V_AT.x + V_POINT.x, .24, .0);
    float slope = abs(k.x) * .70 + k.y * .714 - .165;
    float side = max(max(slope, abs(k.x) - .27), -k.y - .235);
    add(extrude(side, k.z, .21, .014), BASE);
    // A brass line let into its two faces.
    add(extrude(abs(side + .040) - .007, abs(k.z) - .21, .006, .002), BRONZE);
  }
}

Mat material(int id, vec3 p, vec3 n) {
  vec3 q = p - V_AT;
  if (id == PLATE) {
    bool light = vFacet == 0 || vFacet == 2;
    vec3 c = light ? TURQUOISE * .66 : TEAL * 1.40;
    if (n.z < .15) {
      // The sides show how it was cut: one pass of the tool over another.
      float pass = abs(fract(q.z / .060) - .5);
      return solid(mix(TEAL, TURQUOISE, .25) * (pass > .42 ? .45 : 1.1), .45, .01);
    }
    // The faces are milled: hair fine lines that follow each plate.
    vec2 along = vFacet == 0 ? V_LEFT_TIP - V_POINT : vFacet == 1 ? V_LEFT_TIP - V_POINT
               : vFacet == 2 ? V_RIGHT_TIP - V_POINT : V_RIGHT_TIP - V_POINT;
    along = normalize(along);
    float line = abs(fract((q.x * along.y - q.y * along.x) / .026) - .5);
    return solid(c * (1. - .13 * smoothstep(.36, .5, line)), .32, .016);
  }
  if (id == CORE) return INK_METAL;
  if (id == EYE) return AMBER_ENAMEL;
  if (id == GLINT) return PAPER_ENAMEL;
  if (id == INLAY) return TURQUOISE_ENAMEL;
  if (id == BASE) return INK_ENAMEL;
  if (id == RULE && n.z > .9) {
    // Measuring marks: every bar is a rule.
    vec2 a = abs(q.xy);
    bool flat_ = a.y > HALF.y - .06;
    float s = flat_ ? q.x : q.y, side = flat_ ? a.y - HALF.y : a.x - HALF.x;
    if (abs(side) > .026) return BRASS;
    float tick = abs(fract(s / .04 + .5) - .5) * .04;
    float len = abs(fract(s / .2 + .5) - .5) < .11 ? .036 : .018;
    if (tick < .0045 && side < -.022 + len && side > -.022) return solid(PAPER * .8, .5, .02);
    return solid(hex(0x1B3D3D) * .8, .4, .04);
  }
#ifdef LIGHT
  // A deeper brass, or its flat faces turn to cream among so much white.
  return metal(hex(0xD9963F), .20);
#else
  return BRASS;
#endif
}

#ifdef SURROUND
// A white room gives metal nothing to show itself by. A dark screen stands
// round the lower half, out of sight, and the metal mirrors where it ends.
float surround(vec3 d) { return mix(.16, 1.25, smoothstep(-.08, .30, d.y + .06 * d.x)); }
#endif

#ifdef MOVING
// A pair of long lamps that only the edges can catch.
vec3 gleam(vec3 d) {
  float a = smoothstep(.085, .0, abs(dot(d, onScreen(vec3(.45, .80, -.40))) - .47));
  float b = smoothstep(.060, .0, abs(dot(d, onScreen(vec3(-.80, .45, -.30))) - .38));
  return vec3(1.5, 1.38, 1.18) * a + vec3(.95, 1.35, 1.4) * b;
}
#endif

void camera() { look(vec3(1.95, 1.02, 6.3), vec3(.03, 1.10, .0), 2.10); }
