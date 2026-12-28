// The shots of the advert that show the things on the ledge. SHOT 2: the pot
// pours. SHOT 3: the glass, very close. SHOT 4: the table from straight above.
// Each is drawn once per lamp and once in the dusk, and joined in art/film/.
#define CITY_FROM vec2(-1.05, -.40)
#define CITY_TO vec2(1.05, .55)
#define BOUNCES 3
#define FEEL_EPS .0007
#ifndef FIREFLY
#define FIREFLY 14.
#endif
#if SHOT == 2
#define TEA_LEVEL .615
#elif SHOT == 4
#define LEDGE_FRONT 5.2
#define LEDGE_BACK -5.2
#define JOINT_A 90.
#define JOINT_B -4.02
#define PITS .40
#define SKIN .34
// Seen from above the tea shows its own colour.
#define TEA_BODY vec3(.800, .545, .305)
#endif
#define LAMP_AT vec3(0., .5, 0.)
#include "rooftop-set.glsl"

#if SHOT == 4
const vec3 BOX_MIN = vec3(-7., -.30, -4.2);
const vec3 BOX_MAX = vec3(7., 1.50, 4.2);
const vec2 GLASS_A = vec2(-.62, .02), GLASS_B = vec2(1.75, .42);
#else
const vec3 BOX_MIN = vec3(-6., -1.5, -1.80);
const vec3 BOX_MAX = vec3(6., 2.75, 1.16);
#endif

// ------------------------------------------------------- where the pot stands
#if SHOT == 2
const float TILT = .70;
const vec3 POT_AT = vec3(-1.665, 1.575, 0.);
mat3 potIn() {
  float c = cos(TILT), s = sin(TILT);
  return mat3(vec3(c, s, 0), vec3(-s, c, 0), vec3(0, 0, 1));
}
// The thread of tea: thrown a little forward, then it falls and thins.
const vec2 LIP = vec2(-.045, 1.715);
float thread(vec3 p) {
  float down = clamp((LIP.y - p.y) / 1.12, 0., 1.);
  float x = LIP.x + .125 * sqrt(down + .002) - .004;
  float twist = 11. * down + 1.2 * sin(6. * down);
  float r = mix(.036, .0195, sqrt(down)) * (1. + .10 * sin(38. * down * down + 9. * down));
  vec2 q = rot(twist) * vec2(p.x - x, p.z + .006 * sin(17. * down));
  float d = length(q * vec2(1.18, .86)) - r;
  // Bead at the lip, and its foot spreads as it meets the tea.
  d = smoothMin(d, length(vec3(p.x - LIP.x + .012, p.y - LIP.y - .004, p.z)) - .040, .05);
  d = max(d, p.y - LIP.y - .03);
  return max(d, .50 - p.y) * .7;
}
float drops(vec3 p) {
  float d = 1e4;
  for (int i = 0; i < 6; i++) {
    float k = float(i), a = k * 2.4 + .6;
    vec3 c = vec3(.085 + cos(a) * (.040 + .012 * k), .640 + .018 * mod(k * 1.7, 3.6), sin(a) * (.045 + .014 * k));
    d = min(d, length((p - c) * vec3(1., .80, 1.)) - (.0060 + .0050 * fract(k * .618)));
  }
  return d;
}
#else
const vec3 POT_AT = vec3(-2.75, .004, -.95);
mat3 potIn() {
  float a = -.62, c = cos(a), s = sin(a);
  return mat3(vec3(c, 0, s), vec3(0, 1, 0), vec3(-s, 0, c));
}
#endif

