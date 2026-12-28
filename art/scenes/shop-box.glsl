// The gift box, open, its lid leaning behind it, on pomegranate.
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-3.3, 0., -3.6);
const vec3 BOX_MAX = vec3(3.3, 3.75, 2.6);
#define FLOOR_Y 0.
#define CARD 1
#define LID 2
#define CUP 3
#define BALL 4
#define GREEN 5
#define NEST 6
#define NUT 7
#define RIBBON 8
#define PAPER_ 9

const vec3 HALF = vec3(1.86, .46, 1.40);
vec3 toBox(vec3 p) { vec3 q = p - vec3(-.05, 0., .35); q.xz = turn(q.xz, -.36); return q; }
// The lid stands on its long edge and leans on the back of the box.
const float LEAN = 1.13;
vec3 toLid(vec3 p) {
  vec3 q = toBox(p) - vec3(.10, .0, -1.98);
  q.yz = turn(q.yz, -LEAN);        // now y goes out of its top, z runs down its face
  q.z += 1.46; 
  return q;
}
// Cups: 4 by 3.
const vec2 PITCH = vec2(.905, .905);
vec2 cupOf(vec2 q) { return clamp(floor(q / PITCH + vec2(0., .5)), vec2(-2., -1.), vec2(1., 1.)); }
vec2 cupAt(vec2 c) { return (c + vec2(.5, 0.)) * PITCH; }
int kindOf(vec2 c) { return int(mod(c.x + 2. + (c.y + 1.) * 1., 3.)); }

