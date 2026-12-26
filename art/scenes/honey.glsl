// honey: the goods of the sample shop on the Online stores page. VARIANT 1 to 3
// stand on the shop's own pale blue (jar, comb, gift); 11 to 14 are the same
// things and a parcel free in the air, to be cut out; +100 is their black twin.

#define KIND (VARIANT % 10)
#if VARIANT > 100
#define BLACK
#endif
#if VARIANT > 10
#define CUT
#define POOL_GAIN 0.
#define FLOATS
const vec3 O = vec3(0., 7., 0.);
#else
const vec3 O = vec3(0.);
#endif

#if KIND == 1
const vec3 BOX_MIN = O + vec3(-1.0, 0., -1.0);
const vec3 BOX_MAX = O + vec3(1.0, 2.36, 1.0);
#elif KIND == 2
const vec3 BOX_MIN = O + vec3(-1.36, 0., -1.36);
const vec3 BOX_MAX = O + vec3(1.36, 2.36, 1.36);
#elif KIND == 3
const vec3 BOX_MIN = O + vec3(-1.45, 0., -1.35);
const vec3 BOX_MAX = O + vec3(1.45, 2.50, 1.25);
#else
const vec3 BOX_MIN = O + vec3(-1.40, 0., -1.30);
const vec3 BOX_MAX = O + vec3(1.40, 1.62, 1.30);
#endif

#define POOL vec4(.25, 0, .1, 3.3)
#ifdef CUT
#define KEY_FROM vec3(.82, .92, .55)
#else
// The sun stands behind the goods, so the honey lights up and throws its
// amber toward the viewer.
#if KIND == 2
#define KEY_FROM vec3(.84, 1.10, .62)
#else
#define KEY_FROM vec3(.74, 1.15, -.26)
#endif
#endif
#define KEY_SOFT .12

// ---------------------------------------------------------------- the room
#undef GROUND
#undef POOL_LIGHT
#undef POOL_SHADE
#undef AO_SHADE
#ifdef LIGHT
#define GROUND hex(0xBFE0E4)
#define POOL_LIGHT vec3(0)
#define POOL_SHADE .50
#define AO_SHADE .26
#else
#define GROUND INK_950
#define POOL_LIGHT vec3(0)
#define POOL_SHADE 1.
#define AO_SHADE .5
#endif
float lampGain = 1.;
vec3 roomLight(vec3 d) {
  float up = .5 + .5 * d.y;
#ifdef LIGHT
  // Brass sees a warm room, or the blue turns it olive.
  if (lampGain < .95) return mix(vec3(.50, .47, .39), vec3(.95, .94, .87), up);
  return mix(vec3(.40, .52, .54), vec3(.88, .95, .96), up) * (lampGain > 1.5 ? .30 : 1.);
#else
  return mix(vec3(.045, .050, .048), vec3(.200, .230, .225), up);
#endif
}
#define ambient roomLight
#undef KEY_COLOR
#ifdef LIGHT
#if KIND == 2
#define KEY_COLOR (vec3(1., .965, .91) * .95)
#else
#define KEY_COLOR (vec3(1., .965, .91) * 1.10)
#endif
#else
#define KEY_COLOR (vec3(1., .955, .89) * 1.60)
#endif
// Glass only gives back a few parts in a hundred, so it sees brighter lamps
// than metal does: material() says which of the two was just hit.
vec3 shopLamps(vec3 d) {
#ifdef LIGHT
  vec3 c = vec3(1., .98, .95) * 2.4 * lamp(d, onScreen(vec3(.95, .42, .45)), vec2(.17, .80), .10);
  c += vec3(1., .98, .94) * 2.2 * lamp(d, onScreen(vec3(-1., .30, .10)), vec2(.10, .95), .10);
  c += vec3(1., .98, .95) * 1.6 * lamp(d, onScreen(vec3(-.10, 1., .10)), vec2(1.3, .30), .25);
#else
#if KIND == 2
  // The comb's face is turned to the left: a wide lamp would lie flat over
  // every cell, so the honey sees a narrow one.
  vec3 c = lampGain > 1.5 ? vec3(1., .98, .95) * 2.4 * lamp(d, onScreen(vec3(.95, .42, .45)), vec2(.17, .80), .10)
                          : vec3(1., .97, .92) * 3.8 * lamp(d, onScreen(vec3(.95, .46, .60)), vec2(.34, .90), .14);
#else
  vec3 c = vec3(1., .97, .92) * 3.8 * lamp(d, onScreen(vec3(.95, .46, .60)), vec2(.34, .90), .14);
#endif
  c += vec3(1., .82, .58) * 2.4 * lamp(d, onScreen(vec3(-1., .24, .24)), vec2(.13, .95), .12);
  c += vec3(1., .97, .92) * (lampGain > 1.5 ? .7 : 2.4) * lamp(d, onScreen(vec3(-.10, 1., .10)), vec2(1.4, .18), .22);
  if (lampGain < 1.5) c += vec3(1., .90, .74) * .50 * lamp(d, onScreen(vec3(.30, -.05, 1.)), vec2(.85, .42), .60);
#endif
  // A small window high on the left, for the skin of honey in its cells.
#if KIND == 2
  if (lampGain > 1.5) c += vec3(1., .98, .95) * 1.9 * lamp(d, onScreen(vec3(.40, .62, 1.)), vec2(.075, .12), .05);
#endif
  return c * lampGain;
}
#define lamps shopLamps
#define SURROUND
vec3 surround(vec3 d) {
  if (d.y >= 0.) return vec3(1);
  if (lampGain > 1.5) return vec3(.28);
#ifdef LIGHT
  // Brass takes the table's light without its blue.
  if (lampGain < .95) return vec3(1.46, 1.05, .78);
#endif
  return vec3(1);
}

