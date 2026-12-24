// empty: a plinth with nothing on it yet, in its own pool of light. A place
// shaped like the logo's V is cut into its top, ready for what comes. Hero
// part: that empty place, lined with amber.

const vec3 BOX_MIN = vec3(-1.30, 0., -1.05);
const vec3 BOX_MAX = vec3(1.30, 1.66, 1.05);
#define POOL vec4(0, 0., 0, 3.8)
#define KEY_FROM vec3(.55, 1.25, .35)

#define STONE 1
#define TOP_ 2
#define BRASS_ 3
#define SLOT 4
#define LINE 5

const float TOP = 1.36;
const float SIZE = .74;

float cutBox2(vec2 p, vec2 h, float c) {
  vec2 a = abs(p) - h;
  return max(max(a.x, a.y), (a.x + a.y + c) * .7071);
}

void shapes(vec3 p) {
  // Two steps, a body, a top.
  add(extrude(cutBox2(p.xz, vec2(1.22, .98), .20), p.y - .05, .065, .016), STONE);
  add(extrude(cutBox2(p.xz, vec2(1.08, .84), .18), p.y - .17, .070, .016), STONE);
  float body = cutBox2(p.xz, vec2(.90, .68), .15);
  add(extrude(body, p.y - .68, .52, .014), STONE);
  add(extrude(body - .012, abs(p.y - .68) - .40, .012, .004), BRASS_);
  // The top, with the V and its eye cut into it.
  vec2 v = vec2(p.x + .0, -p.z - .01) / SIZE;
  float place = min(vFacet2(v, 0, .0), min(vFacet2(v, 1, .0), min(vFacet2(v, 2, .0), vFacet2(v, 3, .0))));
  // A little wider than the facets, so the four run together.
  place -= .012;
  place = min(place, length(v - EYE_PUPIL) - EYE_PUPIL_R) * SIZE;
  float slab = extrude(cutBox2(p.xz, vec2(1.06, .84), .18), p.y - (TOP - .09), .09, .018);
  add(max(slab, -max(place, TOP - .075 - p.y)), TOP_);
  add(extrude(abs(place - .012) - .012, p.y - TOP, .010, .004), BRASS_);
  add(max(place + .004, abs(p.y - TOP + .10) - .03), SLOT);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == BRASS_) return warmBrass(hex(0xF1B360), .20, .16, p, n);
  if (id == SLOT) {
#ifdef LIGHT
    return glowing(vec3(1., .42, .08), .55);
#else
    return glowing(vec3(1., .42, .08), .60);
#endif
  }
  if (id == TOP_) {
    // The pool of light: bright round the empty place, dim at the corners.
    float r = length(p.xz * vec2(1., 1.2));
    return solid(mix(TEAL * .62, mix(mix(TEAL, TURQUOISE, .22), PAPER, .10) * 1.1, 1. - smoothstep(.30, 1.10, r)), .34, .03);
  }
  return INK_ENAMEL;
}

void camera() { look(vec3(1.9, 5.2, 8.2), vec3(.0, .60, .0), 3.22); }