void sweets(vec3 q) {
  vec2 c = cupOf(q.xz), at = cupAt(c);
  float seed = hash21(c + 12.3);
  vec3 k = q - vec3(at.x, .10, at.y); k.xz = turn(k.xz, seed * 6.);
  float r = length(k.xz), a = atan(k.z, k.x);
  // The pleated paper cup.
  float up = clamp(k.y / .40, 0., 1.);
  float R = .300 + .115 * up;
  float w = r - R - .020 * (.35 + up) * cos(a * 30.);
  float cup = max(abs(w) - .006, k.y - .40 - .012 * cos(a * 30. + 1.));
  cup = max(cup, -k.y); cup = min(cup, max(r - .30, abs(k.y) - .01));
  add(cup * .55, CUP);
  int kind = kindOf(c);
  float gap = .47 - max(abs(q.x - at.x), abs(q.z - at.y)) * 1. + .06;
  if (kind == 0) {
    // A round of almond paste under sugar, a nut on it.
    vec3 m = k - vec3(0, .30, 0);
    float d = length(m * vec3(1., 1.12, 1.)) - .335 - .012 * (noise3(m * 9. + seed * 20.) - .5) - .010 * smoothstep(.5, .7, noise3(m * 23.));
    add(d * .85, BALL);
    vec3 g = k - vec3(.0, .640, .0); g.y -= .06 * g.x;
    add(almond(g / .185) * .185, NUT);
  } else if (kind == 1) {
    vec3 m = k - vec3(0, .29, 0);
    float d = length(m) - .325;
    if (d < .06) d -= .030 * noise3(m * 15. + seed * 9.) + .016 * noise3(m * 33.) - .020;
    add(d * .6, GREEN);
  } else {
    // A nest of fine threads round three nuts.
    vec3 m = k - vec3(0, .33, 0);
    float d = length(vec2(r - .215, m.y * .95)) - .130;
    if (d < .06) {
      float t = atan(m.y, r - .215), wave = sin(a * 9. + t * 5. + 3. * noise2(vec2(a * 3., t * 2.)));
      d -= .014 * wave + .012 * sin(a * 23. - t * 9. + 4. * noise2(vec2(a * 5., t * 3. + 7.))) - .006;
    }
    d = min(d, length(m * vec3(1., 2., 1.) + vec3(0, .12, 0)) - .22);
    add(d * .55, NEST);
    float n = 9.;
    for (int i = 0; i < 3; i++) {
      float b = float(i) * 2.094 + seed * 3.; vec3 g = m - vec3(cos(b) * .072, .085, sin(b) * .072);
      g.xz = turn(g.xz, -b - 1.2); g.xy = turn(g.xy, .35);
      n = min(n, almond(g / .125) * .125);
    }
    add(n, NUT);
  }
  if (gap < .2) add(max(gap, .0), CUP);
}
void shapes(vec3 p) {
  vec3 q = toBox(p);
  float whole = box(q - vec3(0, .45, 0), vec3(1.92, .52, 1.46), .0);
  if (!skip(whole)) {
    float outer = box(q - vec3(0, HALF.y, 0), HALF, .022), inner = box(q - vec3(0, HALF.y + .08, 0), HALF - vec3(.045, .0, .045), .012);
    add(max(outer, -inner), CARD);
    if (inner < .02) sweets(q); else solidD = min(solidD, max(inner, .02));
  }
  vec3 l = toLid(p);
  float lb = box(l, vec3(1.98, .34, 1.52), 0.);
  if (!skip(lb)) {
    float outer = box(l, vec3(1.92, .30, 1.46), .022), inner = box(l + vec3(0, .06, 0), vec3(1.875, .30, 1.415), .01);
    add(max(outer, -inner), LID);
  }
}
// The pattern of the lid: lawza.js, tiles.flower. An almond is where two circles overlap.
float vesica(vec2 p, float l, float w) { float R = (l * l + w * w) / (2. * w), o = R - w; return max(length(p - vec2(0, o)), length(p + vec2(0, o))) - R; }
vec3 pattern(vec2 p, vec3 ground, vec3 a, vec3 b, vec3 c) {
  vec2 q = fract(p) - .5; float t = atan(q.y, q.x) - PI / 8., s = floor(t / (PI / 4.) + .5);
  vec2 f = turn(q, -(s * PI / 4. + PI / 8.));
  float d = vesica(f - vec2(.58 * .36, 0.), .42 * .36, .165 * .36);
  vec3 k = mix(mod(s, 2.) == 0. ? a : b, ground, smoothstep(-.004, .004, d));
  vec2 g = fract(p + .5) - .5; g = abs(g); if (g.y > g.x) g = g.yx;
  float e = vesica(g - vec2(.126, 0.), .09, .033);
  return mix(c, k, smoothstep(-.004, .004, e));
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == CARD || id == LID) { vec3 q = p * 60.; return n + (vec3(noise3(q), noise3(q + 9.), noise3(q + 19.)) - .5) * .035; }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == CUP) { return solid(vec3(.88, .80, .66), .6, .03); }
  if (id == BALL) {
    vec3 q = toBox(p); float s = smoothstep(.25, .75, noise3(p * 11.) * .5 + .4 * n.y + .15);
    return solid(mix(vec3(.780, .500, .200), vec3(.93, .86, .74), s), .7, .03);
  }
  if (id == GREEN) return solid(pistachio(clamp(noise3(p * 31.) * 1.5 - .3, 0., 1.)), .6, .03);
  if (id == NEST) return solid(mix(vec3(.80, .42, .09), vec3(.50, .16, .02), noise3(p * 9.)), .25, .055);
  if (id == NUT) return solid(mix(vec3(.90, .72, .48), vec3(.78, .52, .26), noise3(p * 14.)), .32, .045);
  if (id == LID) {
    vec3 l = toLid(p); vec3 ln = n; 
    if (l.y > .27) return solid(pattern(l.xz * vec2(1., 1.) / .96 + vec2(0., .5), vec3(.93, .855, .73), POMEGRANATE * 1.15, SEA, HONEY), .42, .045);
    if (abs(l.x) > 1.89 || abs(l.z) > 1.43) return solid(vec3(.93, .855, .73), .42, .045);
    return solid(SEA * .8, .5, .04);
  }
  if (id == CARD) {
    vec3 q = toBox(p);
    bool in_ = abs(q.x) < HALF.x - .03 && abs(q.z) < HALF.z - .03;
    if (in_) return solid(HONEY, .5, .04);
    return solid(SEA, .42, .045);
  }
  float far = smoothstep(-1.5, -7.5, p.z);
  Mat m = solid(mix(vec3(.400, .0145, .037), vec3(.320, .0105, .028), fbm2(p.xz * .5)) * (1. - far), .5, .035 * (1. - far));
  m.glow = far * vec3(.250, .0085, .0215);
  return m;
}
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-5.2, 5.9, 2.4), vec3(0, .4, 0), 1.0, 1.2, vec3(1., .93, .83) * 42.);
  return panel(vec3(6., 6.5, 5.), vec3(0, .6, 0), 3., 2.4, vec3(1., .90, .84) * 3.4);
}
vec3 room(vec3 d) { return mix(vec3(.20, .06, .06), vec3(.42, .38, .34), smoothstep(-.2, .9, d.y)); }
vec3 backdrop(vec3 d) { return vec3(.250, .0085, .0215); }
void camera() {
  look(vec3(1.0, 7.2, 10.2), vec3(.16, .95, -.35), 1.74);
  camShift = vec2(0., .075);
  sharpAt(vec3(0., .6, .7), .07);
}
