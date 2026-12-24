// error: the logo's V on its foot, whole but for one part. Its long right
// plate is glass, and the glass is cracked: a chip is out of its edge and
// lies on the floor. The eye is still lit. Hero part: the crack.

const vec3 BOX_MIN = vec3(-1.10, 0., -.60);
const vec3 BOX_MAX = vec3(1.72, 2.20, 1.10);
#define POOL vec4(.05, 0., .1, 4.0)
#define KEY_FROM vec3(.85, .95, .50)

#define PLATE 0
#define CORE 1
#define BRASS_ 2
#define EYE 3
#define GLINT 4
#define BASE 5
#define SHARD 6
#define CLEAN 7

const vec3 V_AT = vec3(0., 1.16, 0.);
const vec2 CRACK = vec2(.20, -.20);      // the middle of the crack
const float THICK = .15;
int vFacet;

// Negative on the root's side of the crack, positive on the tip's.
float crack2(vec2 p) {
  vec2 u = normalize(V_RIGHT_TIP - V_VALLEY);
  vec2 k = p - CRACK;
  float s = dot(k, u), t = dot(k, vec2(-u.y, u.x));
  float zig = .050 * (abs(fract(t * 3.1 + .20) - .5) * 4. - 1.) + .020 * (abs(fract(t * 9.3) - .5) * 4. - 1.);
  return (s - zig + t * .22) * .72;
}
// The chip that broke out of the top edge, over the crack.
float chip2(vec2 p) {
  return triangle2(p, vec2(.10, -.10), vec2(.40, .18), vec2(.265, -.075));
}

void shapes(vec3 p) {
  vec3 q = p - V_AT;
  if (!skip(box(q - vec3(0, -.02, .04), vec3(1.06, .86, .46), 0.))) {
    // The three sound plates, as in the emblem.
    vec3 k = vec3(1, 1, 1.05);
    vec3 lt = vec3(V_LEFT_TIP, .15) * k, lb = vec3(V_LEFT_BASE, .13) * k;
    vec3 pt = vec3(V_POINT, .30) * k, va = vec3(V_VALLEY, .11) * k;
    vec3 rt = vec3(V_RIGHT_TIP, .28) * k, rb = vec3(V_RIGHT_BASE, .16) * k;
    for (int i = 0; i < 4; i++) {
      if (i == 2) continue;
      float top = i == 0 ? vPlane(q, lt, lb, pt) : i == 1 ? vPlane(q, lt, pt, va) : vPlane(q, pt, rb, rt);
      float d = max(chamferMax(vFacet2(q.xy, i, .006), top, .013), -q.z - .20) * .7;
      if (d < solidD) vFacet = i;
      add(d, PLATE);
    }
    // The glass plate in two halves, the tip slipped a little.
    // Its face slopes like the logo's own, so the V stays one body.
    float facet = vFacet2(q.xy, 2, .010), face = vPlane(q, va, pt, rt);
    float root = max(max(facet, crack2(q.xy) + .008), -chip2(q.xy) + .004);
    vec3 m = q - vec3(CRACK, 0.) - vec3(.030, .018, .0);
    m.xy *= rot(-.022);
    m += vec3(CRACK, 0.);
    float tip = max(max(vFacet2(m.xy, 2, .010), .008 - crack2(m.xy)), -chip2(m.xy) + .004);
    addGlass(max(chamferMax(root, face, .012), -q.z - THICK) * .7, CLEAN);
    addGlass(max(chamferMax(tip, face, .012), -q.z - THICK) * .7, CLEAN);
    add(extrude(eyeRing2(q.xy), q.z - .02, .09, .012), BRASS_);
    // The eye, on a brass stem from the V's valley.
    float pupil = length(q.xy - EYE_PUPIL) - EYE_PUPIL_R, glint = length(q.xy - EYE_LIGHT) - EYE_LIGHT_R;
    float z = q.z - .06;
    add(extrude(max(pupil, -glint + .012), z, .125, .022), EYE);
    add(extrude(max(pupil, glint), z, .140, .016), GLINT);
    add(extrude(abs(pupil - .004) - .010, z, .060, .006), BRASS_);
    add(cylinder(length(vec2(q.x - EYE_PUPIL.x, q.z - .02)), q.y + .20, .020, .20, .004), BRASS_);
  }
  // The foot.
  add(box(p - vec3(-.05, .07, 0), vec3(.86, .085, .44), .018), BASE);
  add(extrude(abs(rect2(p.xz - vec2(-.05, 0), vec2(.76, .34))) - .008, p.y - .155, .006, .002), BRASS_);
  vec3 c = p - vec3(V_POINT.x, .30, .0);
  float side = max(max(abs(c.x) * .70 + c.y * .714 - .16, abs(c.x) - .27), -c.y - .20);
  add(extrude(side, c.z, .22, .014), BASE);
  // The chip on the floor beside the foot, clear of it, and two splinters.
  vec3 f = p - vec3(1.34, .055, .30);
  f.xz = rot(.5) * f.xz * .72;
  addGlass(extrude(chip2(f.xz * vec2(1, -1) + vec2(.25, .0)), f.y, .055, .010) * .7, SHARD);
  vec3 g = p - vec3(1.12, .03, .74);
  addGlass(extrude(triangle2(g.xz, vec2(-.09, .0), vec2(.05, .05), vec2(.03, -.07)), g.y, .03, .006) * .8, SHARD);
  g = p - vec3(1.50, .03, .66);
  addGlass(extrude(triangle2(g.xz, vec2(-.06, .03), vec2(.07, .04), vec2(.0, -.06)), g.y, .03, .006) * .8, SHARD);
}