// ---------------------------------------------------------------- the honey
#if KIND == 2
// The drop and its pool are thin, so they drink more to look as deep.
bool inDrop;
#define SOAK (vec3(.30, 1.35, 8.5) * (inDrop ? 3.4 : 1.))
#define SOAK_SHADE vec3(.10, .70, 3.2)
#elif KIND == 3
#define SOAK vec3(.32, 1.95, 8.5)
#define SOAK_SHADE vec3(.06, .55, 2.8)
#else
#define SOAK vec3(.20, 1.18, 5.6)
#define SOAK_SHADE vec3(.04, .36, 1.9)
#endif
#ifdef LIGHT
#define GOLD_ON_FLOOR vec3(1.02, .62, .17)
#define GOLD_AMOUNT .92
// Light that came through the honey and gathered on the ground: a soft pool
// with two brighter folds in it, thrown the way the shadow falls.
float goldFloor(vec2 q) {
#if KIND == 1
  vec2 w = vec2(.943, .333);
  float u = dot(q, w), v = dot(q, vec2(-w.y, w.x));
  float wide = .50 + .10 * u;
  float pool = smoothstep(.55, .95, u) * smoothstep(2.05, 1.05, u) * smoothstep(wide, .12, abs(v));
  float fold = exp(-pow((v - .20 * (u - .7) - .06) / .055, 2.)) + .8 * exp(-pow((v + .34 * (u - .7) + .10) / .050, 2.));
  return pool * (.52 + .48 * min(fold, 1.) * smoothstep(1.8, 1.0, u));
#else
  return 0.;
#endif
}
#endif

#if KIND == 2
#define SOAK_HIDES(id) (id == DISH && inDrop)
#endif
#if KIND == 3
#define SOAK_HIDES(id) (id == SHRED || id == BOX_ || id == LINING || id == RIM)
#endif

#define GLASS_ 1
#define LID 2
#define LABEL 3
#define MARK 4
#define SEAL 5
#define WAX 6
#define CAP 7
#define DISH 8
#define RIM 9
#define BOX_ 11
#define LINING 12
#define SHRED 13
#define RIBBON 14
#define KRAFT 15
#define STRAP 16
#define CLASP 17
#define DROP 18

#ifdef BLACK
void clear_(float d, int id) { add(d, id); }
#else
void clear_(float d, int id) { addGlass(d, id); }
#endif

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float hexR(vec2 p, float r, float c) { return hexagon2(p, r - c) - c; }