// ------------------------------------------------------- the plate and cakes
#define PLATE 5
const vec2 PLATE_AT = vec2(.62, -1.18);
const float PLATE_R = 1.16;
#define CAKE 6
#define ALMOND 7
#define CRUMB 8
#define CLOTH 9
// A striped cotton cloth under the plate, laid down by hand.
const float CLOTH_TURN = .17;
vec2 onCloth(vec2 p) { return rot(CLOTH_TURN) * (p - vec2(.30, -.72)); }
const vec2 CLOTH_HALF = vec2(2.12, 1.52);
float clothH(vec2 q) {
  // Two low folds and the slow waves cotton keeps.
  float f = .020 * sin(q.x * 1.7 + .5 * sin(q.y * 1.3)) * sin(q.y * 1.1 + .7);
  f += .050 * exp(-pow((q.x + 1.52 + .10 * sin(q.y * 1.6)) / .070, 2.));
  f += .032 * exp(-pow((q.y - 1.02 - .07 * sin(q.x * 1.9 + 1.)) / .060, 2.));
  return f * smoothstep(1.35, 1.6, length((q - onCloth(PLATE_AT)) * vec2(.95, 1.)));
}
vec3 clothColor(vec2 q) {
  float x = q.x + .004 * sin(q.y * 60.);
  vec3 c = vec3(.022, .105, .112);
  float g = abs(abs(x) - 1.62);
  c = mix(c, vec3(.62, .54, .42), step(g, .035) + step(abs(g - .105), .012));
  c = mix(c, vec3(.60, .115, .055), step(abs(abs(x) - 1.40), .045));
  c = mix(c, vec3(.60, .40, .12), step(abs(abs(x) - 1.27), .014));
  float n = fract(x / .62 + .5) - .5;
  c = mix(c, vec3(.045, .20, .21), step(abs(n), .018) * step(abs(x), 1.15));
  vec2 w = q * 46.;
  float over = step(.5, fract(.5 * (floor(w.x) + floor(w.y))));
  return c * (.72 + .5 * mix(abs(sin(w.x * 3.1416)), abs(sin(w.y * 3.1416)), over));
}
#if SHOT == 4
#define CAUSTIC_AT (ro.x < .56 ? vec3(GLASS_A.x, .48, GLASS_A.y) : vec3(GLASS_B.x, .48, GLASS_B.y))
#endif
// Three pieces cut on the slant: place, turn.
const vec3 cakeAt[3] = vec3[3](vec3(.12, -1.10, .28), vec3(.98, -1.52, -.50), vec3(.92, -.70, .92));
vec3 toCake(vec3 p, int i) {
  vec3 q = p - vec3(cakeAt[i].x, .115, cakeAt[i].y);
  q.xz = rot(cakeAt[i].z) * q.xz;
  return q;
}
float cake(vec3 q) {
  // A lozenge with soft corners, a little lower at the rim where it was cut.
  vec2 a = abs(vec2(q.x * .8192 + q.z * .5736 * .55, q.z));
  a = abs(vec2(q.x + q.z * .42, q.z));
  float d2 = max(a.x - .345, a.y - .285);
  d2 = length(max(a - vec2(.345, .285) + .05, 0.)) + min(max(a.x - .295, a.y - .235), 0.) - .05;
  float top = q.y - .315 + .030 * smoothstep(.20, .0, -d2) + .012 * noise2(q.xz * 9.);
  float d = smoothMax(smoothMax(d2 * .92, top, .06), -q.y, .03);
  if (d < .08) {
    vec4 s = textureLod(stone, (q.xz + q.y * vec2(.6, .8)) * .9, 0.);
    d += .0060 * s.x - .012 * s.z - .0035 * s.y;
  }
  return d * .7;
}

void field(vec3 p) {
  clearTea(); solidD = 1e4; glassD = 1e4; teaD = 1e4; solidId = STONE;
#if SHOT == 4
  vec3 g = p; g.xz -= p.x < .5 * (GLASS_A.x + GLASS_B.x) ? GLASS_A : GLASS_B;
#else
  vec3 g = p;
#endif
  float near = max(length(g.xz) - .36, g.y - .96);
  if (inside == AIR && near > .12) glassD = near; else glassOfTea(g);
#if SHOT == 2
  near = length(p - vec3(.02, 1.1, 0.) - vec3(0., clamp(p.y - 1.1, -.62, .62), 0.)) - .20;
  if (near > .10) teaD = min(teaD, near);
  else {
    float poured = min(thread(p), drops(p));
    // A thin thread of it is as milky as the whole glass.
    if (poured < teaD && p.y > TEA_LEVEL) { teaThick = 6.; teaStep = 1e4; foam = 0.; teaUp = 1.; }
    teaD = min(teaD, poured);
  }
#endif
  if (inside != AIR) return;
  put(ledge(p), STONE);
#if SHOT != 3
  vec3 q = potIn() * (p - POT_AT);
  near = max(length(q.xz) - 1.24, q.y - 1.47);
  if (near > .1) put(near, POT_BRASS); else put(pot(q), POT_BRASS);
#endif
#if SHOT == 4
  vec2 w = onCloth(p.xz);
  vec2 hem = abs(w) - CLOTH_HALF - .010 * sin(w.yx * 5.);
  if (max(hem.x, hem.y) < .3 && p.y < .3) {
    float weave = .0022 * sin(w.x * 144.5) * sin(w.y * 144.5);
    put(max(max(hem.x, hem.y), abs(p.y - .022 - clothH(w) - weave) - .012) * .75, CLOTH);
    // The fringe at its two short ends: knotted threads.
    if (hem.x > -.05) {
      float s = (floor(w.y / .075) + .5) * .075, l = .17 + .05 * hash21(vec2(s, w.x > 0. ? 1. : 2.));
      float sway = .030 * sin(s * 47.) * clamp(hem.x / .15, 0., 1.);
      put(max(length(vec2(w.y - s - sway, p.y - .020)) - .017 - .008 * exp(-pow((hem.x - .03) / .02, 2.)), hem.x - l) * .6, CLOTH);
    }
  } else put(max(max(max(hem.x, hem.y) - .25, p.y - .25), .05), CLOTH);
  vec3 c = p - vec3(PLATE_AT.x, .030, PLATE_AT.y);
  near = max(length(c.xz) - PLATE_R - .02, p.y - .60);
  if (near > .1) put(near, PLATE);
  else {
    float r = length(c.xz) * (1. + .006 * sin(5. * atan(c.z, c.x)));
    float dish = .030 + .11 * smoothstep(.62, 1.16, r);
    float d = max(abs(c.y - dish) - .026, r - PLATE_R);
    d = smoothMax(abs(c.y - dish) - .026, r - PLATE_R, .04);
    d = min(d, max(abs(r - .62) - .05, abs(c.y - .02) - .02));
    put(d * .85, PLATE);
    for (int i = 0; i < 3; i++) {
      vec3 k = toCake(p, i);
      float b = length(k) - .60;
      if (b > .1) { put(b, CAKE); continue; }
      put(cake(k), CAKE);
      vec3 m = k - vec3(.0, .322, .0); m.xz = rot(.5 + float(i)) * m.xz;
      put((length(m * vec3(1., 2.1, 1.75 + .9 * m.x * 4.)) - .098) * .45, ALMOND);
    }
    for (int i = 0; i < 8; i++) {
      float k = float(i); vec3 m = c - vec3(cos(k * 2.4 + 1.) * (.42 + .055 * k), .075 + .02 * step(5., k), sin(k * 2.4 + 1.) * (.42 + .055 * k));
      put((length(m * vec3(1., 1.3, .8)) - .014 - .012 * fract(k * .618)) * .8, CRUMB);
    }
  }
#endif
#if SHOT == 4
  vec3 o = p - vec3(-1.95, 0., 1.05);
#else
  vec3 o = p;
#endif
  near = box(o - vec3(.38, .05, .36), vec3(.98, .06, .42), .0);
  if (near > .08) put(near, POD); else { put(pods(o), POD); put(seeds(o), SEED); }
}

