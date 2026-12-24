// identity: a round plaster window being put together on a table: a rosette of
// long glass petals round the eye, with the V across it. Four petals are not
// in yet: three lie sorted beside it and one is on its way. Seen from above.
// Hero part: the V.

const vec3 BOX_MIN = vec3(-1.95, 0., -1.35);
const vec3 BOX_MAX = vec3(1.98, .56, 1.35);
#define POOL vec4(0, 0., 0., 2.5)
#define POOL_GAIN .5
#define KEY_FROM vec3(1., 1.05, .10)
#define KEY_SOFT .05

#define TRACERY 0
#define RIM 1
#define LOOSE 10   // + tone
#define SET 20     // + tone
#define FACET 30   // + facet
#define PUPIL 40

const vec2 C = vec2(-.62, 0.);
const float R = 1.24;
const float S = .62;                    // the V's size
const vec2 V_AT = vec2(.0874, -.0801);  // puts the eye at the window's centre
const float STEP = PI / 8.;             // sixteen petals, leaf and wedge in turn

vec2 polar(vec2 q, float a) { return vec2(q.x * cos(a) + q.y * sin(a), -q.x * sin(a) + q.y * cos(a)); }
// One petal, x running outward: a long leaf with two points, or a shorter
// wedge that opens toward the rim.
float petal2(vec2 l, bool leaf) {
  if (leaf) {
    const float L = .305, W = .158, A = (L * L + W * W) / (2. * W);
    return length(vec2(l.x - .755, abs(l.y) + A - W)) - A;
  }
  return max(triangle2(l, vec2(.50, 0), vec2(1.12, -.248), vec2(1.12, .248)), length(l) - 1.035);
}
int tone(int k) { return k % 2 == 0 ? 0 : k % 4 == 1 ? 2 : 1; }
// The nearest petal: always one leaf and one wedge are asked, so no step ever
// jumps past a neighbour. `l` is the place inside it, `i` its number.
float rosette2(vec2 q, out vec2 l, out int i) {
  float a = atan(q.y, q.x) / STEP;
  float even = 2. * round(a * .5), odd = 2. * round((a - 1.) * .5) + 1.;
  vec2 le = polar(q, even * STEP), lo = polar(q, odd * STEP);
  float de = petal2(le, true), do_ = petal2(lo, false);
  l = de < do_ ? le : lo;
  i = int((de < do_ ? even : odd) + 32.) % 16;
  return min(de, do_);
}
float vOutline2(vec2 v) {
  return min(min(vFacet2(v, 0, 0.), vFacet2(v, 1, 0.)), min(vFacet2(v, 2, 0.), vFacet2(v, 3, 0.)));
}

// The petals still to come. `l` is the place inside the nearest one.
float loose2(vec2 q, out vec2 l, out int t) {
  float best = 1e3;
  for (int i = 0; i < 4; i++) {
    vec2 at = i == 0 ? vec2(.94, .60) : i == 1 ? vec2(1.35, .62) : i == 2 ? vec2(1.70, .54) : vec2(1.16, -.38);
    vec2 k = polar(q - at, i == 3 ? -.62 : i == 2 ? -PI / 2. : PI / 2.) + vec2(.78, 0);
    float d = petal2(k, i == 0 || i == 3);
    if (d < best) { best = d; l = k; t = i == 1 ? 2 : i == 2 ? 1 : 0; }
  }
  return best;
}