// ---------------------------------------------------------------- the jar
// Six sides, round shoulders, 1.66 to the shoulder's top, 2.27 with its lid.
const float HONEY_Y = 1.50;
float softBox(float side, float y, float half_, float low, float high) {
  return extrude(side, y, half_, y > 0. ? high : low);
}
float sixRing(vec2 p, float cell, float at) {
  // Six cells round an empty one.
  float a = atan(p.y, p.x), seg = PI / 3.;
  a -= seg * floor(a / seg + .5);
  vec2 q = length(p) * vec2(cos(a), sin(a)) - vec2(at, 0.);
  return hexagon2(q.yx, cell);
}
void jar(vec3 q, float s, bool dressed) {
  float r = length(q.xz);
  float body = softBox(hexR(q.xz, .80, .13), q.y - .83, .83, .10, .38);
  body = smin(body, cylinder(r, q.y - 1.72, .56, .26, .02), .10);
  float inner = softBox(hexR(q.xz, .705, .10), q.y - .855, .725, .10, .32);
  inner = smin(inner, cylinder(r, q.y - 1.72, .47, .30, .02), .08);
  float level = q.y - HONEY_Y - .035 * smoothstep(-.10, 0., inner);
  float glass_ = max(body, -max(inner, -level));
#ifdef BLACK
  glass_ = body;
#endif
#ifndef BLACK
  // A few small bubbles that never rose.
  if (r < .75 && q.y > .5) {
    float air_ = length(q - vec3(.44, 1.22, .42)) - .026;
    air_ = min(air_, length(q - vec3(.52, 1.05, .30)) - .016);
    air_ = min(air_, length(q - vec3(-.36, 1.33, .46)) - .020);
    air_ = min(air_, length(q - vec3(.10, 1.36, .52)) - .015);
    air_ = min(air_, length(q - vec3(.40, .62, .50)) - .013);
    glass_ = max(glass_, -air_);
  }
#endif
  clear_(glass_ * s * .92, GLASS_);
  soakD = min(soakD, max(inner, level) * s);

  // The lid: fine ridges, a rolled foot, a domed top.
  float a = atan(q.z, q.x);
  float ridge = (.020 * abs(cos(a * 26.)) - .012) * smoothstep(.158, .130, abs(q.y - 1.965));
  float lid = extrude(r - .675 - ridge, q.y - 1.965, .175, .035) * .8;
  float dome = max(length(q - vec3(0, .66, 0)) - 1.60, max(r - .62, 1.95 - q.y));
  lid = min(lid, smin(lid, dome, .03));
  lid = min(lid, torus((q - vec3(0, 1.806, 0)).xzy, .672, .022));
  add(lid * s, LID);
  add(extrude(abs(r - .60) - .045, q.y - 1.752, .020, .010) * s, SEAL);

  // The label lies on the front face; its mark is raised.
  if (dressed) {
    vec3 l = q - vec3(0, .735, .80);
    float sheet = extrude(rect2(l.xy, vec2(.345, .43) - .03) - .03, l.z, .012, .006);
    add(sheet * s, LABEL);
    float m = max(sixRing(l.xy - vec2(0, .035), .067, .148), -sixRing(l.xy - vec2(0, .035), .040, .148));
    add(extrude(m, l.z - .014, .014, .006) * s * .9, MARK);
    // Two cells are full.
    vec2 c0 = l.xy - vec2(0, .035) - .148 * vec2(cos(PI / 3.), sin(PI / 3.));
    vec2 c1 = l.xy - vec2(0, .035) - .148 * vec2(-.5, -.8660254);
    vec2 c2 = l.xy - vec2(0, .035) - .148 * vec2(1., 0.);
    float full = min(min(length(c0), length(c1)), length(c2)) - .034;
    add(extrude(full, l.z - .012, .020, .010) * s, SEAL);
  }
}

// ---------------------------------------------------------------- the comb
#if KIND == 2
const vec3 SLAB = vec3(.94, .94, .30);
const float PITCH = .134;                     // half a cell, wall to wall
const vec3 SLAB_C = vec3(0., 1.045, -.06);
vec3 slabSpace(vec3 p) {
  vec3 q = p - O - SLAB_C;
  q.xz *= rot(-.42);
  q.yz *= rot(.055);
  return q;
}
// The cell a point is in: its middle, and the point as seen from there.
vec2 cellAt(vec2 p, out vec2 id) {
  const vec2 s = vec2(1.7320508, 1.);
  vec2 g = p / (2. * PITCH);
  vec2 a = floor(g / s) + .5, b = floor((g - .5 * s) / s) + 1.;
  vec2 da = g - a * s, db = g - b * s;
  bool first = dot(da, da) < dot(db, db);
  id = first ? a : b + 50.;
  return (first ? da : db) * 2. * PITCH;
}
vec3 wavy(vec3 l) { return vec3(l.xy + vec2(0., .067) + .016 * vec2(sin(l.y * 5. + 1.), sin(l.x * 4.3)), l.z); }
float dishAt(float r) { return .070 + .150 * smoothstep(.86, 1.30, r); }
#endif