// Hair cracks that run off the break. Each one wavers a little, and thins and
// fades to nothing. Answers how strong the line is here.
float hair(vec2 p, vec2 a, vec2 b, float seed) {
  vec2 d = b - a, u = normalize(d);
  float s = dot(p - a, u) / length(d), t = dot(p - a, vec2(-u.y, u.x));
  if (s < 0. || s > 1.) return 0.;
  t += (.016 * sin(s * 9. + seed) + .007 * sin(s * 23. + seed * 2.)) * s * (1.2 - s);
  return (1. - .85 * s) * (1. - smoothstep(.4, 1., abs(t) / mix(.0058, .0022, s)));
}
float hairs(vec2 p) {
  return max(hair(p, vec2(.18, -.17), vec2(-.08, -.42), 1.), max(hair(p, vec2(.17, -.27), vec2(.00, -.54), 4.), hair(p, vec2(.30, -.10), vec2(.66, .34), 2.)));
}

Mat material(int id, vec3 p, vec3 n) {
  vec3 q = p - V_AT;
  if (id == CLEAN || id == SHARD) {
    float flat_ = id == CLEAN ? abs(n.z) + .10 : abs(n.y);
    // Broken and cut edges are bright; the faces are clear.
    if (flat_ < .55) {
      bool broken = id == SHARD || min(abs(crack2(q.xy)), abs(chip2(q.xy))) < .045;
      if (broken) {
        // Bright where the break meets the air, clear and deeper further in.
        float in_ = id == SHARD ? .115 - p.y : vPlane(q, vec3(V_VALLEY, .1155), vec3(V_POINT, .315), vec3(V_RIGHT_TIP, .294)) * -1.;
        float rim = 1. - smoothstep(.008, .040, in_);
        return glowing(mix(TURQUOISE * .55, mix(TURQUOISE, PAPER, .75), rim), .12 + .5 * rim);
      }
      return solid(TURQUOISE * .80, .4, .02);
    }
    float line = id == CLEAN ? hairs(q.xy) : 0.;
    if (line > .02) return glowing(mix(TURQUOISE, PAPER, .75) * line, .55);
#ifdef LIGHT
    return Mat(KIND_GLASS, vec3(.40, .80, .84), 0., .04, TURQUOISE * .10);
#else
    return Mat(KIND_GLASS, vec3(.30, .74, .78), 0., .04, TURQUOISE * .20);
#endif
  }
  if (id == PLATE) {
    if (n.z < .15) return solid(mix(TEAL, TURQUOISE, .25), .45, .01);
    return solid(vFacet == 0 ? TURQUOISE * .66 : TEAL * 1.40, .32, .016);
  }
  if (id == EYE) return AMBER_ENAMEL;
  if (id == GLINT) return PAPER_ENAMEL;
  if (id == BASE) return INK_ENAMEL;
  return warmBrass(hex(0xF1B360), .20, .16, p, n);
}

void camera() { look(vec3(1.25, 1.75, 6.4), vec3(.30, 1.02, .05), 2.36); }

#ifdef DARK
// Less of the room's grey on faces that look at the viewer, so glass stays clear.
#define SURROUND
float surround(vec3 d) { return mix(1., .30, smoothstep(.45, .85, d.z)); }
#endif
