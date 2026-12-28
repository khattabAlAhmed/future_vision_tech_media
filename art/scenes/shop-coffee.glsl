// A clay pot of Yemen, two small cups and a bowl of dates on a woven cloth.
#define PILE_X0 -1.2
#define PILE_Y0 -1.2
#define PILE_CELL .24
#define PILE_NX 10
#define PILE_NY 10
#define PILE_ROWS 1
#define PILE_SHAPE(q, i) dateOf(q, i)
float dateOf(vec3 q, int i);
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-2.9, 0., -2.5);
const vec3 BOX_MAX = vec3(2.9, 3.3, 2.6);
#define FLOOR_Y 0.
#define CLAY 1
#define CUP 2
#define DRINK 3
#define BOWL 4
#define DATE 5
const vec3 POT_AT = vec3(-.62, 0., -.85), BOWL_AT = vec3(1.28, 0., -.10);
const float POT_TURN = -.50;
const vec2 CUP_A = vec2(-1.05, 1.18), CUP_B = vec2(.10, 1.52);
float dateOf(vec3 q, int i) {
  float t = q.x;
  float w = .43 * (1. - .10 * t);
  vec3 s = vec3(1., w, w); vec3 k = q / s; float l = length(k), d = l < .2 ? -.2 : l * (l - 1.) / length(k / s);
  if (d < .1) {
    float a = atan(q.z, q.y), sd = float(i) * 3.7;
    // Long soft wrinkles of a dried skin.
    float f = noise2(vec2(a * 2.6 + sd, t * 1.3 + 9.)) * .6 + abs(noise2(vec2(a * 5. + sd, t * 1.9)) - .5) * .9;
    d += (f - .5) * .11 * (1. - .6 * t * t);
  }
  return d * .72;
}
vec3 toPot(vec3 p) { vec3 q = p - POT_AT; q.xz = turn(q.xz, POT_TURN); return q; }
// The spout points along +x, the handle stands at -x.
float clayPot(vec3 q) {
  float r = length(q.xz);
  float d = length(vec3(q.x, (q.y - .82) * 1.06, q.z)) - .84;
  d = smin(d, max(r - .285 - .05 * smoothstep(1.9, 2.4, q.y), abs(q.y - 1.85) - .62), .34);
  float hollow = max(r - .225 - .05 * smoothstep(1.9, 2.4, q.y), 1.6 - q.y);
  d = smin(d, length(vec2(r - .325, q.y - 2.44)) - .045, .05);
  d = smax(d, -hollow, .03);
  // Spout: straight, a little up.
  vec3 a = vec3(.55, 1.00, 0.), b = vec3(1.42, 1.78, 0.); vec3 ab = b - a; float t = clamp(dot(q - a, ab) / dot(ab, ab), 0., 1.);
  float s = length(q - a - ab * t), rs = mix(.19, .082, smoothstep(0., .8, t));
  float sp = s - rs; sp = max(sp, dot(q - b, normalize(ab)) );
  sp = smax(sp, -(s - rs + .034) - smoothstep(.85, .5, t) * .2, .01);
  d = smin(d, sp, .12);
  // Handle: from the neck down to the belly.
  vec2 h = vec2(-q.x - .42, q.y - 1.62);
  float ring = length(vec2(length(h * vec2(1., .80)) - .47, q.z * .9)) - .072;
  ring = max(ring, -h.x - .16);
  d = smin(d, ring, .10);
  return max(d, -q.y) * .82;
}
float cupR(float y) { return .235 + .155 * pow(clamp(y / .46, 0., 1.), .7); }
void cup(vec3 q) {
  float r = length(q.xz);
  float outer = (r - cupR(q.y)) * .93, inner = (r - cupR(q.y) + .024) * .93;
  float d = smax(smax(outer, -q.y + .015 - .02 * smoothstep(.13, .11, r), .05), q.y - .46, .015);
  d = smax(d, -smax(inner, .07 - q.y, .08), .012);
  add(d, CUP);
  add(max(inner + .004, abs(q.y - .345 - .012 * exp(-max(-inner, 0.) / .02)) - .012), DRINK);
}
void shapes(vec3 p) {
  vec3 q = toPot(p);
  float b = box(q - vec3(.12, 1.25, 0.), vec3(1.34, 1.28, .92), 0.);
  if (!skip(b)) add(clayPot(q), CLAY);
  vec3 a = p - vec3(CUP_A.x, 0., CUP_A.y), c = p - vec3(CUP_B.x, 0., CUP_B.y);
  float n = max(length(a.xz) - .42, a.y - .48); if (!skip(n)) cup(a);
  n = max(length(c.xz) - .42, c.y - .48); if (!skip(n)) cup(c);
  vec3 w = p - BOWL_AT; float r = length(w.xz);
  n = max(r - 1.12, w.y - 1.12);
  if (!skip(n)) {
    float s = length(w - vec3(0, 1.11, 0));
    float bowl = smax(abs(s - 1.075) - .028, w.y - .56, .03);
    bowl = min(bowl, max(abs(r - .36) - .035, abs(w.y - .06) - .06));
    add(bowl * .9, BOWL);
    add(max(pileOf(w - vec3(0, .02, 0), w.xz), -.0), DATE);
  }
  // Two dates that lie on the cloth.
  for (int i = 0; i < 2; i++) {
    vec3 k = p - (i == 0 ? vec3(1.18, .115, 1.42) : vec3(1.66, .115, 1.66)); k.xz = turn(k.xz, i == 0 ? .5 : -1.0);
    float e = length(k) - .30;
    if (e < .08) add(dateOf(k / .27, 41 + i) * .27, DATE); else add(e, DATE);
  }
}
vec2 onCloth(vec2 p) { return turn(p, .24); }
vec3 clothColor(vec2 q) {
  float x = abs(q.x + .35);
  vec3 c = vec3(.41, .020, .038);
  c = mix(c, vec3(.80, .70, .54), step(abs(x - 1.02), .070) + step(abs(x - 1.24), .018) + step(abs(x - .80), .018));
  c = mix(c, vec3(.80, .33, .045), step(abs(x - 1.46), .10));
  c = mix(c, vec3(.045, .040, .055), step(abs(x - 1.64), .035));
  c = mix(c, vec3(.05, .33, .37), step(abs(x - 1.86), .12));
  c = mix(c, vec3(.80, .70, .54), step(abs(x - 2.06), .022));
  // A row of small diamonds woven in the middle band.
  vec2 d = vec2(q.x + .35, fract(q.y / .34) * .34 - .17);
  float k = abs(d.x) + abs(d.y) * .9;
  c = mix(c, vec3(.80, .33, .045), step(k, .15)); c = mix(c, vec3(.41, .020, .038), step(k, .095)); c = mix(c, vec3(.80, .70, .54), step(k, .045));
  return c;
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == FLOOR_ID) {
    vec2 q = onCloth(p.xz), w = q * 40.;
    float over = step(.5, fract(.5 * (floor(w.x) + floor(w.y))));
    vec2 f = fract(w) - .5;
    vec2 g = over > .5 ? vec2(f.x * .3, f.y * 1.1) : vec2(f.x * 1.1, f.y * .3);
    // Soft folds.
    float fold = -.35 * exp(-pow((q.x - 1.75 - .1 * sin(q.y * 1.5)) / .10, 2.)) * sign(q.x - 1.75 - .1 * sin(q.y * 1.5)) ;
    g += vec2(.10 * cos(q.x * 1.9 + sin(q.y)), .08 * sin(q.y * 1.4 + q.x));
    g = turn(g, -.24);
    return n + vec3(g.x, 0., g.y) * .8;
  }
  if (id == CLAY) {
    vec3 q = toPot(p);
    // The marks of the wheel, and lines cut round the shoulder.
    float y = q.y * 60. + 2. * noise3(q * 3.);
    float cutY = 0.; for (int i = 0; i < 3; i++) { float d = (q.y - 1.32 - .055 * float(i)) / .010; cutY += d * exp(-d * d); }
    return n + vec3(0., .035 * sin(y) - .55 * cutY * step(.3, length(q.xz)), 0.) + (vec3(noise3(q * 24.), noise3(q * 24. + 7.), noise3(q * 24. + 13.)) - .5) * .12;
  }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == CLAY) {
    vec3 q = toPot(p); float g = fbm2(vec2(atan(q.z, q.x) * 1.6, q.y * 1.5));
    vec3 c = mix(vec3(.330, .098, .038), vec3(.205, .058, .024), g);
    // Smoke of the coals on its foot, and a row of pale almonds painted on the shoulder.
    c = mix(c, vec3(.030, .018, .014), smoothstep(.85, .10, q.y + .5 * (g - .5)) * .85);
    float a = atan(q.z, q.x) / 6.2831853 * 16.; vec2 u = vec2((fract(a) - .5) * .30, (q.y - 1.135) * 1.1);
    float w = max(length(u - vec2(.055, 0)) - .095, length(u + vec2(.055, 0)) - .095);
    c = mix(c, vec3(.70, .55, .37), smoothstep(.006, -.006, w) * .85 * step(.5, length(q.xz)));
    return solid(c, .46, .04);
  }
  if (id == CUP) {
    vec2 at = distance(p.xz, CUP_A) < .5 ? CUP_A : CUP_B; float r = distance(p.xz, at);
    vec3 c = vec3(.88, .82, .72);
    if (r > cupR(p.y) - .012) {
      c = mix(c, vec3(.44, .017, .044), step(abs(p.y - .395), .013));
      float a = atan(p.z - at.y, p.x - at.x) / 6.2831853 * 14.; vec2 u = vec2((fract(a) - .5) * .155, p.y - .235);
      c = mix(c, vec3(.045, .30, .35), smoothstep(.004, -.004, max(length(u - vec2(.055, 0)) - .085, length(u + vec2(.055, 0)) - .085)));
    }
    return solid(c, .14, .05);
  }
  if (id == DRINK) {
    // Light coffee with cardamom: clear and dark, a ring of small bubbles at its edge.
    vec2 at = distance(p.xz, CUP_A) < .5 ? CUP_A : CUP_B; float r = distance(p.xz, at), e = cupR(.345) - .03 - r;
    float foam = smoothstep(.055, .01, e + .030 * noise2(p.xz * 17.)) * (.5 + .5 * noise2(p.xz * 90.));
    return solid(mix(vec3(.085, .026, .007), vec3(.52, .28, .11), foam), .06, .05);
  }
  if (id == BOWL) { float w = fbm2(p.xz * vec2(1., 9.) + p.y * 3.); return solid(mix(vec3(.24, .105, .042), vec3(.42, .21, .085), w), .34, .045); }
  if (id == DATE) {
    float s = 41.; vec3 q = p;
    if (length(p - BOWL_AT) < 1.6 && p.y > .1 && length(p.xz - BOWL_AT.xz) < 1.1) { pileOf(p - BOWL_AT - vec3(0, .02, 0), p.xz - BOWL_AT.xz); s = float(pileId); q = pileAt; } else q = (p - vec3(1.3, .1, 1.4)) * 4.;
    float g = noise3(q * 2.4 + s);
    vec3 c = mix(vec3(.105, .030, .010), vec3(.270, .090, .026), clamp(g * 1.2 - .1 + .3 * fract(s * .618), 0., 1.));
    return solid(c, .24, .055);
  }
  return solid(clothColor(onCloth(p.xz)) * (.86 + .2 * noise2(p.xz * 60.)), .8, .015);
}
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-7.6, 5.4, 1.2), vec3(0, .6, 0), 1.25, 1.6, vec3(1., .80, .54) * 36.);
  return panel(vec3(5.5, 7., 5.), vec3(0, .6, 0), 2.4, 2.2, vec3(1., .88, .74) * 1.9);
}
vec3 room(vec3 d) { return mix(vec3(.13, .06, .035), vec3(.26, .20, .15), smoothstep(-.2, .9, d.y)); }
vec3 backdrop(vec3 d) { return vec3(.1, .04, .03); }
void camera() {
  look(vec3(.9, 7.3, 7.7), vec3(.16, .92, .10), 1.96);
  sharpAt(vec3(0., .9, .4), .09);
}
