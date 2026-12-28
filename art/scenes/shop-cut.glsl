// One diamond cut in two, very close. Thin leaves, ground almonds, syrup.
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-2.9, -.20, -3.0);
const vec3 BOX_MAX = vec3(3.1, 1.5, 2.9);
#define FLOOR_Y -.20
#define PLATE 4
const vec2 DISH = vec2(.10, -.10);
#define PASTRY 1
#define NUT 2
#define CRUMB 3
#define SYRUP vec3(.40, 2.7, 15.)
#define HIGH 1.12

// One half in its own space: its cut face looks to +z, it stands on y = 0.
const int LEAVES = 25;
// Which leaf a height belongs to, warped so that no leaf is flat.
float leafAt(vec3 p, float seed) {
  float b = noise2(vec2(p.x * 1.3 + seed * 7., 3.)) - .5, c = noise2(vec2(p.x * 2.9 + seed * 3., p.y * 5.5)) - .5;
  float d = noise2(vec2(p.x * 9. + seed, p.y * 13.)) - .5, z = noise2(vec2(p.z * 2.3 + seed * 5., p.x)) - .5;
  return p.y / HIGH * float(LEAVES) + 1.4 * b + 2.5 * c + .95 * d + .8 * z;
}
// Where ground nuts lie: two beds between the leaves.
float bed(float leaf) { return max(smoothstep(8.0, 8.8, leaf) * smoothstep(16.0, 15.2, leaf), 0.); }
float grit(vec3 p, float s, out float tone) {
  vec3 q = p * s, c = floor(q); float best = 9.; tone = 0.;
  for (int i = 0; i < 8; i++) {
    vec3 g = c + vec3(i & 1, (i >> 1) & 1, i >> 2) - .5; g = floor(g + step(.5, fract(q)) * 1. - .5 + .5);
    vec3 h = vec3(hash31(g), hash31(g + 3.1), hash31(g + 8.7)), o = g + .5 + (h - .5) * .7 - q;
    // A chopped nut: flat broken faces, no two alike.
    vec3 a1 = normalize(h - .5), a2 = normalize(cross(a1, vec3(.3, .8, .5) - h.zxy)), a3 = cross(a1, a2);
    float w = .17 + .27 * hash31(g + 5.);
    float r = max(max(abs(dot(o, a1)) * 1.25, abs(dot(o, a2))), max(abs(dot(o, a3)) * .85, length(o) * .90)) - w;
    if (r < best) { best = r; tone = hash31(g + 1.3); }
  }
  return best / s;
}
float sideOf(vec3 p) {
  // The outline from above: a diamond cut through the middle, seen on its cut.
  vec2 a = vec2(abs(p.x), -p.z);
  float s = dot(a, vec2(.6, .8)) - .70;
  s = smax(s, abs(p.x) - 1.06, .10);
  return s;
}
float half_(vec3 p, float seed) {
  float s = sideOf(p), face = p.z;
  float dome = HIGH + .10 * (noise2(p.xz * 1.7 + seed * 9.) - .5) + .05 * (noise2(p.xz * 4.7 + seed * 4.) - .5) - .16 * smoothstep(-.45, .02, s);
  float d = smax(smax(s, p.y - dome, .07), face, .012);
  if (d < .16) {
    float leaf = leafAt(p, seed), k = floor(leaf), f = fract(leaf);
    float nuts = bed(leaf);
    float ragged = hash21(vec2(k, seed)) * .4 + .9 * noise2(vec2(p.x * 7. + k * 7.3, k * 2.1 + seed)) - .15;
    float thin = pow(abs(f - .5) * 2., 2.2);
    float near = smoothstep(-.12, -.01, max(face, s));
    float cutIn = (.075 * thin + .095 * ragged - .03) * (1. - nuts);
    if (nuts > .01) { float tone, t2; float fine = grit(p + seed, 42., tone), big = grit(p + seed, 13., t2); cutIn = mix(cutIn, .018 + .75 * clamp(fine, -.02, .022) - (t2 > .64 ? .030 * smoothstep(.02, -.015, big) : 0.) + .030 * (noise3(p * 6. + seed) - .5), nuts); }
    d += near * cutIn;
    float up = smoothstep(.10, .0, abs(p.y - dome));
    d -= up * (.024 * (noise2(p.xz * 6. + seed * 5.) - .5) + .010 * (noise2(p.xz * 19. + seed) - .5));
    // Flakes that came loose at the top edge.
    d = min(d, max(max(abs(p.y - dome - .02 - .10 * smoothstep(-.25, 0., face) * noise2(vec2(p.x * 3., seed))) - .008, s + .05 + .1 * noise2(p.xz * 5.)), face + .02 - .10 * noise2(vec2(p.x * 4.1, seed + 2.))));
  }
  return max(d, -p.y) * .55;
}
// The front half faces us, turned a little. The back one lies on its side.
vec3 toA(vec3 p) { vec3 q = p - vec3(-.30, .0, .62); q.xz = turn(q.xz, .10); return q; }
vec3 toB(vec3 p) {
  vec3 q = p - vec3(.98, .0, -.62); q.xz = turn(q.xz, .78);
  return q;
}
float drop(vec3 p) {
  // Syrup that ran down the face and stands on the plate.
  vec3 a = toA(p);
  float run = 1e3;
  for (int i = 0; i < 2; i++) {
    float x = i == 0 ? .30 : i == 1 ? -.46 : .72, low = i == 0 ? .30 : i == 1 ? .62 : .76, w = i == 0 ? .050 : .036;
    float x2 = x + .03 * sin(a.y * 5. + float(i));
    float y = clamp(a.y, low, HIGH - .02);
    float d = length(vec3(a.x - x2, a.y - y, a.z - .010)) - w * (.75 + .25 * smoothstep(low + .5, low, a.y));
    d = smin(d, length((a - vec3(x2, low - .015, .035)) * vec3(1., .78, 1.)) - w * 1.65, .06);
    run = min(run, d);
  }
  return run;
}
float pool(vec3 p) {
  vec2 q = p.xz - vec2(.20, .92);
  float r = length(q * vec2(.62, 1.35)) + .10 * noise2(q * 2.3) + .03 * noise2(q * 7.);
  float r2 = length(p.xz - vec2(1.02, 1.22)) * .9 + .02 * noise2(q * 9.);
  float d2 = smin(r - .52, r2 - .085, .03);
  // It stands up on the plate: a fat round edge, a skin that swells to the middle.
  float swell = .100 * smoothstep(.02, -.46, d2);
  return length(vec2(max(d2 + .105, 0.), max(p.y - swell, 0.))) - .100;
}
void shapes(vec3 p) {
  vec2 dq = p.xz - DISH; float dr = length(dq);
  float lift = .17 * smoothstep(1.9, 2.75, dr);
  add(smax(abs(p.y + .050 - lift) - .050, dr - 2.72, .06) * .9, PLATE);
  vec3 a = toA(p), b = toB(p);
  float ba = box(a - vec3(0, .58, -.42), vec3(1.16, .70, .60), .0);
  if (!skip(ba)) add(half_(a, .31), PASTRY);
  float bb = box(b - vec3(0, .58, -.42), vec3(1.16, .70, .60), .0);
  if (!skip(bb)) add(half_(b, .77), PASTRY);
  // Crumbs and slivers in front.
  if (p.y < .3) {
    vec2 c = floor(p.xz / .23); float h = hash21(c), h2 = hash21(c + 4.4);
    vec2 o = (c + .5) * .23 + (vec2(h, h2) - .5) * .10;
    float s = h2 > .60 ? .012 + .035 * h * h : 0.;
    float gap = .0215 + max(.115 - max(abs(p.x - (c.x + .5) * .23), abs(p.z - (c.y + .5) * .23)), 0.);
    vec3 q = p - vec3(o.x, s * .7, o.y); q.xz = turn(q.xz, h * 6.); q.xy = turn(q.xy, (h2 - .8) * 2.);
    if (s > 0.) add(min((length(q * vec3(.8, 1.9, 1.1)) - s) * .5, gap), CRUMB); else add(gap, CRUMB);
  } else add(p.y - .2, CRUMB);
  addLiquid(drop(p) * .8);
  if (p.y < .2) addLiquid(max(pool(p), -p.y - .02) * .7);
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == PASTRY) { vec3 q = p * 38.; return n + (vec3(noise3(q), noise3(q + 9.), noise3(q + 19.)) - .5) * .22; }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == PASTRY) {
    vec3 a = toA(p), b = toB(p), q = a; float seed = .31;
    if (max(sideOf(a), a.z) > .09) { q = b; seed = .77; }
    float bakeWet = 0.;
    float leaf = leafAt(q, seed), f = fract(leaf), k = floor(leaf), nuts = bed(leaf);
    float outside = smoothstep(-.16, .0, sideOf(q));
    float up = smoothstep(.35, .8, n.y) * smoothstep(HIGH - .30, HIGH - .12, q.y);
    float bake = fbm2(q.xz * 2.6 + seed * 13.);
    // A leaf is pale inside, golden at its skin; the lowest have drunk the syrup.
    float skin = pow(abs(f - .5) * 2., 1.4);
    vec3 c = mix(vec3(.900, .640, .270), vec3(.640, .270, .050), clamp(skin * .9 + .25 * (hash21(vec2(k, seed)) - .5), 0., 1.));
    c = mix(c, vec3(.700, .300, .055), .55 * smoothstep(.45, .05, q.y / HIGH));
    c = mix(c, vec3(.560, .200, .030), smoothstep(.80, .97, q.y / HIGH));
    c = mix(c, vec3(.560, .185, .025), outside * .8);
    if (nuts > .02) {
      // Almonds ground fine and bound with syrup, small bits of pistachio among them.
      float tone, t2; float g = grit(q + seed, 42., tone), big = grit(q + seed, 13., t2);
      vec3 nut = mix(vec3(.68, .39, .145), vec3(.46, .21, .058), tone * tone);
      nut = tone > .90 ? vec3(.36, .15, .045) : nut;
      nut = mix(nut, vec3(.36, .150, .032), smoothstep(-.002, .016, g) * .75);
      if (t2 > .64) nut = mix(nut, mix(vec3(.31, .36, .070), vec3(.46, .47, .15), fract(t2 * 37.)), smoothstep(.006, -.004, big));
      nut *= .84 + .32 * noise3(q * 5. + seed);
      c = mix(c, nut, nuts); bakeWet = nuts;
    }
    vec3 top = mix(vec3(.80, .36, .055), vec3(.50, .125, .012), clamp(bake * 1.5 - .25, 0., 1.));
    c = mix(c, top, up);
    return solid(c, mix(mix(.36, .20, bakeWet), .11, up), mix(mix(.035, .055, bakeWet), .065, up));
  }
  if (id == PLATE) {
    float r = length(p.xz - DISH) + .010 * noise2(p.xz * 5.);
    vec3 c = CREAM * (.80 + .10 * noise2(p.xz * 3.));
    c = mix(c, vec3(.045, .30, .34), smoothstep(.030, .018, abs(r - 2.44)) + smoothstep(.014, .006, abs(r - 2.33)));
    return solid(c, .13, .05);
  }
  if (id == CRUMB) return solid(mix(vec3(.80, .46, .13), vec3(.55, .22, .04), hash21(floor(p.xz / .23))), .45, .04);
  // A table of dark red lacquer that melts into the room.
  float g = fbm2(p.xz * 1.3), far = smoothstep(-1.5, -7., p.z);
  Mat m = solid(mix(vec3(.150, .010, .018), vec3(.105, .006, .012), g) * (1. - far), .30, .04 * (1. - smoothstep(-2.6, -4.5, p.z)));
  m.glow = far * vec3(.060, .0062, .0085);
  return m;
}
#define LAMPS 3
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-4.6, 3.4, 2.2), vec3(0, .6, 0), .9, 1.3, vec3(1., .88, .70) * 42.);
  if (i == 1) return panel(vec3(4.8, 3.0, 3.6), vec3(0, .6, 0), 1.6, 1.6, vec3(1., .93, .84) * 3.5);
  return panel(vec3(-.6, 5.0, -4.8), vec3(0, 1., 0), 2.4, 1.0, vec3(1., .84, .62) * 15.);
}
vec3 room(vec3 d) {
  vec3 c = mix(vec3(.09, .035, .03), vec3(.22, .18, .14), smoothstep(-.1, .9, d.y));
  // A window low behind the plate, for the syrup to mirror.
  vec2 s = d.xy / max(-d.z, .05) - vec2(-.02, .56);
  float w = d.z < 0. ? smoothstep(.02, -.02, rect2(s, vec2(.15, .13))) * smoothstep(.006, .014, abs(s.x)) : 0.;
  // And a long lamp over the camera: a bright line on every fat edge.
  float over = d.z > 0. ? smoothstep(.05, .10, d.z) * smoothstep(.62, .52, d.z) * smoothstep(.40, .30, abs(d.x + .10)) * step(0., d.y) : 0.;
  // The same window higher up: the swollen skin of the pool shows it whole.
  w += smoothstep(.76, .80, d.y) * smoothstep(.965, .945, d.y) * smoothstep(.26, .22, abs(d.x + .08)) * smoothstep(.010, .022, abs(d.x + .08)) * step(d.z, 0.) * 4.;
  return c + vec3(3.4, 2.9, 2.2) * w + vec3(5.5, 4.9, 4.0) * over;
}
vec3 backdrop(vec3 d) {
  return mix(vec3(.060, .0062, .0085), vec3(.030, .0035, .005), smoothstep(-.02, .30, d.y));
}
void camera() {
  look(vec3(.10, 3.75, 7.0), vec3(.02, .50, .0), 2.05);
  camShift = vec2(0., .085);
  sharpAt(vec3(-.2, .6, .62), .15);
}