// ---------------------------------------------------------------- the gift
#if KIND == 3
const vec3 GIFT = vec3(1.18, .47, .72);
vec3 giftSpace(vec3 p) {
  vec3 q = p - O - vec3(0, 0, .10);
  q.xz *= rot(-.30);
  return q;
}
// Curled strips of paper: rings of flat band, one in each cell of a grid.
float strips(vec3 q, float seed) {
  vec2 g = q.xz / .30;
  vec2 c = floor(g), f = (fract(g) - .5) * .30;
  float h = hash21(c + seed), k = hash21(c.yx + seed + 7.);
  vec3 l = vec3(f.x, q.y - .10 * h - .05 * k, f.y);
  l.xz *= rot(h * 6.283);
  l.yz *= rot(.5 + 1.4 * k);
  float rr = length(l.xy) - .118;
  float band = length(max(abs(vec2(rr, l.z)) - vec2(.001, .024), 0.)) - .006;
  float gap = .15 - max(abs(f.x), abs(f.y));
  return min(band, gap + .03) * .8;
}
#endif

#if KIND == 3
#define SIZE .90
#else
#define SIZE 1.
#endif
void shapes(vec3 p) {
  p = O + (p - O) / SIZE;
  vec3 q = p - O;
#if KIND == 1
  q.xz *= rot(-.12);
  jar(q, 1., true);
#endif

#if KIND == 2
  // A white dish with a brass rim.
  float r = length(q.xz);
  add(max(abs(q.y - dishAt(r)) - .022, r - 1.30) * .80 - .006, DISH);
  add(cylinder(r, q.y - .035, .78, .036, .012), DISH);
  add(torus((q - vec3(0, dishAt(1.30), 0)).xzy, 1.305, .030), RIM);

  vec3 l = slabSpace(p);
  float slab = box(l, SLAB, .03);
  float honey = 1e4;
  if (slab < .30) {
    // Nothing bees build is ruled: the grid bends a little.
    vec2 w = wavy(l).xy;
    vec2 id;
    vec2 c = cellAt(w, id);
    vec2 mid = w - c;
    float wob = hash21(id + 3.), luck = hash21(id * 1.7 + 9.);
    bool ripe = dot(mid, vec2(.74, .62)) + .30 * (wob - .5) > .60;
    float swell = 1. - dot(c, c) / (PITCH * PITCH);
    float hollow = hexR(c, PITCH - .019, .034);
    float d = max(hollow, .022 - abs(l.z));
    add(smin(1e3, max(slab, -d), .01) * .85, WAX);
    if (ripe) add(max(max(hexagon2(c, PITCH - .003), rect2(l.xy, SLAB.xy - .01)), abs(l.z - SLAB.z - .052 * swell + .010 - .004 * noise2(l.xy * 15.)) - .016) * .52, CAP);
    // Honey to just under the rim, its skin a little domed; a few cells are low.
    float low = luck > .90 ? .15 : wob > .75 ? .040 : .010;
    honey = max(box(l, SLAB - vec3(.014, .014, 0.), .02), abs(l.z) - (SLAB.z - low + .020 * swell)) * .80;
  } else {
    add(slab - .06, WAX);
  }
  // One run of honey over the lower edge, and the pool it makes.
  vec3 f = l - vec3(-.36, 0., SLAB.z + .004);
  // It wells out of a cell, runs thin, swells, and hangs over the edge.
  float u = clamp((-f.y - .34) / .56, 0., 1.);
  vec3 way = vec3(.018 * sin(u * 4.), -mix(.34, .90, u), .012 + .028 * u);
  float run = (length((f - way) * vec3(1., 1., 1.1)) - (.034 + .046 * u * u)) * .85;
  run = smin(run, length((f - vec3(.0, -.33, -.02)) * vec3(1., 1., 1.5)) - .078, .07);
  run = smin(run, capsule(f, vec3(.0, -.88, .05), vec3(.0, -.99, .085), .040), .07);
  vec3 g = q - vec3(-.50, .098, .36);
  // The pool is so thin that glass breaks up in it: it is painted deep instead.
  float edge = length(g.xz * vec2(1., 1.40) * (1. + .05 * sin(3. * atan(g.z, g.x) + 1.)));
  float hill = .040 * sqrt(max(0., 1. - edge * edge / .1849)) + .030 * exp(-dot(g.xz + vec2(.02, .16), g.xz + vec2(.02, .16)) * 60.);
  add(max(max(edge - .43, g.y - hill), -.035 - g.y) * .55, DROP);
  run *= .9;
  inDrop = run < honey;
  honey = min(honey, run);
  clear_(honey, GLASS_);
  soakD = honey;
#endif

#if KIND == 3
  vec3 l = giftSpace(p);
  vec3 b = l - vec3(0, GIFT.y, 0);
  float shell = max(box(b, GIFT, .022), -box(b - vec3(0, .12, 0), GIFT - vec3(.065, .06, .065), .02));
  add(shell, BOX_);
  float lip = abs(rect2(l.xz, GIFT.xz - .033)) - .036;
  add(extrude(lip, l.y - 2. * GIFT.y, .020, .010), RIM);
  // The lid leans on the back edge.
  vec3 t = l - vec3(.0, 2. * GIFT.y + .02, -GIFT.z - .06);
  t.yz *= rot(-.20);
  t.y -= .74;
  float lid = max(box(t, vec3(1.23, .74, .10), .022), -box(t - vec3(0, 0, .09), vec3(1.165, .675, .10), .012));
  add(lid, BOX_);
  add(extrude(abs(rect2(t.xy, vec2(1.23, .74) - .033)) - .036, t.z - .10, .016, .010), RIM);
  add(box(t - vec3(0, 0, -.02), vec3(1.16, .67, .016), .004), LINING);
  // Paper strips.
  if (!skip(box(l - vec3(0, .76, 0), GIFT - vec3(.07, .20, .07), 0.))) {
    vec3 w = l - vec3(0, .80, 0);
    float in_ = rect2(l.xz, GIFT.xz - .075);
    add(max(w.y + .10, in_), SHRED);
    add(max(strips(w, 1.), in_), SHRED);
    add(max(strips(w - vec3(.15, .05, .13), 21.), in_), SHRED);
  }
  // Two jars.
  vec3 j = l - vec3(-.53, .50, -.02);
  float s = .60;
  if (!skip(box(l - vec3(0, 1.32, 0), vec3(1.06, .72, .66), 0.))) {
    j = l.x < 0. ? l - vec3(-.52, .66, .05) : l - vec3(.52, .66, -.01);
    j.xz *= rot(l.x < 0. ? .16 : .11);
    jar(j / s, s, true);
    clear_(max(abs(l.x) * -1. + .02, 0.) + 1e2, GLASS_);
  }
  // The ribbon and its bow.
  float out_ = box(b, GIFT + .010, .026);
  add(max(max(out_, -box(b, GIFT - .004, .02)), abs(l.y - .46) - .085), RIBBON);
  vec3 k = l - vec3(0, .46, GIFT.z + .05);
  add(box(k, vec3(.095, .10, .055), .035), RIBBON);
  // Each loop is narrow at the knot, full at its end, and leans out.
  vec3 m = vec3(abs(k.x), k.y, k.z - .06 * smoothstep(.0, .5, abs(k.x)));
  m.xy *= rot(-.30);
  float e = length((m.xy - vec2(.33, 0.)) * vec2(1., 1.35 + 2.2 * smoothstep(.50, .05, m.x))) - .26;
  add(max(abs(e) * .42 - .010, abs(m.z) - .050 - .10 * smoothstep(.02, .40, m.x)) * .85, RIBBON);
  vec3 u = vec3(abs(k.x), k.y, k.z);
  u.xy *= rot(1.02);
  float tail = max(rect2(u.xy - vec2(.30, 0.), vec2(.24, .075)), -(abs(u.y) * .9 + .47 - u.x) );
  add(max(rect2(u.xy - vec2(.30, 0.), vec2(.24, .075)), abs(u.z + .035 - .018 * sin(u.x * 13.)) - .008) * .8, RIBBON);
#endif

#if KIND == 4
  q.xz *= rot(-.50);
  const vec3 B = vec3(1.02, .66, .74);
  vec3 b = q - vec3(0, B.y + .01, 0);
  float d = box(b, B, .020);
  // The top flaps meet along the middle.
  d = max(d, -max(abs(b.z) - .010, B.y - .05 - b.y));
  add(d, KRAFT);
  float s = max(box(b, B + .014, .026), -box(b, B - .01, .02));
  add(max(s, abs(b.x - .34) - .095), STRAP);
  add(box(b - vec3(.34, .10, B.z + .022), vec3(.150, .125, .024), .016), CLASP);
  add(box(b - vec3(.34, .10, B.z + .050), vec3(.060, .090, .016), .012), CLASP);
  add(box(b - vec3(-.42, .02, B.z + .004), vec3(.36, .26, .008), .004), LABEL);
#endif
  solidD *= SIZE; glassD *= SIZE; soakD *= SIZE;
}

