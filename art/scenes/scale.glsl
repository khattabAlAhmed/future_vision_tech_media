// scale: a merchant's brass balance in parts, for the Online stores page. Seen
// from the front with a very long lens, so the page can turn and move the
// parts flat. O is the pivot of the beam for the post and the beam, the point
// the pan hangs from for the pan, and the foot for the weights.
// VARIANT 1 post, 2 beam, 3 pan, 4 and 5 weights; +100 is the black twin.

#define KIND (VARIANT % 100)
#if VARIANT > 100
#define BLACK
#endif
#define POOL_GAIN 0.
#define FLOATS
#define KEY_FROM vec3(.80, .85, .62)
const vec3 O = vec3(0., 9., 0.);

#if KIND == 1
const vec3 BOX_MIN = O + vec3(-1.02, -3.14, -1.02);
const vec3 BOX_MAX = O + vec3(1.02, .46, 1.02);
#elif KIND == 2
const vec3 BOX_MIN = O + vec3(-1.86, -1.02, -.20);
const vec3 BOX_MAX = O + vec3(1.86, .46, .30);
#elif KIND == 3
const vec3 BOX_MIN = O + vec3(-.90, -2.12, -.90);
const vec3 BOX_MAX = O + vec3(.90, .08, .90);
#else
const vec3 BOX_MIN = O + vec3(-.46, -.02, -.46);
const vec3 BOX_MAX = O + vec3(.46, 1.02, .46);
#endif

// The room the brass mirrors: dark, with a wide soft lamp at the left, a warm
// strip at the right and a thin one overhead, as metal is photographed.
vec3 brassRoom(vec3 d) {
  float y = d.y;
  vec3 c = mix(vec3(.030, .030, .030), vec3(.150, .160, .155), smoothstep(-.1, 1., y));
  return c + vec3(.190, .145, .085) * smoothstep(-.05, -.95, y);
}
vec3 brassLamps(vec3 d) {
  vec3 c = vec3(1., .96, .90) * 4.2 * lamp(d, onScreen(vec3(.95, .50, .62)), vec2(.42, .95), .30);
  c += vec3(1., .80, .54) * 2.2 * lamp(d, onScreen(vec3(-1., .22, .30)), vec2(.16, .95), .20);
  c += vec3(1., .97, .92) * 2.6 * lamp(d, onScreen(vec3(-.10, 1., .10)), vec2(1.5, .16), .22);
  c += vec3(1., .92, .78) * .42 * lamp(d, onScreen(vec3(-.02, -.10, 1.)), vec2(.13, .30), .16);
  // One high in front: every top edge and upper slope takes a clean line of it.
  c += vec3(1., .97, .92) * 1.9 * lamp(d, onScreen(vec3(-.10, 1.15, .75)), vec2(1.5, .20), .22);
  // A low strip in front gives round bellies their light.
  c += vec3(1., .90, .74) * .50 * lamp(d, onScreen(vec3(.25, -.62, .95)), vec2(1.0, .07), .14);
  return c;
}
#undef KEY_COLOR
#define KEY_COLOR (vec3(1., .955, .89) * 1.75)
#define ambient brassRoom
#define lamps brassLamps

#define GOLD 1
#define INK_ 2
#define JEWEL 3
#define PLATE 4
#define BODY 5
#define NEEDLE 6

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float ringAt(vec3 q, float y, float r, float w) { return torus((q - vec3(0, y, 0)).xzy, r, w); }
float disc(float r, float y, float low, float high, float radius, float bevel) {
  return cylinder(r, y - .5 * (low + high), radius, .5 * (high - low), bevel);
}

