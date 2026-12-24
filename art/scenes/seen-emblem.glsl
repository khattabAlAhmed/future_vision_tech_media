// seen-emblem (draft): the qamariya, the half moon window over a Sana'a door,
// set in a plaster wall. The sun stands behind it and throws its colours on
// the floor. The ring of five holds the V and its eye.
// A draft: it proves the Seen world in the studio. Its builder finishes it.

const vec3 BOX_MIN = vec3(-1.95, 1.05, -.62);
const vec3 BOX_MAX = vec3(1.95, 3.0, .16);
#define POOL vec4(-.5, .7, .9, 5.4)
// The lamp is the sun outside: it must come through the wall to be seen.
#define KEY_FROM vec3(-.62, 1.05, -1.25)
#define KEY_SOFT .016
#define POOL_GAIN 3.2
#define WINDOW_LIGHT
#define WALL_Z 0.
#define BEAM .036

#define TRACERY 0
#define BAND 1
#define PANE 10   // PANE + the colour's number

const vec2 CENTRE = vec2(0, 1.2);

float arch2(vec2 p) {
  vec2 q = p - CENTRE;
  return max(length(q) - 1.56, -q.y - .05);
}
bool wallHole(vec2 p) { return arch2(p) < 0.; }

// The openings in the plaster: negative inside a pane. `tone` is its colour.
float openings2(vec2 p, out int tone) {
  vec2 q = p - CENTRE;
  float r = length(q), a = atan(max(q.y, -.001), q.x), d = 9., e;
  tone = 0;
#define T(x, c) e = x; if (e < d) { d = e; tone = c; }
  {
    float w = PI / 5., k = clamp(floor(a / w), 0., 4.), m = (k + .5) * w;
    vec2 u = vec2(cos(m), sin(m));
    float s = .385;
    vec2 v = (vec2(dot(q, vec2(u.y, -u.x)), dot(q, u)) - vec2(0., 1.075)) / s;
    for (int i = 0; i < 4; i++) { T(vFacet2(v, i, .026) * s, i == 0 || i == 2 ? 2 : 3) }
    float above = aboveV2(v) + .05;
    T(max(ring2(v - EYE_RING, .56, .10), above) * s, 4)
    T(max(length(v - EYE_PUPIL) - .38, above) * s, 1)
  }
  {
    float w = PI / 5., k = clamp(round(a / w), 0., 5.), m = k * w;
    vec2 u = vec2(cos(m), sin(m)), v = vec2(dot(q, vec2(u.y, -u.x)), dot(q, u));
    T(triangle2(v, vec2(-.17, .795), vec2(.17, .795), vec2(0, 1.03)) + .004, 0)
    T(triangle2(v, vec2(-.13, 1.385), vec2(.13, 1.385), vec2(0, 1.12)) + .004, 0)
  }
  {
    float w = PI / 21., k = clamp(floor(a / w), 0., 20.), m = (k + .5) * w;
    T(max(abs(r - 1.465) - .036, abs(a - m) * r - .093), int(k) % 3 == 0 ? 1 : int(k) % 3 == 1 ? 2 : 4)
  }
  {
    float w = PI / 9., k = clamp(floor(a / w), 0., 8.), m = (k + .5) * w;
    vec2 u = vec2(cos(m), sin(m)), v = abs(vec2(dot(q, vec2(u.y, -u.x)), dot(q, u) - .57));
    float leaf = (v.y - .1751) * .1303 > v.x * .1751 ? length(v - vec2(0, .1751)) : length(v + vec2(.1303, 0)) - .2183;
    T(leaf, int(k) % 2 == 0 ? 0 : 4)
  }
  {
    float w = PI / 5., k = clamp(floor(a / w), 0., 4.), m = (k + .5) * w;
    T(max(max(r - .385, .155 - r), abs(a - m) * r - (w * .5 * r - .014)), int(k) % 2 == 0 ? 1 : 0)
    T(r - .125, 4)
  }
#undef T
  return max(d, .016 - q.y);
}

void shapes(vec3 p) {
  float arch = arch2(p.xy);
  int tone;
  float open = openings2(p.xy, tone);
  // The reveal of the wall, the plaster tracery, the band round the arch.
  add(extrude(abs(arch - .05) - .05, p.z + .25, .25, .0), TRACERY);
  add(extrude(max(arch - .02, -open), p.z + .16, .060, .010) * .8, TRACERY);
  add(extrude(abs(arch - .085) - .065, p.z, .045, .012), BAND);
  addGlass(extrude(max(arch - .02, open - .01), p.z + .17, .012, .0) * .8, PANE + tone);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id >= PANE) {
    vec3 c = glassTone(id - PANE);
    // Hand made glass is never even.
    float wave = .62 + .5 * noise2(p.xy * vec2(16., 7.) + float(id) * 7.) + .2 * noise2(p.xy * 46.);
#ifdef LIGHT
    return pane(c, .95 * wave);
#else
    return pane(c, 1.5 * wave);
#endif
  }
  if (id == BAND) return PLASTER_SMOOTH;
  return PLASTER;
}

void camera() { look(vec3(3.6, 1.95, 8.2), vec3(-.55, 1.12, .8), 2.05); }
