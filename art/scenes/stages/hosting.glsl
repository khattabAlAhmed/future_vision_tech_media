// hosting, while it is made: a tower of server slabs built like a Sana'a tower
// house. T from 0 to 5: the plan drawn on the ground; the stones of the base
// are laid; the floors come down one on the other, bare; windows, painted bands
// and brass go on; the white walls of the roofs rise; the windows light, floor
// by floor.

vec3 boxLow, boxHigh;   // round what is there now: empty air costs time
#define BOX_MIN boxLow
#define BOX_MAX boxHigh
#define POOL vec4(0, 0., .4, 5.)
#define POOL_OVAL vec2(.495, .150)
#define POOL_REACH vec3(.450, .50, .105)
#ifdef LIGHT
#define POOL_FULL .40
#else
#define POOL_FULL .30
#endif

#define SLAB 1
#define ALT 2
#define TRIM 3
#define LIGHT_ 4
#define LED 5
#define VENT 6
#define SPACER 7
#define BASE 8
#define FAN 9
#define PULL 10
#define PLAN 11

struct Way { vec3 at; float size, turn; };
Way flight(float x, vec3 from, float turn) {
  float s = soft(x);
  return Way(from * fall(x), mix(.18, 1., s), turn * (1. - s));
}

// The three houses: where each stands, half its size below, how much each
// floor draws in, its floors.
const vec3 HOUSE[3] = vec3[3](vec3(-.12, 0, 0), vec3(1.42, 0, .16), vec3(-1.56, 0, .26));
const vec2 HALF[3] = vec2[3](vec2(.94, .80), vec2(.50, .56), vec2(.40, .52));
const float SHRINK[3] = float[3](.035, .030, .030);
const int FLOORS[3] = int[3](5, 3, 2);

Way stones[4]; Way floors[15];
float fitted[5], painted[5], crowned[3], stepped[3];

void moments() {
  for (int i = 0; i < 4; i++) stones[i] = flight(part(T, .15 * float(i), .50 + .15 * float(i)), vec3(.25 - .16 * float(i), 1.9, -.3), i % 2 == 0 ? .8 : -.8);
  // 2. Bottom to top. The high ones come from the sides, the drawer from the front.
  for (int k = 0; k < 3; k++) for (int i = 0; i < FLOORS[k]; i++) {
    float start = 1. + .148 * float(i) + (k == 0 ? 0. : k == 1 ? .07 : .12);
    float side = i % 2 == 0 ? 1. : -1.;
    vec3 from = k > 0 ? vec3(0, 1.75 - .25 * float(i), .3) : i == 2 ? vec3(-.5, .75, 1.7) : vec3(side * .30 * float(i), 2. - .40 * float(i), .15);
    floors[k * 5 + i] = flight(part(T, start, start + .40), from, side * .7);
  }
  for (int i = 0; i < 5; i++) {
    fitted[i] = spring(part(T, 2.05 + .11 * float(i), 2.42 + .11 * float(i)));
    painted[i] = part(T, 2.10 + .10 * float(i), 2.56 + .10 * float(i));
  }
  // 4. The low houses first, the tower last.
  for (int k = 0; k < 3; k++) {
    float start = 3.02 + (k == 0 ? .38 : k == 1 ? .18 : 0.);
    crowned[k] = soft(part(T, start, start + .36));
    stepped[k] = spring(part(T, start + .24, start + .60));
  }
  boxLow = vec3(-2.10, 0., -1.10);
  boxHigh = vec3(2.15, T <= 0. ? .06 : T < 1. ? 2.3 : T == 1. ? .16 : T < 3. ? 3.4 : 3.50, 1.26);
  if (T > 0. && T < 1.) boxLow.z = -1.4;
  if (T > 1. && T < 2.) { boxHigh.z = 2.3; boxLow.x = -2.15; }
}

// How far a window is lit: floor by floor from below, left before right.
float litAt(vec3 p) {
  float floor_ = clamp(floor((p.y - .08) / .60), 0., 4.);
  float start = 4.04 + .165 * floor_ + .030 * (p.x + 2.);
  float x = part(T, start, start + .15);
  return x * x;
}

