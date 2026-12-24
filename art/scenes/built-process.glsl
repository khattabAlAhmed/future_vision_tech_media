// built-process: the V of the Built emblem being put together, in six stages
// of one object. The camera, the light and the scale never change, so the
// pictures stand in a row as one thing growing. VARIANT is the stage:
//   1 the plan: the V drawn on a sheet of glass, standing on its foot
//   2 the brass frame goes up round it
//   3 the left half is in, held by its two pointers
//   4 the long plate of the right half
//   5 the last plate and the ring; the eye comes down on its wire
//   6 finished, and the plan is taken away
// Until stage 5 the eye waits on the foot. Hero part: the eye, amber.

const vec3 BOX_MIN = vec3(-1.56, 0., -.66);
const vec3 BOX_MAX = vec3(1.56, 2.46, .66);
#define POOL vec4(0., .1, .1, 3.6)
#define KEY_FROM vec3(.95, .80, .40)
#define RIM_FROM vec3(-1., .22, .55)
#ifdef LIGHT
#undef AO_SHADE
#define AO_SHADE .30
#undef POOL_SHADE
#define POOL_SHADE .50
#define SURROUND
#else
#undef RIM_COLOR
#define RIM_COLOR (vec3(.62, .95, 1.) * 1.9)
#endif

#define PLATE 0
#define BRONZE 2
#define EYE 3
#define GLINT 4
#define BASE 5
#define INLAY 6
#define RULE 7
#define CORE 8
#define SHEET 9
#define PLAN 10

#if VARIANT < 3
#define PLATES 0
#elif VARIANT == 3
#define PLATES 2
#elif VARIANT == 4
#define PLATES 3
#else
#define PLATES 4
#endif

const vec3 V_AT = vec3(0., 1.24, .0);  // the V's centre
const vec2 HALF = vec2(1.30, 1.04);    // the frame, to the middle of its bars
const float BACK = .22;                // how far the V goes back
const float PLAN_Z = -.30;             // where the drawing stands
int vFacet;
// The pieces' own exposure in the dark theme (art/pieces.mjs).
#define EXPOSED 1.

// The first plates of the V, by number, as foldedV() makes them.
float plates(vec3 q, out int facet) {
  vec3 k = vec3(1, 1, 1.25);
  vec3 lt = vec3(V_LEFT_TIP, .15) * k, lb = vec3(V_LEFT_BASE, .13) * k;
  vec3 pt = vec3(V_POINT, .30) * k, va = vec3(V_VALLEY, .11) * k;
  vec3 rt = vec3(V_RIGHT_TIP, .28) * k, rb = vec3(V_RIGHT_BASE, .16) * k;
  float best = 1e5;
  facet = 0;
  for (int i = 0; i < PLATES; i++) {
    float top = i == 0 ? vPlane(q, lt, lb, pt) : i == 1 ? vPlane(q, lt, pt, va)
              : i == 2 ? vPlane(q, va, pt, rt) : vPlane(q, pt, rb, rt);
    float d = max(chamferMax(vFacet2(q.xy, i, .0045), top, .013), -q.z - BACK);
    if (d < best) { best = d; facet = i; }
  }
  return best * .7;
}

// A pointer: a slider on a bar of the frame with a fine tip at a corner.
void pointer(vec3 q, vec2 from, vec2 to) {
  vec2 d = normalize(to - from);
  float len = length(to - from);
  vec3 v = vec3(dot(q.xy - from, d), dot(q.xy - from, vec2(-d.y, d.x)), q.z);
  add(box(v, vec3(.068, .056, .076), .010), BRONZE);
  float r = length(v.yz);
  add(cylinder(r, v.x - len * .5 + .06, .021, len * .5 - .06, .006), BRONZE);
  float cone = (r - .040 * clamp((len - .012 - v.x) / .16, 0., 1.)) * .95;
  add(max(max(cone, v.x - len + .012), len - .172 - v.x), BRONZE);
}

