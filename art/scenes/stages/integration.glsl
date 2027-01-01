// integration, while it is made: two unlike systems become one. T from 0 to 5:
// the empty bed with its rails; the metal block comes to rest; the glass block
// comes to rest facing it; they slide together on the rails and their sockets
// meet; the key drops half way in; it is pressed flush, and light goes from
// the metal through the joint into the wiring in the glass. RUN sends the light
// round again.

vec3 boxHigh;   // round what is there now: empty air costs time
#define BOX_MIN vec3(-2.04, 0., -1.06)
#define BOX_MAX boxHigh
#define POOL vec4(0, 0., 0, 3.7)
#define POOL_OVAL vec2(.485, .385)
#define POOL_REACH vec3(.450, .50, .340)
#ifdef LIGHT
#define POOL_FULL .80
#else
#define POOL_FULL .30
#endif

#define METAL_ 1
#define BED 2
#define KEY_ 3
#define INLAY 4
#define GLASS 5
#define NODE 6
#define WIRE 7
#define CORE 8
#define PORT 9
#define SIGNAL 10
#define STUD 11
#define MARK 12

const float GAP = .024;     // half the space between the blocks when they meet
const float LOW = .16, TOP = 1.16;
const float APART = .20;    // how far each stands from there at first

// A thing on its way: where it is, how large, how far it is turned.
struct Way { vec3 at; float size, turn; };
Way metalWay, glassWay, keyWay;
float signals, joint, reach;   // the light: on the front, in the joint, how far it has come

Way flight(float x, vec3 from, float turn) {
  float s = soft(x);
  return Way(from * fall(x), mix(.22, 1., s), turn * (1. - s));
}
void moments() {
  metalWay = flight(part(T, 0., .92), vec3(.55, 1.60, -.10), .9);
  glassWay = flight(part(T, 1., 1.92), vec3(.12, 1.65, -.25), -1.1);
  // They leave slowly, meet, and settle with a hair of a knock.
  float slide = part(T, 2.08, 2.80), knock = part(T, 2.80, 3.);
  float off = APART * (1. - slide * slide * (2.2 - 1.2 * slide)) + .016 * sin(PI * knock) * (1. - knock);
  metalWay.at.x -= off;
  glassWay.at.x += off;
  keyWay = flight(part(T, 3., 3.94), vec3(.10, .92, .05), 1.5);
  // Lifted a little, then pressed home.
  float lift = soft(part(T, 4., 4.16)), press = part(T, 4.16, 4.36);
  keyWay.at.y += 1.13 + .07 * lift - (.07 + .195) * press * press;
  signals = part(T, 4.30, 4.55);
  joint = soft(part(T, 4.42, 4.68));
  reach = 2.2 * part(T, 4.55, 4.96);

  bool flying = T > 0. && T < 1. || T > 1. && T < 2. || T > 3. && T < 4.;
  boxHigh = vec3(2.04, T <= 0. ? .20 : flying ? 3.2 : T < 4. ? 1.24 : 1.54, 1.06);
}

// The socket, seen from above: wide at both ends and narrow at the joint.
float bow2(vec2 p) {
  p = abs(p);
  return max(p.x - .66, (p.y - .17 - .46 * p.x) * .908);
}
float square2(vec2 p) {
  return rect2(p - vec2(-.5 * (1.80 + GAP), 0), vec2(.5 * (1.80 - GAP), .94) - .05) - .05;
}
float round2(vec2 p) {
  return max(length(vec2(max(p.x - .86, 0.), p.y)) - .94, GAP - p.x);
}

// Into the space of a thing on its way, turned round its own middle.
vec3 inside(vec3 p, Way way, vec3 middle) {
  vec3 q = (p - way.at - middle) / way.size;
  q.xz *= rot(way.turn);
  return q + middle;
}

void metalBlock(vec3 p) {
  vec3 q = inside(p, metalWay, vec3(-.91, LOW, 0));
  float k = metalWay.size;
  if (skip(box(q - vec3(-.80, .66, 0), vec3(1.06, .54, 1.0), 0.) * k)) return;
  float y = q.y - .5 * (LOW + TOP), h = .5 * (TOP - LOW);
  float bow = bow2(q.xz);
  float socket = max(bow - .012, TOP - .52 - q.y);
  float block = extrude(square2(q.xz), y, h, .035);
  float fin = q.x + 1.40 - clamp(round((q.x + 1.40) / .13), -2., 2.) * .13;
  float slots = max(max(abs(fin) - .034, abs(q.z) - .66), TOP - .30 - q.y);
  add(max(max(block, -socket), -slots) * k, METAL_);
  // A line of brass let into its top, round the socket.
  add(max(extrude(abs(bow - .075) - .016, q.y - TOP, .010, .004), q.x + GAP + .03) * k, INLAY);
  // Ports and signal lamps on its front.
  vec2 f = vec2(q.x + 1.12, q.y - .60);
  f.x -= clamp(round(f.x / .46), 0., 1.) * .46;
  float r = length(f);
  add(extrude(abs(r - .125) - .035, q.z - .94, .034, .010) * k, INLAY);
  add(cylinder(r, q.z - .94, .10, .008, .002) * k, PORT);
  vec2 l = q.xy - vec2(-1.58, .60);
  l.y -= clamp(round(l.y / .15), -1., 1.) * .15;
  add(length(vec3(l, q.z - .925)) * k - .042 * k, SIGNAL);
  // Two pins that guide the glass home.
  vec3 g = vec3(q.x, q.y - .50, abs(q.z) - .74);
  add(cylinder(length(g.yz), g.x, .060, .20, .012) * k, STUD);
}