// A round topped opening: half width w, height h from its foot at y 0.
float arch2(vec2 p, float w, float h) {
  p.y -= h - w;
  return p.y > 0. ? length(p) - w : max(abs(p.x) - w, -p.y - h + w);
}

// One face of a slab: windows in a row over a strip with lamps and vents.
// `on` is how far they have grown out of the wall.
void face(vec2 u, float z, float w, float h, float count, bool front, float on) {
  float pitch = 2. * (w - .14) / count;
  float i = clamp(round(u.x / pitch + .5 * (count - 1.)), 0., count - 1.) - .5 * (count - 1.);
  float ww = min(.115, pitch * .30), wh = 2. * h - .295;
  vec2 k = vec2(u.x - i * pitch, (u.y + h - .165 - .4 * wh)) / on + vec2(0, .4 * wh);
  float a = arch2(k, ww, wh);
  add(extrude(abs(a - .022) - .020, z / on, .024, .008) * on, TRIM);
  add(extrude(a, z / on, .006, .001) * on, k.y > .54 * wh ? FAN : LIGHT_);
  add(extrude(rect2(k - vec2(0, .54 * wh), vec2(ww, .008)), z / on, .014, .003) * on, TRIM);
  add(extrude(rect2(k - vec2(0, .27 * wh), vec2(.008, .27 * wh)), z / on, .014, .003) * on, TRIM);
  // The strip under them.
  vec2 s = vec2(u.x + w - .13, u.y + h - .075);
  s.x -= clamp(round(s.x / .075), 0., 2.) * .075;
  add(length(vec3(s, z)) - .021 * on, LED);
  // A brass pull at each end, as on a server in its rack.
  vec2 g = vec2(abs(u.x) - w + .045, u.y + .02);
  if (front) add(box(vec3(g, z - .015), vec3(.013, .085, .026) * on, .010 * on), PULL);
  vec2 v = vec2(u.x - w + .13, u.y + h - .075);
  v.x -= clamp(round(v.x / .055), -5., 0.) * .055;
  add(extrude(rect2(v, vec2(.012, .024) * on), z, .004, .001), VENT);
}

void house(vec3 p, int k) {
  int count = FLOORS[k];
  vec2 h0 = HALF[k];
  float top = .10 + float(count) * .60, e = SHRINK[k] * float(count);
  vec3 q = p - HOUSE[k];
  for (int i = 0; i < count; i++) {
    Way way = floors[k * 5 + i];
    if (T < 2. && way.size < .19) continue;
    bool drawer = k == 0 && i == 2;
    float s = float(i) * SHRINK[k], out_ = drawer ? .30 : 0.;
    vec3 h = vec3(h0.x - s, .262, h0.y - s);
    vec3 c = vec3(0, .40 + float(i) * .60, out_);
    vec3 r = (q - c - way.at) / way.size;
    if (T < 2.) r.xz *= rot(way.turn);
    if (skip(box(r - vec3(0, -.02, 0), h + vec3(.04, .09, .04), 0.) * way.size)) continue;
    add(box(r, h, .022) * way.size, i % 2 == 0 ? SLAB : ALT);
    // Brass feet hold it over the floor below.
    vec2 f = abs(r.xz + vec2(0, out_)) - (h0 - e - .12);
    add(cylinder(length(f), r.y + .30, .040, .045, .002) * way.size, SPACER);
    // The rails the open slab runs on.
    if (drawer) add(box(vec3(abs(r.x) - h0.x + .15, r.y + .30, r.z + out_ - h0.y - .10), vec3(.045, .030, .20), .010) * way.size, SPACER);
    float on = fitted[i];
    if (on > 0.) {
      float nx = k == 0 ? 3. : k == 1 ? 2. : 1., nz = k == 0 ? 3. : 2.;
      if (abs(r.x) - h.x < r.z - h.z) face(r.xy, r.z - h.z, h.x, h.y, nx, true, on);
      else face(vec2(-r.z, r.y), abs(r.x) - h.x, h.z, h.y, nz, false, on);
    }
  }
  // The roof: a low wall with a raised step at each corner. It rises out of
  // the floor under it.
  if (crowned[k] <= 0.) return;
  vec3 r = vec3(q.x, q.y - top - .02 + .13 * (1. - crowned[k]), q.z);
  vec2 hr = h0 - e;
  if (skip(box(r - vec3(0, .07, 0), vec3(hr.x, .14, hr.y), 0.))) return;
  add(extrude(abs(rect2(r.xz, hr - .04)) - .035, r.y - .02, .055, .010), TRIM);
  if (stepped[k] <= 0.) return;
  vec2 cr = abs(r.xz) - hr + .085;
  add(box(vec3(cr.x, r.y - .07 + .13 * (1. - stepped[k]), cr.y), vec3(.080, .105, .080), .012), TRIM);
}