void shapes(vec3 p) {
  vec2 q = vec2(p.x, -p.z) - C;
  float r = length(q), skin = (noise2(p.xz * 9.) - .5) * .008;
  if (r < R + .06) {
    vec2 l; int i;
    float petal = rosette2(q, l, i);
    vec2 v = (q - V_AT) / S;
    float hole = max(petal, .010 - vOutline2(v) * S);
    // The iris: rays of amber glass between the pupil and its ring.
    vec2 e = v - EYE_PUPIL;
    float ea = atan(e.y, e.x) + PI / 18., es = PI / 9.;
    vec2 el = polar(e, es * round(ea / es) - PI / 18.);
    float ray = max(max(abs(el.y) - .150 * el.x, abs(el.x - .40) - .145), aboveV2(v) + .05) * S;
    float ring = eyeRing2(v) * S;
    // The plaster plate, with a hole for each petal, cut on a slant.
    float plate = max(r - 1.07, p.y - .20 - skin);
    float cut = min(hole - max(p.y - .10, 0.) * .22, ray + .008 - max(p.y - .13, 0.) * .4);
    add(max(plate, -cut) * .8, TRACERY);
    addGlass(extrude(ray, p.y - .14, .035, .0), SET + 1);
    if (i < 12) addGlass(extrude(hole - .006, p.y - .14, .040, .014) * .9, SET + tone(i));
    // The rim: one lobe of plaster for each petal, and a bead inside them.
    vec2 near = polar(q, STEP * round(atan(q.y, q.x) / STEP));
    float lobes = max(length(near - vec2(1.02, 0)) - .24, 1.04 - r);
    float rim = min(extrude(lobes, p.y - .12, .13, .03), extrude(abs(r - 1.085) - .035, p.y - .15, .14, .02)) + skin * .5;
    add(rim * .8, RIM);
    // The V, thick folded glass on the plate, with its eye.
    int facet;
    vec3 w = vec3(v, (p.y - .20) / S);
    float d = foldedV(w, .62, .1, .012, .02, facet) * S;
    add(d, FACET + facet);
    add(extrude(eyePupil2(v) * S, p.y - .22, .045, .02), PUPIL);
    add(extrude(ring, p.y - .22, .035, .012), RIM);
  } else add(r - R - .03, RIM);

  if (p.x > .5) {
    vec2 l; int t;
    float d = loose2(vec2(p.x, -p.z), l, t);
    addGlass(extrude(d, p.y - .06, .055, .018), LOOSE + t);
  }
}

// Glass that holds light: deeper toward its edge, brightest on the side away
// from the lamp, a few bubbles, and the lamp itself on its skin.
Mat stained(vec3 c, float shine, float edge, float far, vec3 p, vec3 n) {
  vec3 v = normalize(p - camPos);
  float bubble = smoothstep(.90, .97, noise2(p.xz * 34.)) * .18;
  vec3 body = pow(c, vec3(mix(1.95, 1.05, edge) - .25 * far));
  vec3 skin = normalize(n + .10 * vec3(noise2(p.xz * 7.) - .5, 0, noise2(p.zx * 7. + 3.) - .5));
  vec3 glow = body * shine * (mix(.62, 1., edge) + .38 * far + bubble) * (.62 + .42 * abs(n.y))
            + lamps(reflect(v, skin)) * fresnel(-dot(v, skin), .05);
  return Mat(KIND_PANE, c, .1, .04, glow);
}
Mat material(int id, vec3 p, vec3 n) {
#ifdef LIGHT
  float k = .95;
#else
  float k = .96;
#endif
  vec2 q = vec2(p.x, -p.z);
  if (id == PUPIL) return stained(glassTone(5), 1.1 * k, 1., 0., p, n);
  if (id >= FACET) {
    vec2 v = (q - C - V_AT) / S;
    float edge = clamp(-vFacet2(v, id - FACET, .0) / .11, 0., 1.);
    vec3 c = id == FACET || id == FACET + 2 ? glassTone(2) : glassTone(3);
    return stained(c, k * (.92 + .6 * n.x), edge, clamp((p.y - .22) * 6., 0., .8), p, n);
  }
  if (id >= LOOSE) {
    vec2 l, from; int t;
    float d;
    if (id >= SET) {
      vec2 o = q - C;
      d = rosette2(o, l, t);
      float a = float(t) * STEP;
      from = o - .78 * vec2(cos(a), sin(a));
      if (aboveV2((o - V_AT) / S) < 0. && length(o) < .42) { d = -.06; from = vec2(0); }
    } else {
      d = loose2(q, l, t);
      from = q.y < .1 ? polar(l - vec2(.78, 0), .62) : vec2(-l.y, l.x - .78);
    }
    vec2 away = normalize(-vec2(keyDir.x, -keyDir.z));
    float far = clamp(dot(from, away) / .24, -1., 1.) * .5 + .5;
    return stained(glassTone(id % 10), k, smoothstep(-.01, .12, -d), far, p, n);
  }
  return solid(hex(0xF4F0E8) * (1. - .06 * noise2(p.xz * 13.) - .05 * noise2(p.xz * 3.)), .8, 0.);
}

void camera() { look(vec3(.7, 7.9, 3.9), vec3(0., .05, .03), 2.6); }