#ifdef LIGHT
#define LIT 1.
#else
#define LIT .8
#endif
// The light honey holds: strong toward the lamp, low in the core.
vec3 soakGlow(vec3 p) {
#if KIND == 2
  vec3 l = slabSpace(p);
  if (inDrop) return vec3(1., .40, .004) * .70 * LIT;
  // Light falls in from the upper left and gathers low on the other side of
  // each cell; no two cells are quite alike.
  vec2 id, c = cellAt(wavy(l).xy, id);
  float low = dot(c, vec2(.62, -.78)) / PITCH;
  float mine = .60 + .75 * hash21(id * 1.31 + 5.);
  float gather = .30 + 1.50 * smoothstep(-.30, .95, low);
  return vec3(1.0, .47 + .10 * low, .015) * mine * gather * mix(.7, 1.15, smoothstep(1.1, -1.1, l.x - .7 * l.y)) * LIT;
#else
  vec3 q = p - O;
#if KIND == 3
  float side = .5 - .25 * dot(q, camRight);
#else
  float side = .5 - .5 * dot(q, camRight);
#endif
  return vec3(1.0, .36, .018) * (.03 + .34 * side * side) * LIT;
#endif
}
vec3 behind(vec3 d, vec3 p, int id) {
  float x = dot(d, camRight), y = d.y;
  // A bright sheet behind the honey, as a photographer stands one there.
  float card = .46 + .52 * smoothstep(.45, -.45, x) + .30 * smoothstep(.05, -.50, y);
#ifndef LIGHT
  card *= 1.05;
#endif
#if KIND == 2
  card = inDrop ? 1.25 : card * .40;
#endif
  return vec3(1., .94, .78) * card;
}