// The eye, with its centre at `at` and its highlight where the logo has it.
void eyeDisc(vec3 q, vec3 at) {
  vec2 e = q.xy - at.xy;
  float pupil = length(e) - EYE_PUPIL_R, glint = length(e - EYE_LIGHT + EYE_PUPIL) - EYE_LIGHT_R;
  float z = q.z - at.z;
  add(extrude(max(pupil, -glint + .012), z, .125, .022), EYE);
  add(extrude(max(pupil, glint), z, .140, .016), GLINT);
  add(extrude(abs(pupil - .004) - .012, z, .060, .006), BRONZE);
}

void shapes(vec3 p) {
  vec3 q = p - V_AT;
#if PLATES > 0
  if (!skip(box(q - vec3(0, -.02, .0), vec3(1.02, .84, .42), 0.))) {
    int f;
    float d = plates(q, f);
    if (d < solidD) vFacet = f;
    add(d, PLATE);
    float core = 1e5;
    for (int i = 0; i < PLATES; i++) core = min(core, vFacet2(q.xy, i, .0));
    add(max(core + .014, abs(q.z + .04) - .15) * .9, CORE);
#if VARIANT >= 5
    add(extrude(eyeRing2(q.xy), q.z - .02, .10, .012), BRONZE);
#endif
  }
#endif
#if VARIANT >= 5
  {
#if VARIANT == 5
    float up = .44;      // still on its way down
#else
    float up = 0.;
#endif
    vec3 at = vec3(EYE_PUPIL.x, EYE_PUPIL.y + up, .06);
    eyeDisc(q, at);
    float wire = length(vec2(q.x - at.x, q.z - .03));
    float low = at.y + .20, high = HALF.y;
    add(cylinder(wire, q.y - .5 * (low + high), .010, .5 * (high - low), .002), BRONZE);
    add(cylinder(wire, q.y - low - .02, .032, .030, .008), BRONZE);
    add(cylinder(wire, q.y - HALF.y + .085, .038, .045, .010), BRONZE);
  }
#else
  {
    // The eye waits in a small brass rest on the foot.
    vec3 at = vec3(.98, .382 - V_AT.y, .27);
    eyeDisc(q, at);
    vec3 k = q - at + vec3(0, .205, 0);
    add(max(box(k, vec3(.15, .055, .10), .012), EYE_PUPIL_R + .012 - length(q.xy - at.xy)), BRONZE);
  }
#endif
#if VARIANT < 6
  // The plan: the V's lines on a sheet of glass, in two brass clips.
  {
    vec3 g = q - vec3(0, .0, PLAN_Z);
    addGlass(extrude(rect2(g.xy, vec2(1.22, 1.00) - .04) - .04, g.z, .022, .008), SHEET);
    if (!skip(box(g, vec3(1.20, .98, .06), 0.))) {
      float line = 1e5;
      for (int i = 0; i < 4; i++) line = min(line, abs(vFacet2(g.xy, i, .0)));
      line = min(line, abs(length(g.xy - EYE_PUPIL) - EYE_PUPIL_R));
      line = min(line, max(abs(length(g.xy - EYE_RING) - EYE_RING_R), aboveV2(g.xy)));
      add(extrude(line - .0125, g.z - .024, .010, .003), PLAN);
      // A fine border, as on any drawing.
      add(extrude(abs(rect2(g.xy, vec2(1.14, .92))) - .006, g.z - .023, .006, .002), PLAN);
    }
    vec3 c = vec3(abs(q.x) - .86, q.y + 1.02, g.z);
    add(box(c, vec3(.115, .10, .075), .012), BRONZE);
    add(cylinder(length(c.xy - vec2(0, .035)), c.z - .075, .030, .014, .005), BRONZE);
  }
#endif
#if VARIANT >= 2
  // The frame: four square bars, corner blocks and their screws.
  {
    vec2 a = abs(q.xy);
    add(box(vec3(abs(rect2(q.xy, HALF)), 0., q.z), vec3(.044, 1., .054), .010), RULE);
    vec3 c = vec3(a - HALF, q.z);
    add(box(c, vec3(.082, .082, .074), .012), BRONZE);
    add(cylinder(length(c.xy), abs(c.z) - .080, .038, .014, .006), BRONZE);
  }
#endif
#if VARIANT >= 3
  if (!skip(box(q, vec3(1.42, .86, .12), 0.))) {
    pointer(q, vec2(-HALF.x, V_LEFT_TIP.y), V_LEFT_TIP);
    pointer(q, vec2(-HALF.x, V_LEFT_BASE.y), V_LEFT_BASE);
#if VARIANT >= 4
    pointer(q, vec2(HALF.x, V_RIGHT_TIP.y), V_RIGHT_TIP);
#endif
#if VARIANT >= 5
    pointer(q, vec2(HALF.x, V_RIGHT_BASE.y), V_RIGHT_BASE);
#endif
  }
#endif
  // The foot, and the cradle for the V's point.
  {
    vec3 b = p - vec3(0, .062, 0);
    add(box(b, vec3(1.50, .078, .46), .016), BASE);
    add(box(b - vec3(0, .080, 0), vec3(1.40, .022, .36), .008), BASE);
    add(box(vec3(abs(b.x), b.y, abs(b.z)) - vec3(.72, .082, .41), vec3(.74, .004, .009), .002), INLAY);
    vec3 k = p - vec3(V_AT.x + V_POINT.x, .24, .0);
    float slope = abs(k.x) * .70 + k.y * .714 - .165;
    float side = max(max(slope, abs(k.x) - .27), -k.y - .235);
    add(extrude(side, k.z, .21, .014), BASE);
    add(extrude(abs(side + .040) - .008, abs(k.z) - .21, .006, .002), BRONZE);
  }
}

