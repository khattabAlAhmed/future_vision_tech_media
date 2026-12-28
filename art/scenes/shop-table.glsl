// A long table in the evening from above, plates in rhythm, small lamps along it.
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-3.4, -.35, -15.);
const vec3 BOX_MAX = vec3(3.4, 1.35, 6.2);
#define FLOOR_Y -2.6
#define CLOTH 1
#define PLATE 2
#define PIE 3
#define ROUND_ 4
#define GREEN 5
#define NUT 6
#define LAMP_ 7
#define FLAME 8
#define GLASS_ 9
#define TEA_ 10
#define COPPER_ 11
const float STEP = 2.15;
vec2 rowOf(vec3 p) { float k = clamp(floor(p.z / STEP + .5), -6., 2.); return vec2(k, p.z - k * STEP); }
void heap(vec3 q, float kind, float seed) {
  float r = length(q.xz);
  float dish = .05 + .075 * smoothstep(.48, .80, r);
  add(smax(abs(q.y - dish) - .022, r - .80, .035) * .85, PLATE);
  if (kind < .5) {
    // Diamonds laid as a star.
    float a = atan(q.z, q.x) + seed, s = PI / 3., k = floor(a / s + .5); a -= k * s;
    vec3 w = vec3(r * cos(a) - .36, q.y - .075, r * sin(a));
    float gap = max(.0, r * sin(PI / 6. - abs(a))) + .01;
    float d = min(pie(w / .335, seed + k * .17) * .335, max(gap, w.y - .25));
    add(d, PIE);
    vec3 t = q - vec3(0, .235, 0); t.xz = turn(t.xz, seed * 3.);
    add(pie(t / .30, seed) * .30, PIE);
    add(almond((t - vec3(0, .155, 0)) / .085) * .085, NUT);
  } else {
    int n = 7; float d = 9.;
    float a = atan(q.z, q.x) + seed, s = PI / 3., k = floor(a / s + .5); a -= k * s;
    vec3 w = vec3(r * cos(a) - .385, q.y - .235, r * sin(a)), t = q - vec3(0, .40, 0);
    d = min(length(w) - .180, length(t) - .185);
    if (d < .05) d -= .016 * (noise3(q * 22. + seed * 9.) - .5) * (kind > 1.5 ? 2.4 : 1.);
    d = min(d, length(w * vec3(1., 1.6, 1.) + vec3(0, .15, 0)) - .19);
    add(d * .75, kind > 1.5 ? GREEN : ROUND_);
    if (kind < 1.5) { vec3 g = t - vec3(0, .185, 0); add(almond(g / .10) * .10, NUT); w.y -= .18; add(almond(w.zyx / .09) * .09, NUT); }
  }
}
void shapes(vec3 p) {
  vec2 c = rowOf(p);
  // The cloth hangs over both long sides.
  float ripple = .035 * sin(p.z * 3.1 + sin(p.z * 1.3) * 2.) * smoothstep(-.02, -.3, p.y);
  add(box(p - vec3(0, -.40, -4.4), vec3(3.02 + ripple, .40, 10.4), .05) * .9, CLOTH);
  float side = p.x < 0. ? -1. : 1.;
  float seed = hash21(vec2(c.x, side + 5.));
  vec3 q = vec3(p.x - side * 1.92, p.y, c.y); 
  float edge = STEP * .5 - abs(c.y) + .22;
  float b = max(length(q.xz) - .84, q.y - .66);
  if (b > .08) solidD = min(solidD, max(b, .0)); else heap(q, mod(c.x * 1. + (side > 0. ? 1. : 0.) + 12., 3.), seed);
  // Down the middle: a lamp, a glass of tea, a lamp.
  vec3 m = vec3(p.x - .10 * sin(c.x * 2.3), p.y, c.y);
  bool lamp_ = mod(c.x + 12., 2.) < .5;
  float r = length(m.xz);
  b = max(r - .66, m.y - 1.08);
  if (b > .08) solidD = min(solidD, b);
  else if (lamp_) {
    // A little oil lamp: copper foot, a glass chimney, a flame.
    float f = extrude(r - .32, m.y - .06, .06, .03);
    f = smin(f, length(vec3(m.x, (m.y - .24) * 1.35, m.z)) - .235, .08);
    f = min(f, extrude(r - .15, m.y - .435, .045, .02));
    add(f * .85, COPPER_);
    // A globe of milk glass, a brass ring under it and a small cap on it.
    add(length(m - vec3(0, .66, 0)) - .190, FLAME);
    add(min(extrude(r - .06, m.y - .855, .022, .01), length(m - vec3(0, .90, 0)) - .030), COPPER_);
  } else {
    for (int i = 0; i < 2; i++) {
      vec3 w = m - vec3(i == 0 ? -.16 : .22, 0., i == 0 ? -.22 : .24); float k = length(w.xz);
      add(max(abs(k - .155 - .03 * smoothstep(.1, .4, w.y)) - .010, abs(w.y - .21) - .20), GLASS_ + 20);
      add(max(k - .150, abs(w.y - .17) - .16), TEA_);
      add(smax(abs(w.y - .02 - .03 * smoothstep(.1, .24, k)) - .012, k - .25, .01), PLATE);
    }
  }
  solidD = min(solidD, max(edge, 0.) + .02);
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == CLOTH && n.y > .5) { vec2 w = p.xz; return n + vec3(.05 * cos(w.x * 3. + sin(w.y * 2.)) , 0., .05 * sin(w.y * 2.4 + w.x)) + vec3(sin(w.x * 170.), 0., sin(w.y * 170.)) * .06; }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  vec2 c = rowOf(p); float side = p.x < 0. ? -1. : 1., seed = hash21(vec2(c.x, side + 5.));
  vec3 q = vec3(p.x - side * 1.92, p.y, c.y);
  if (id == GLASS_) return glass(vec3(.99, .97, .93));
  if (id == GLASS_ + 20) return solid(vec3(.80, .62, .45), .1, .06);
  if (id == TEA_) return solid(vec3(.52, .090, .012), .06, .05);
  if (id == FLAME) return glowing(vec3(1., .70, .36), 2.6 + 3.2 * pow(max(dot(n, normalize(camPos - p)), 0.), 2.));
  if (id == COPPER_) return metal(COPPER, .20);
  if (id == PIE) {
    float r = length(q.xz), a = atan(q.z, q.x) + seed, s = PI / 3., k = floor(a / s + .5); a -= k * s;
    if (p.y > .245) { vec3 t = q - vec3(0, .235, 0); t.xz = turn(t.xz, seed * 3.); return pieSkin(t / .30, n, seed, .9); }
    return pieSkin(vec3(r * cos(a) - .36, q.y - .075, r * sin(a)) / .335, n, seed + k * .17, .9);
  }
  if (id == ROUND_) return solid(mix(vec3(.78, .47, .16), vec3(.93, .84, .68), smoothstep(.3, .7, noise3(p * 14.) * .6 + n.y * .3)), .6, .03);
  if (id == GREEN) return solid(pistachio(noise3(p * 40.)), .6, .03);
  if (id == NUT) return solid(vec3(.86, .66, .42), .35, .045);
  if (id == PLATE) { float r = length(q.xz); return solid(mix(vec3(.88, .82, .72), vec3(.04, .30, .35), smoothstep(.030, .018, abs(r - .73))), .14, .05); }
  if (id == CLOTH) {
    float x = abs(p.x);
    vec3 k = vec3(.022, .060, .098);
    k = mix(k, vec3(.70, .62, .48), step(abs(x - .82), .012) + step(abs(x - 2.86), .030));
    k = mix(k, vec3(.20, .010, .024), step(x, .70));
    vec2 u = vec2(abs(abs(x) - .60), fract(p.z / .30) * .30 - .15);
    k = mix(k, vec3(.82, .36, .055), step(max(length(u - vec2(.045, 0)) - .075, length(u + vec2(.045, 0)) - .075), 0.));
    return solid(k, .75, .015);
  }
  return solid(vec3(.020, .024, .030), .6, .02);
}
#define LAMPS 6
Lamp lampNo(int i) {
  if (i == 5) return panel(vec3(-14., 9., -8.), vec3(0, 0, -3.), 4., 4., vec3(.34, .52, 1.) * 3.2);
  float k = float(i) * -2. + 2.;
  return ball(vec3(.10 * sin(k * 2.3), .66, k * STEP), .205, vec3(1., .66, .33) * 108.);
}
vec3 room(vec3 d) { return mix(vec3(.010, .013, .020), vec3(.040, .058, .100), smoothstep(-.1, .8, d.y)); }
vec3 backdrop(vec3 d) { return vec3(.006, .010, .018); }
void camera() {
  look(vec3(1.9, 11.5, 9.0), vec3(-.05, 0., -1.9), 2.10);
  camShift = vec2(0., .02);
  sharpAt(vec3(0., .2, .8), .06);
}