Mat gold(vec3 p, vec3 n) {
  lampGain = .92;
#ifdef LIGHT
  // Black cards at the sides and low down, or brass in a white room is orange plastic.
  vec3 r = reflect(normalize(p - camPos), n);
  float side = dot(r, camRight);
  float card = .85 * smoothstep(.50, .88, side);
  card = max(card, .80 * smoothstep(-.34, -.20, side) * smoothstep(.30, .10, side) * smoothstep(.55, .25, r.y));
  card = max(card, .70 * smoothstep(.02, -.35, r.y));
  return metal(mix(vec3(1.02, .70, .275), vec3(.185, .085, .020), card), .13);
#else
  return warmBrass(vec3(.90, .60, .225), .15, .055, p, n);
#endif
}
Mat paper(vec3 c) { return solid(c, .55, .02); }
Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return solid(vec3(0), 1., 0.);
#endif
  lampGain = id == GLASS_ ? 3.2 : 1.;
#if KIND == 2
  if (id == GLASS_ && inDrop) lampGain = 1.6;
#endif
  if (id == GLASS_) return glass(vec3(.93, .985, .97));
  if (id == LID || id == RIM || id == CLASP) return gold(p, n);
  if (id == LABEL) {
#if KIND == 1
    // A fine brass line inside the label's edge.
    vec3 q = p - O;
    q.xz *= rot(-.12);
    float line = abs(rect2(q.xy - vec2(0., .735), vec2(.305, .39)));
    if (line < .0055) return gold(p, n);
#endif
#ifdef LIGHT
    return Mat(KIND_SOLID, vec3(.95, .80, .58), .55, .015, vec3(.17, .10, .055));
#else
    return paper(hex(0xF7EDD8) * .82);
#endif
  }
  if (id == MARK) return gold(p, n);
  if (id == SEAL) return Mat(KIND_SOLID, hex(0xC2410E), .20, .05, hex(0xC2410E) * .10);