Mat material(int id, vec3 p, vec3 n) {
  vec3 q = p - V_AT;
  if (id == PLATE) {
    bool light = vFacet == 0 || vFacet == 2;
    if (n.z < .15) return solid(mix(TEAL, TURQUOISE, .25), .45, .01);
    return solid(light ? TURQUOISE * .66 : TEAL * 1.40, .32, .016);
  }
  if (id == CORE) return INK_METAL;
  if (id == EYE) return AMBER_ENAMEL;
  if (id == GLINT) return PAPER_ENAMEL;
  if (id == INLAY) return TURQUOISE_ENAMEL;
  if (id == BASE) return INK_ENAMEL;
  if (id == SHEET) {
    if (abs(n.z) < .5) return solid(TURQUOISE * .62, .5, .02);
#ifdef LIGHT
    return glass(vec3(.80, .95, .95));
#else
    // Clear, with a soft sheen of its own: a true mirror here would show the
    // room's horizon as a hard line across the plan.
    float sheen = smoothstep(1.5, .1, length(vec2(q.x + .75, q.y - .95)));
    return Mat(KIND_PANE, vec3(.70, .93, .94), .1, .04, GROUND / EXPOSED + TEAL * (.04 + .24 * sheen));
#endif
  }
  if (id == PLAN) {
#ifdef LIGHT
    return solid(TEAL * 1.1, .5, .01);
#else
    return glowing(TURQUOISE, .30);
#endif
  }
#ifdef LIGHT
  // As in the emblem: a deeper brass, or it turns to cream among the white.
  return metal(hex(0xD9963F), .20);
#else
  return warmBrass(hex(0xF1B360), .20, .16, p, n);
#endif
}

#ifdef SURROUND
// A dark screen round the lower half, out of sight, for the brass to mirror.
float surround(vec3 d) { return mix(.16, 1.25, smoothstep(-.08, .30, d.y + .06 * d.x)); }
#endif

void camera() { look(vec3(1.95, 1.02, 6.3), vec3(.03, 1.13, .0), 2.10); }