void shapes(vec3 p) {
  if (T < 1.) {
    // The plan on the ground: the base, and the three houses on it.
    float line = abs(rect2(p.xz - vec2(0, .02), vec2(1.90, .92)));
    for (int k = 0; k < 3; k++) line = min(line, abs(rect2(p.xz - HOUSE[k].xz, HALF[k] - .04)));
    add(extrude(line - .010, p.y, .006, .001), PLAN);
  }
  if (T > 0.) for (int i = 0; i < 4; i++) {
    Way way = stones[i];
    if (way.size < .19) continue;
    vec3 r = (p - vec3(-1.5 + float(i), .055, .02) - way.at) / way.size;
    r.xz *= rot(way.turn);
    add(box(r, vec3(.4985, .060, 1.02), .012) * way.size, BASE);
  }
  if (T > 1.) for (int k = 0; k < 3; k++) house(p, k);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == LIGHT_ || id == FAN) {
    // Dark panes, until somebody turns the light on behind them.
    float on = litAt(p);
#ifdef LIGHT
    vec3 warm = vec3(1., .52, .13); float bright = .80;
#else
    vec3 warm = vec3(1., .50, .12); float bright = .95;
#endif
    // The half moon over each window is coloured glass, as in the old houses.
    if (id == FAN) { warm = vec3(1., .26, .05); bright = .80; }
    if (on >= 1.) return glowing(warm, bright);
    vec3 dark = id == FAN ? hex(0x5A3A30) : hex(0x1C3536);
    return Mat(KIND_SOLID, mix(dark, warm, on), .12, .06 * (1. - on), warm * bright * on);
  }
  if (id == TRIM) return PAPER_ENAMEL;
  if (id == LED) return TURQUOISE_ENAMEL;
  if (id == PLAN) return AMBER_ENAMEL;
  if (id == VENT) return solid(INK_950 * .7, .5, .02);
  if (id == SPACER || id == PULL) return warmBrass(hex(0xF1B360), .22, .20, p, n);
  if (id == BASE) return INK_ENAMEL;
  if (id == SLAB || id == ALT) {
    bool front = abs(n.z) > .7;
    float u = front ? p.x : p.z, y = mod(.662 - p.y, .60);
    // White bands painted under each roof line, in the old zigzag. The brush
    // goes along the front, then along the side.
    if (T >= 2. && abs(n.y) < .5) {
      int i = int(clamp(floor((p.y - .08) / .60), 0., 4.));
      int k = p.x > .87 ? 1 : p.x < -1.10 ? 2 : 0;
      float along = front ? (p.x - HOUSE[k].x + HALF[k].x) / (2. * HALF[k].x) * .62 : .62 + (HOUSE[k].z + HALF[k].y + .3 - p.z) / (2. * HALF[k].y + .3) * .38;
      float zig = abs(fract(u / .11) - .5) * .055;
      if (along < painted[i] * 1.02 && (abs(y - .062 - zig) < .010 || abs(y - .030) < .0065 || abs(y - .118) < .0065)) return PAPER_ENAMEL;
    }
    if (id == SLAB) return TEAL_ENAMEL;
  }
  return INK_ENAMEL;
}

void camera() {
  moments();
  look(vec3(3.3, .50, 6.4), vec3(.02, 1.66, 0), 1.62);
}
