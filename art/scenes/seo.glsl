// seo: a field of cards, all the same, standing in the dark. A big magnifying
// glass on a post gathers the light and throws it on one of them, so that is
// the one you find. Every card is one size and stands where it stood: the
// scene shows being seen, never a rank. Hero part: the lit card.

const vec3 BOX_MIN = vec3(-1.85, 0., -2.20);
const vec3 BOX_MAX = vec3(2.10, 2.40, 1.50);
#define POOL vec4(0, 0., 0, 3.6)
#ifdef LIGHT
#define BEAM .62
#else
#define BEAM .40
#endif
#define BEAM_DUST
#define BEAM_MIN vec3(-.75, .15, -1.25)
#define BEAM_MAX vec3(1.0, 1.80, 1.0)

#define PLATE 1
#define CARD 2
#define LINE 3
#define LIT 4
#define LIT_LINE 5
#define RING 6
#define LENS 7
#define GRIP 8

const float TOP = .17;
const vec2 PITCH = vec2(.69, .84);
const vec3 L = vec3(.02, 1.62, -.60);      // the middle of the lens
const vec3 SPOT = vec3(.69, .34, .06);     // the card it lights
const float R = .66;

vec3 axis() { return normalize(SPOT - L); }
vec3 gripDir() {
  vec3 t = vec3(1.5, 1.20, -1.60) - L, a = axis();
  return normalize(t - a * dot(t, a));
}
// How far out p is from the cone of light, 1 at its edge.
float coneAt(vec3 p) {
  vec3 q = p - L, a = axis();
  float s = dot(q, a), len = length(SPOT - L);
  float w = mix(R * .90, .30, clamp(s / len, 0., 1.));
  return s < 0. ? 9. : length(q - a * s) / w;
}
float beamDust(vec3 p) { return p.y > TOP ? 1. - smoothstep(.70, 1., coneAt(p)) : 0.; }

void field_(vec3 p) {
  vec2 c = vec2(clamp(round(p.x / PITCH.x), -2., 2.), clamp(round(p.z / PITCH.y), -1., 1.));
  vec3 q = p - vec3(c.x * PITCH.x, TOP, c.y * PITCH.y + .04);
  bool lit = c == vec2(1., 0.);
  q.y -= .25;
  q.yz *= rot(-.42);
  float card = extrude(rect2(q.xy, vec2(.300, .262) - .045) - .045, q.z, .030, .012);
  float gap = min(.5 * PITCH.x - abs(p.x - c.x * PITCH.x), .5 * PITCH.y - abs(p.z - c.y * PITCH.y)) + .05;
  add(min(card, max(gap, .02)), lit ? LIT : CARD);
  float marks = min(rect2(q.xy - vec2(-.02, .115), vec2(.180, .015)) - .016, rect2(q.xy - vec2(-.02, .0), vec2(.180, .005)) - .015);
  marks = min(marks, rect2(q.xy - vec2(-.075, -.105), vec2(.125, .005)) - .015);
  add(min(extrude(marks, q.z - .030, .012, .004), max(gap, .02)), lit ? LIT_LINE : LINE);
}

void magnifier(vec3 p) {
  vec3 a = axis(), h = gripDir(), s = cross(a, h), q = p - L;
  vec3 k = vec3(dot(q, h), dot(q, s), dot(q, a));
  float r = length(k.xy);
  add(extrude(abs(r - R) - .055, k.z, .070, .022), RING);
  // The lens, a slice of two balls.
  float bow = 2.6;
  addGlass(max(max(length(vec3(k.xy, k.z + bow)), length(vec3(k.xy, k.z - bow))) - bow - .075, r - R + .04), LENS);
  // Neck and grip.
  add(cylinder(length(k.yz), k.x - R - .16, .050, .14, .008), RING);
  add(cylinder(length(k.yz), k.x - R - .72, .095, .44, .035), GRIP);
  add(cylinder(length(k.yz), abs(k.x - R - .72) - .40, .105, .035, .012), RING);
  // The post that carries it.
  vec3 at = L + h * (R + .22);
  float d = length(p.xz - at.xz);
  add(cylinder(d, p.y - .5 * (TOP + at.y), .034, .5 * (at.y - TOP), .004), RING);
  add(length(p - at) - .085, RING);
  add(cylinder(d, p.y - TOP - .02, .15, .035, .014), RING);
}

void shapes(vec3 p) {
  add(extrude(rect2(p.xz, vec2(1.78, 1.36) - .10) - .10, p.y - .08, .09, .025), PLATE);
  if (!skip(box(p - vec3(0, .43, 0), vec3(1.72, .30, 1.26), 0.))) field_(p);
  if (p.y > .55 || length(p.xz - vec2(.8, -1.2)) < .9) magnifier(p);
  else add(max(.6 - p.y, .04), PLATE);
}

Mat material(int id, vec3 p, vec3 n) {
  float k = 1. - smoothstep(.55, 1.25, coneAt(p));
  if (id == PLATE) {
    Mat m = INK_ENAMEL;
    m.color *= .75;
    if (n.y > .8) m.glow = vec3(1., .66, .32) * .50 * k;
    return m;
  }
  if (id == LIT) { Mat m = AMBER_ENAMEL; m.glow *= 4.; return m; }
  if (id == LIT_LINE) return glowing(PAPER * .9, .25);
  if (id == CARD) return solid(TEAL * .95, .34, .04);
  if (id == LINE) return solid(mix(TEAL * 1.6, TURQUOISE, .35), .4, .03);
  if (id == LENS) return glass(vec3(.80, .96, .96));
  if (id == GRIP) return TURQUOISE_ENAMEL;
  return warmBrass(hex(0xF1B360), .20, .18, p, n);
}

void camera() { look(vec3(-2.9, 6.0, 6.6), vec3(.04, .62, -.02), 2.02); }