#if KIND == 1
void post(vec3 q) {
  // Height from the counter: the pivot stands 3.1 above it.
  float y = q.y + 3.10, r = length(q.xz);
  vec3 b = vec3(q.x, y, q.z);
  if (!skip(max(r - 1.0, abs(y - .36) - .37))) {
    add(disc(r, y, 0., .150, .94, .030), INK_);
    add(ringAt(b, .165, .895, .034), GOLD);
    add(disc(r, y, .12, .300, .76, .028), INK_);
    add(ringAt(b, .312, .715, .028), GOLD);
    float u = clamp((y - .30) / .34, 0., 1.);
    float bell = mix(.62, .165, pow(u, .52));
    add(max(r - bell, abs(y - .47) - .19) * .55, INK_);
    add(ringAt(b, .655, .165, .040), GOLD);
  }
  if (!skip(max(r - .30, abs(y - 1.64) - 1.12))) {
    // The turned column.
    float v = .102 + .014 * smoothstep(2.5, 1.2, y);
    v += .125 * exp(-pow((y - .96) / .130, 2.));       // the vase
    v += .030 * exp(-pow((y - .735) / .050, 2.));
    v += .040 * exp(-pow((y - 2.545) / .060, 2.));
    float d = max(r - v, abs(y - 1.64) - 1.02) * .62;
    d = min(d, ringAt(b, 1.215, .114, .038));
    d = min(d, ringAt(b, 1.296, .108, .024));
    d = min(d, ringAt(b, 2.420, .096, .028));
    d = min(d, ringAt(b, 2.655, .086, .036));
    add(d, GOLD);
  }
  // The fork that carries the beam, open to the top.
  vec3 f = q - vec3(0, 0, -.10);
  float tube = .050 - .012 * smoothstep(-.27, .2, f.y);
  float arms = f.y < 0. ? length(vec2(length(f.xy) - .290, f.z)) : length(vec2(abs(f.x) - .290, f.z));
  add(max(arms - tube, f.y - .21) * .95, GOLD);
  add(torus((vec3(abs(q.x) - .290, q.y - .185, f.z)).xzy, .040, .016), GOLD);
  add(length(vec3(abs(q.x) - .290, q.y - .262, q.z + .10)) - .060, GOLD);
  add(capsule(q, vec3(0, -.46, -.10), vec3(0, -.29, -.10), .062), GOLD);
  add(capsule(q, vec3(-.29, 0, -.10), vec3(.29, 0, -.10), .026), GOLD);
  // The plate the needle points at: part of a ring round the pivot.
  float a = atan(q.x, -q.y), rr = length(q.xy);
  float fan = max(abs(rr - .965) - .115, (abs(a) - .40) * .9);
  add(extrude(fan - .008, q.z - .135, .022, .010), PLATE);
  add(extrude(abs(fan - .012) - .016, q.z - .145, .030, .010), GOLD);
  add(capsule(q, vec3(0, -.965, 0.), vec3(0, -.965, .13), .045), GOLD);
}
#endif

#if KIND == 2
void beam(vec3 q) {
  float x = abs(q.x);
  float u = clamp(x / 1.66, 0., 1.);
  float h = mix(.150, .044, smoothstep(0., 1., pow(u, .85)));
  float mid = .040 * u * u - .012;
  float bar = max(abs(q.y - mid) - h, x - 1.64);
  // Each arm is pierced by a long leaf.
  float leaf = (abs(x - .66) / .42);
  float slot = abs(q.y - mid) - (h * .46) * (1. - leaf * leaf);
  bar = max(bar, -max(slot, x - 1.2));
  float half_ = extrude(bar * .9, q.z, .062, .012);
  float slope = (abs(q.z) + .62 * abs(abs(q.y - mid) - h * .73 * smoothstep(1.25, 1.0, x)) - .064) * .84;
  add(max(half_, slope), GOLD);
  // Boss and jewel.
  float r = length(q.xy);
  add(extrude(r - .215, q.z - .010, .078, .028), GOLD);
  add(torus(q - vec3(0, 0, .092), .168, .028), GOLD);
  add((length((q - vec3(0, 0, .085)) * vec3(1., 1., 1.45)) - .138) * .68, JEWEL);
  // A turned finial above.
  float rad = length(q.xz);
  add(max(rad - mix(.055, .022, smoothstep(.20, .33, q.y)), abs(q.y - .27) - .07) * .8, GOLD);
  add(length(q - vec3(0, .368, 0)) - .056, GOLD);
  add(length((q - vec3(0, .432, 0)) * vec3(1., .6, 1.)) - .016, GOLD);
  // The needle.
  float n = clamp((-q.y - .16) / .76, 0., 1.);
  vec3 c = q - vec3(0, clamp(q.y, -.92, -.10), .075);
  add((length(c) - mix(.032, .010, n)) * .9, NEEDLE);
  add(length((q - vec3(0, -.62, .075)) * vec3(1., .8, 1.)) - .034, GOLD);
  // An eye at each end.
  vec3 e = vec3(x - 1.70, q.y - .010, q.z);
  add(torus(e, .066, .023), GOLD);
  add(length(e - vec3(-.086, .012, 0)) - .050, GOLD);
}
#endif