vec3 lean(int id, vec3 p, vec3 n) {
  if (id == POT_BRASS) return brassLean(potIn(), POT_AT, p, n);
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
#if SHOT == 4
  if (id == PLATE) {
    // Hand thrown, a warm white glaze and a turquoise line at the lip.
    float r = length(p.xz - PLATE_AT) + .012 * noise2(p.xz * 5.);
    vec3 c = vec3(.62, .57, .48) * (.90 + .18 * noise2(p.xz * 7.));
    c = mix(c, vec3(.045, .265, .285), smoothstep(.022, .010, abs(r - 1.03)) + smoothstep(.010, .004, abs(r - .965)));
    c = mix(c, vec3(.30, .20, .12), smoothstep(1.125, 1.15, r) * .8);
    return solid(c, .16, .045);
  }
  if (id == CAKE) {
    float best = 9.; vec3 k = vec3(0);
    for (int i = 0; i < 3; i++) { vec3 q = toCake(p, i); if (length(q) < best) { best = length(q); k = q; } }
    vec4 s = textureLod(stone, (k.xz + k.y * vec2(.6, .8)) * .9, 0.);
    float top = smoothstep(.40, .85, n.y);
    vec3 crumb = mix(vec3(.66, .40, .115), vec3(.80, .56, .22), clamp(.5 + .3 * s.x, 0., 1.));
    vec3 crust = mix(vec3(.46, .175, .030), vec3(.62, .30, .065), clamp(.5 + .35 * s.w, 0., 1.));
    return solid(mix(crumb, crust, top) * (1. - .4 * s.z), mix(.6, .26, top), .04);
  }
  if (id == CLOTH) { vec2 q = onCloth(p.xz); return solid(abs(q.x) > CLOTH_HALF.x ? vec3(.55, .48, .37) : clothColor(q), .8, .02); }
  if (id == ALMOND) return solid(vec3(.76, .56, .34) * (.8 + .3 * noise2(p.xz * 40.)), .45, .04);
  if (id == CRUMB) return solid(vec3(.62, .36, .10), .6, .03);
#endif
  return setMaterial(id, potIn() * (p - POT_AT), p);
}

void shoot(vec2 uv, vec2 r, out vec3 ro, out vec3 rd) {
#if FILM_LAMP
  float a = radians(float(LAMP_DEG));
  lampPos = LAMP_AT + vec3(LAMP_FAR * sin(a), LAMP_UP, -LAMP_FAR * cos(a));
#endif
  float k = 6.2831853 * r.x, s = sqrt(r.y) * .5 * float(APERTURE);
  vec2 l = vec2(cos(k), sin(k)) * s;
#if SHOT == 4
  // Straight down: the top of the picture is away from the terrace's edge.
  float f = 2.6, h = 5.25, far = h * f;
  vec3 to = vec3(uv.x * h, .40, .20 - uv.y * h);
  ro = vec3(0., far + .40, .20) + vec3(l.x, 0., l.y);
#else
#if SHOT == 2
  float f = 4.4, h = 2.16, far = h * f, eye = 1.18 + .02 * far; vec2 at = vec2(-.33, .86);
#else
  float f = 5.6, h = 1.22, far = h * f, eye = .84 + .115 * far; vec2 at = vec2(.05, .80);
#endif
  ro = vec3(at.x, eye, far);
  // A level camera with its lens moved: the uprights stay upright.
  vec3 to = vec3(at.x + uv.x * h, at.y + uv.y * h, 0.);
  ro.xy += l;
#endif
  rd = normalize(to - ro);
}