void glassBlock(vec3 p) {
  vec3 q = inside(p, glassWay, vec3(.95, LOW, 0));
  float k = glassWay.size;
  if (skip(box(q - vec3(.90, .66, 0), vec3(.94, .54, 1.0), 0.) * k)) return;
  float y = q.y - .5 * (LOW + TOP), h = .5 * (TOP - LOW);
  addGlass(max(extrude(round2(q.xz), y, h, .035), -max(bow2(q.xz) - .02, TOP - .54 - q.y)) * k, GLASS);
  if (skip(box(q - vec3(1.0, .62, 0), vec3(.80, .40, .82), 0.) * k)) return;
  vec3 n0 = vec3(.62, .40, .62), n1 = vec3(1.22, .40, .52), n2 = vec3(1.52, .72, .0);
  vec3 n3 = vec3(1.18, .86, -.50), n4 = vec3(.62, .52, -.64), n5 = vec3(1.02, .40, .0);
  float w = min(capsule(q, n0, n1, .026), capsule(q, n1, n2, .026));
  w = min(w, min(capsule(q, n2, n3, .026), capsule(q, n3, n4, .026)));
  w = min(w, min(capsule(q, n5, n1, .026), min(capsule(q, n5, n3, .026), capsule(q, n5, n4, .026))));
  add(w * k, WIRE);
  float d = min(min(length(q - n0), length(q - n1)), min(length(q - n2), length(q - n3)));
  add((min(d, min(length(q - n4), length(q - n5))) - .092) * k, NODE);
}

void shapes(vec3 p) {
  // The bed: a long tray with a rail for each side and a mark where they meet.
  float bed = min(rect2(p.xz - vec2(-.56, 0), vec2(1.44, 1.0) - .06) - .06, length(vec2(max(p.x - .98, 0.), p.z)) - 1.02);
  add(extrude(max(bed, -p.x - 1.98), p.y - .07, .085, .025), BED);
  float rail = max(abs(abs(p.z) - .52) - .030, abs(p.x) - 1.62);
  add(extrude(rail, p.y - .15, .009, .002), INLAY);
  add(extrude(max(abs(p.x) - .012, abs(p.z) - .80), p.y - .15, .009, .002), MARK);

  if (T > 0.) metalBlock(p);
  if (T > 1.) glassBlock(p);
  // The light in the joint.
  if (joint > 0.) add(box(p - vec3(0, .60, 0), vec3(.012, .53, .86), .004), CORE);
  if (T > 3.) {
    vec3 q = inside(p, keyWay, vec3(0));
    float k = keyWay.size, bow = bow2(q.xz);
    add(extrude(bow + .012, q.y, .27, .030) * k, KEY_);
    add(extrude(abs(bow + .10) - .014, q.y - .27, .010, .004) * k, INLAY);
  }
}

// The light that runs out from the joint through the wiring, in soft waves.
float running(vec3 p) {
  float d = length(p - vec3(0, .60, 0));
  float wave = .5 + .5 * cos(2. * PI * (d / 1.05 - RUN / 8.));
  return smoothstep(reach, reach - .30, d) * mix(.10, 1., wave * wave);
}
// It leaves the round end of the glass and falls on the bed and the floor.
float spilled(vec2 q) {
  float d = length(vec2(max(q.x - .86, 0.), q.y)) - .94;
  return smoothstep(1.5, 2.2, reach) * smoothstep(-.2, .9, q.x) * exp(-max(d, 0.) * 3.6);
}
#define FLOOR_GLOW
vec3 floorGlow(vec2 q) {
#ifdef LIGHT
  return vec3(.10, .62, .70) * .10 * spilled(q);
#else
  return vec3(.10, .62, .70) * .30 * spilled(q);
#endif
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == GLASS) {
    // The face at the joint is ground, so it holds the light of the gap.
    if (n.x < -.9 && p.x < glassWay.at.x + GAP + .02 && glassWay.size > .98)
      return Mat(KIND_SOLID, mix(vec3(.42, .56, .56), vec3(1., .46, .12), joint), .4, .04, vec3(1., .46, .12) * .60 * joint);
    return glass(vec3(.72, .94, .95));
  }
  if (id == CORE) return glowing(vec3(1., .56, .18), 2.4 * joint);
  if (id == KEY_) return AMBER_ENAMEL;
  if (id == NODE) {
    Mat m = warmBrass(hex(0xF1B360), .20, .16, p, n);
    if (reach > 0.) m.glow += vec3(1., .46, .12) * .9 * running(p);
    return m;
  }
  if (id == INLAY || id == STUD) return warmBrass(hex(0xF1B360), .20, .16, p, n);
  if (id == WIRE) {
    // Quiet wire until the light comes through it.
    Mat m = TURQUOISE_ENAMEL;
    m.color *= .50;
    if (reach > 0.) m.glow += vec3(.16, .85, .95) * 1.9 * running(p);
    return m;
  }
  if (id == SIGNAL) {
    // They come on from the top down.
    Mat m = TURQUOISE_ENAMEL;
    float row = (.75 - p.y) / .15;
    m.glow += vec3(.16, .85, .95) * 1.4 * part(signals * 3., row, row + 1.);
    return m;
  }
  if (id == MARK) return AMBER_ENAMEL;
  if (id == PORT) return solid(INK_950, .5, .02);
  if (id == BED) {
    Mat m = INK_ENAMEL;
    if (n.y > .5) m.glow += vec3(.08, .50, .56) * .42 * spilled(p.xz);
    return m;
  }
  return TEAL_ENAMEL;
}

void camera() {
  moments();
  look(vec3(4.3, 6.3, 5.0), vec3(.0, .56, .0), 2.28);
}