#if KIND == 2
  if (id == WAX) {
    vec3 l = slabSpace(p);
    float k = noise2(l.xy * 9. + l.z * 5.);
    return Mat(KIND_SOLID, mix(hex(0xF6CE7E), hex(0xDDA04A), .75 * k), .34, .030, hex(0xE88A1C) * .07);
  }
#endif
#if KIND == 2
  if (id == CAP) {
    vec3 l = wavy(slabSpace(p));
    vec2 id2, c = cellAt(l.xy, id2);
    float k = .65 * hash21(id2 + 2.) + .35 * noise2(l.xy * 14.);
    return Mat(KIND_SOLID, mix(vec3(.92, .60, .25), vec3(.80, .43, .12), k * .8), .46, .022, vec3(.045, .022, .004));
  }
#endif
  if (id == DROP) {
    vec3 g = p - O - vec3(-.50, .098, .36);
    float deep = smoothstep(.43, .08, length(g.xz * vec2(1., 1.40)));
    vec3 c = mix(vec3(.96, .50, .055), vec3(.80, .27, .008), deep);
    return Mat(KIND_SOLID, c, .05, .070, c * .20);
  }
  if (id == DISH) return solid(PAPER * .95, .20, .045);
#ifdef LIGHT
  if (id == BOX_) return solid(TEAL * 1.15, .22, .045);
#else
  if (id == BOX_) return solid(TEAL * 1.12, .28, .018);
#endif
  if (id == LINING) return Mat(KIND_SOLID, hex(0xF6E8CC) * .94, .55, .015, hex(0xF6DDB4) * .10);
  if (id == SHRED) return Mat(KIND_SOLID, hex(0xF5E9D2) * .92, .55, .02, hex(0xF0DDBB) * .10);
  if (id == RIBBON) return Mat(KIND_SOLID, hex(0xF0921E), .34, .022, hex(0xF27A1E) * .06);
  if (id == STRAP) return Mat(KIND_SOLID, hex(0xEE8A16), .34, .016, hex(0xF27A1E) * .05);
  if (id == KRAFT) {
    // The creases where the card was folded, and the brown edge of a flap.
    vec3 q = p - O;
    q.xz *= rot(-.50);
    q.y -= .67;
    float crease = min(abs(q.y - .612), abs(q.y + .612));
    float dark = .16 * smoothstep(.012, .003, crease) * step(abs(n.y), .5);
    if (q.y > .6) dark = .34 * smoothstep(.016, .008, abs(q.z));
    return paper(hex(0xAD7A45) * (1. - dark) * (1. - .05 * noise2(p.xy * 47. + p.z * 31.)));
  }
  return BRASS;
}

void camera() {
#ifdef CUT
#if KIND == 1
  vec3 at = O + vec3(0., 1.05, 0.); float tall = 2.66;
#elif KIND == 2
  vec3 at = O + vec3(0., 1.02, 0.); float tall = 2.94;
#elif KIND == 3
  vec3 at = O + vec3(0., 1.18, 0.); float tall = 2.96;
#else
  vec3 at = O + vec3(0., .66, 0.); float tall = 2.84;
#endif
  look(at + vec3(0., 4.2, 20.), at, length(vec2(4.2, 20.)) / tall);
#else
#if KIND == 1
  vec3 at = vec3(.02, 1.06, 0.);
#elif KIND == 2
  vec3 at = vec3(.02, .98, 0.);
#else
  vec3 at = vec3(.02, 1.10, 0.);
#endif
  look(vec3(.02, 3.35, 11.5), at, 3.78);
#endif
}
