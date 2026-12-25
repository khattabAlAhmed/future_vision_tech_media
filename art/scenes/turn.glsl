// turn: the V, its brass ring and the amber eye, free in the air, seen from one
// step of a turn (spec 0023.1, AC-W4). The light never moves and the V is never
// mirrored, so each reading direction has a turn of its own. VARIANT 1 to 22
// goes round for English, 31 to 52 for Arabic. 100 more draws the same shapes
// in black: scripts/art/web-page.mjs reads the cut out edge from that one.

const vec3 C = vec3(0., 7., 0.);
const vec3 BOX_MIN = vec3(-1.3, 5.7, -.5);
const vec3 BOX_MAX = vec3(1.3, 8.3, .9);
#define POOL_GAIN 0.
#define KEY_FROM vec3(.90, .85, .55)
#define V_BODY 1
#define PIN 2
#define EYE 3
#define WORD 4
int vFacet;

void shapes(vec3 p) {
  vec3 v = p - C;
  int f;
  float d = foldedV(vec3(v.xy, v.z - .10), 1.35, .10, .008, .012, f);
  if (d < solidD) vFacet = f;
  add(d, V_BODY);
  add(extrude(eyeRing2(v.xy), v.z - .06, .06, .010), PIN);
  add((length(v - vec3(EYE_PUPIL, .24)) - EYE_PUPIL_R * 1.04), EYE);
}

Mat material(int id, vec3 p, vec3 n) {
#if VARIANT > 100
  return solid(vec3(0), 1., 0.);
#endif
  if (id == V_BODY) return solid(vFacet == 0 || vFacet == 2 ? TURQUOISE : TEAL * 1.45, .30, .025);
  if (id == PIN) return BRASS;
  vec3 v = p - C;
  float g = length(v.xy - EYE_LIGHT) - EYE_LIGHT_R;
  if (v.z > .24 && abs(g) < .012) return INK_ENAMEL;
  if (v.z > .24 && g < 0.) return PAPER_ENAMEL;
  return AMBER_ENAMEL;
}

void camera() {
  int v = VARIANT > 100 ? VARIANT - 100 : VARIANT;
  float s = v > 30 ? -1. : 1.;
  float t = float(v > 30 ? v - 31 : v - 1) / 21.;
  float yaw = s * t * radians(44.), pitch = t * radians(11.);
  vec3 at = C + vec3(0., 0., .05);
  look(at + 16. * vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)), at, 7.2);
}