#if KIND == 3
const float DISH_Y = -1.86;
float chain(vec3 q, vec3 a, vec3 b) {
  vec3 w = b - a;
  float len = length(w);
  w /= len;
  vec3 side = normalize(cross(w, vec3(0, 0, 1)) + vec3(0, 1e-4, 0)), up = cross(side, w);
  vec3 l = q - a;
  vec3 k = vec3(dot(l, side), dot(l, w), dot(l, up));
  float bound = length(vec2(length(k.xz), max(max(-k.y, k.y - len), 0.))) - .045;
  if (bound > .06) return bound;
  k.xz *= rot(.6);
  float P = len / floor(len / .076 + .5);
  float best = 1e4;
  float i = floor(k.y / P);
  for (int o = -1; o < 2; o++) {
    float j = clamp(i + float(o), 0., floor(len / P + .5) - 1.);
    vec3 m = vec3(k.x, k.y - (j + .5) * P, k.z);
    if (mod(j, 2.) > .5) m = vec3(m.z, m.y, -m.x);
    m.y -= clamp(m.y, -.026, .026);
    best = min(best, torus(m, .0235, .0098));
  }
  return best;
}
void pan(vec3 q) {
  add(torus(q - vec3(0, -.045, 0), .062, .018), GOLD);
  add(length((q - vec3(0, -.165, 0)) * vec3(1., .72, 1.)) - .050, GOLD);
  float r = length(q.xz);
  add(max(r - mix(.055, .125, smoothstep(-.19, -.27, q.y)), abs(q.y + .235) - .045) * .7, GOLD);
  add(ringAt(q, -.285, .118, .020), GOLD);
  for (int i = 0; i < 3; i++) {
    float a = -PI / 2. + float(i) * 2. * PI / 3.;
    vec3 way = vec3(cos(a), 0., sin(a));
    add(chain(q, way * .105 + vec3(0, -.30, 0), way * .812 + vec3(0, DISH_Y + .128, 0)), GOLD);
    add(length(q - way * .812 - vec3(0, DISH_Y + .118, 0)) - .036, GOLD);
  }
  // The dish: a flat floor, a low lip, a round belly.
  if (!skip(max(r - .88, abs(q.y - DISH_Y) - .20))) {
    vec3 b = q - vec3(0, DISH_Y + .080, 0);
    vec3 e = vec3(.835, .230, .835);
    float k0 = length(b / e), k1 = length(b / (e * e));
    float belly = k0 * (k0 - 1.) / k1;
    float top = q.y - DISH_Y - .100 * smoothstep(.56, .84, r);
    add(max(belly, top) * .75, GOLD);
    add(ringAt(q, DISH_Y + .096, .835, .026), GOLD);
    add(ringAt(q, DISH_Y - .148, .200, .024), GOLD);
  }
}
#endif

#if KIND > 3
void weight(vec3 q) {
  float r = length(q.xz);
  float waist = .345 + .018 * smoothstep(.12, 0., abs(q.y - .05)) ;
  add(disc(r, q.y, .0, .085, .400, .026), GOLD);
  add(disc(r, q.y, .06, .500, .352, .030), BODY);
  add(ringAt(q, .098, .352, .018), GOLD);
  add(disc(r, q.y, .470, .560, .385, .026), GOLD);
  add(disc(r, q.y, .540, .610, .285, .024), GOLD);
  float neck = mix(.200, .080, smoothstep(.58, .70, q.y));
  add(max(r - neck, abs(q.y - .67) - .09) * .7, GOLD);
  add(ringAt(q, .735, .085, .022), GOLD);
  add(length((q - vec3(0, .865, 0)) * vec3(1., 1.10, 1.)) * .95 - .135, GOLD);
}
#endif

void shapes(vec3 p) {
  vec3 q = p - O;
#if KIND == 1
  post(q);
#elif KIND == 2
  beam(q);
#elif KIND == 3
  pan(q);
#else
  weight(q);
#endif
}

Mat gold(vec3 p, vec3 n) { return warmBrass(vec3(.90, .61, .235), .13, .040, p, n); }
Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return solid(vec3(0), 1., 0.);
#endif
  if (id == INK_) return solid(hex(0x102C2D), .12, .050);
  if (id == NEEDLE) return Mat(KIND_SOLID, hex(0xD8400F), .16, .045, hex(0xD8400F) * .12);
  if (id == JEWEL) return Mat(KIND_SOLID, TURQUOISE, .08, .09, TURQUOISE * .10);
  if (id == PLATE) {
    vec3 q = p - O;
    float a = atan(q.x, -q.y), rr = length(q.xy);
    float k = a / .078;
    float near = abs(k - floor(k + .5)) * .078 * rr;
    float longer = abs(a) < .03 ? .10 : .055;
    if (n.z > .5 && near < .0065 && rr < .885 + longer && rr > .885 && abs(a) < .36) return gold(p, n);
    return solid(hex(0x17393A), .22, .045);
  }
  if (id == BODY) {
#if KIND == 4
    return solid(TURQUOISE * .86, .14, .055);
#else
    return Mat(KIND_SOLID, hex(0xEF901E), .14, .040, hex(0xF27A1E) * .06);
#endif
  }
  return gold(p, n);
}

void camera() {
#if KIND == 1
  vec3 at = O + vec3(0., -1.35, 0.); float tall = 3.90;
#elif KIND == 2
  vec3 at = O + vec3(0., -.28, 0.); float tall = 3.80;
#elif KIND == 3
  vec3 at = O + vec3(0., -1.00, 0.); float tall = 2.30;
#else
  vec3 at = O + vec3(0., .49, 0.); float tall = 1.16;
#endif
  const float far = 36., tip = .150;           // 8.6 degrees from above
  look(at + far * vec3(0., sin(tip), cos(tip)), at, far / tall);
}
