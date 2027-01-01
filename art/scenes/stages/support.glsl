// support, while it is made: a job on the bench, seen from straight above. T
// from 0 to 5: the plate, with a line where each thing belongs; the bolt rises
// out of it; the small parts come and lie down in the order they go back; the
// amber nut turns down the thread; the wrench comes and takes it; it makes the
// last turn, and the last part goes to its place.

vec3 boxHigh;   // round what is there now: empty air costs time
#define BOX_MIN vec3(-2.95, 0., -1.95)
#define BOX_MAX boxHigh
#define POOL vec4(-.25, 0., 0, 3.3)
#define POOL_OVAL vec2(.495, .500)
#define POOL_REACH vec3(.450, .450, .450)
#ifdef LIGHT
#define POOL_FULL .80
#else
#define POOL_FULL .36
#endif
#define KEY_FROM vec3(.80, .74, -.62)
#define RIM_FROM vec3(-1., .46, .5)

#define WRENCH 1
#define NUT 2
#define THREAD 3
#define STEEL 4
#define BRASS_ 5
#define TURQ 6
#define TEAL_ 7
#define INK_ 8
#define PAPER_ 9
#define GROOVE 10
#define PLACE 11

const float TURN = 3.72;      // which way the handle points, on the picture
const float PULL = .80;       // how far the wrench turns the nut at the end
const float BOLT = .66;       // how high the bolt stands

struct Way { vec3 at; float size, turn; };
Way flight(float x, vec3 from, float turn) {
  float s = soft(x);
  return Way(from * fall(x), mix(.18, 1., s), turn * (1. - s));
}
Way parts[10]; Way wrenchWay;
vec2 partAt[10];
float boltUp, boltTurn;
float nutTurn, nutUp, nutSize, handle;

void moments() {
  boltUp = soft(part(T, .06, .94));
  boltTurn = -3.6 * (1. - boltUp);
  for (int i = 0; i < 10; i++) {
    float a = TURN + .62 + float(i) * .5580;
    partAt[i] = vec2(cos(a), sin(a));
    // The last one waits until the wrench has gone past its place.
    float t = i == 9 ? part(T, 4.56, 5.) : part(T, 1. + .076 * float(i), 1.36 + .076 * float(i));
    parts[i] = flight(t, vec3(-.55 * cos(a), 2.0, .55 * sin(a)), 1.8);
  }
  // 3. It comes over the bolt, then goes down with the thread.
  float come = part(T, 2., 2.42), down = part(T, 2.36, 3.);
  down = mix(down, soft(down), .5);
  nutSize = mix(.18, 1., soft(come));
  nutUp = 1.6 * (1. - soft(come)) + .62 * (1. - down) + .02;
  // 5. One long pull.
  float pull = soft(part(T, 4.08, 4.66));
  handle = TURN - PULL * (1. - pull);
  nutUp -= .02 * pull;
  nutTurn = handle - 5.6 * (1. - down) - 1.2 * (1. - soft(come));
  // 4. The wrench comes down behind the nut and slides on to it.
  float w = part(T, 3., 3.66), slide = 1. - soft(part(T, 3.60, 3.94));
  wrenchWay = flight(w, vec3(0, 2.3, 0), .5);
  wrenchWay.size = mix(.20, 1., soft(part(w, 0., .66)));
  wrenchWay.at += .17 * slide * vec3(cos(handle), 0, -sin(handle));

  bool flying = T > 1. && T < 2. || T > 2. && T < 2.42 || T > 3. && T < 3.66 || T > 4.56 && T < 5.;
  boxHigh = vec3(1.95, T <= 0. ? .05 : flying ? 3.0 : T < 3. && T > 2. ? 1.4 : T <= 1. ? .70 : .72, 1.95);
}

float round2(vec2 p, vec2 h, float r) { return rect2(p, h - r) - r; }

// The wrench from above, along its handle: u from the nut outwards.
vec2 alongHandle(vec2 s) {
  vec2 d = vec2(cos(handle), sin(handle));
  return vec2(dot(s, d), dot(s, vec2(-d.y, d.x)));
}
float wrench2(vec2 q) {
  float head = length(q + vec2(.05, 0)) - 1.02;
  // The jaw is as wide as the nut, open away from the handle.
  float tip = min(max(abs(q.y) - .600, q.x), hexagon2(q, .600));
  head = max(head, -tip);
  float half_ = mix(.30, .235, smoothstep(.8, 1.5, q.x));
  float bar = max(abs(q.y) - half_, max(.70 - q.x, q.x - 2.42));
  bar = min(bar, length(q - vec2(2.36, 0)) - .30);
  float hole = length(q - vec2(2.36, 0)) - .135;
  float k = clamp(.5 + .5 * (bar - head) / .22, 0., 1.);
  float d2 = max(mix(bar, head, k) - .22 * k * (1. - k), -tip);
  return max(d2, -hole);
}
void wrench(vec3 p) {
  vec3 m = (p - wrenchWay.at) / wrenchWay.size;
  if (wrenchWay.turn != 0.) m.xz *= rot(wrenchWay.turn);
  vec2 q = alongHandle(vec2(m.x, -m.z));
  float y = m.y, size_ = wrenchWay.size;
  if (skip(box(vec3(q.x - .70, y - .17, q.y), vec3(2.0, .18, 1.06), 0.) * size_)) return;
  float body = extrude(wrench2(q), y - .17, .155, .060);
  float pocket = segment2(q, vec2(1.25, 0), vec2(1.88, 0)) - .105;
  add(max(body, -max(pocket, .275 - y)) * .9 * size_, WRENCH);
  add(extrude(pocket + .012, y - .25, .030, .004) * size_, GROOVE);
}

void nut(vec3 p) {
  vec3 m = (p - vec3(0, nutUp, 0)) / nutSize;
  float y = m.y;
  if (skip((length(vec3(m.xz, y - .24)) - .72) * nutSize)) return;
  vec2 s = vec2(m.x, -m.z);
  vec2 q = vec2(cos(nutTurn) * s.x + sin(nutTurn) * s.y, -sin(nutTurn) * s.x + cos(nutTurn) * s.y);
  float r = length(q);
  float body = extrude(hexagon2(q, .585), y - .24, .235, .020);
  // The corners of a real nut are turned off in a cone.
  body = max(body, (r + (y - .475) * 1.6 - .600) * .53);
  float bore = r - .315;
  add(max(body, -bore) * nutSize, NUT);
  add(extrude(abs(r - .306) - .024, y - .22, .19, .006) * nutSize, THREAD);
}

// The bolt it goes on: a turned end, a six sided hole for the key, a thread.
void bolt(vec3 p) {
  float r = length(p.xz), y = p.y - (BOLT + .04) * boltUp + BOLT + .04;
  if (skip(max(r - .30, y - BOLT - .05))) return;
  float a = atan(p.z, p.x) + boltTurn;
  float turn = abs(fract(y / .075 + a / (2. * PI)) - .5) * .075;
  float body = max(r - .232 - .60 * turn, y - BOLT);
  body = max(body, (r + y - BOLT - .205) * .7);
  vec2 q = p.xz * rot(boltTurn);
  body = max(body, -max(hexagon2(q, .115), BOLT - .13 - y));
  add(body * .75, STEEL);
}

// The small parts. Each lies in its own square, up is away from the nut.
void part(int i, vec2 q, float y) {
  float r = length(q);
  if (i == 0) {
    add(extrude(abs(r - .115) - .050, y - .03, .032, .010), STEEL);
  } else if (i == 1) {
    add(max(extrude(hexagon2(q, .150), y - .06, .065, .012), .075 - r), BRASS_);
  } else if (i == 2) {
    float dome = max(length(vec3(q, y + .10)) - .27, r - .200);
    float cross_ = min(rect2(q, vec2(.115, .026)), rect2(q, vec2(.026, .115)));
    add(max(dome, -max(cross_, .09 - y)) * .9, TURQ);
  } else if (i == 3) {
    // A bolt on its side.
    vec3 k = vec3(q.x, y - .125, q.y);
    add(extrude(hexagon2(k.xy, .125), k.z + .19, .065, .014), STEEL);
    float turn = abs(fract(k.z / .042) - .5) * .042;
    add(cylinder(length(k.xy), k.z - .10, .068 + .35 * turn, .24, .010) * .8, STEEL);
  } else if (i == 4) {
    // A chip.
    vec2 k = abs(q);
    if (k.y > k.x) k = k.yx;
    k.y = abs(k.y - .5 * .088) - .0;
    k.y -= clamp(round((k.y) / .088), 0., 1.) * .088;
    add(extrude(rect2(k - vec2(.235, 0), vec2(.050, .018)), y - .035, .014, .004), BRASS_);
    add(extrude(round2(q, vec2(.205), .02), y - .06, .058, .014), INK_);
    add(cylinder(length(q - vec2(-.12, .12)), y - .118, .030, .006, .002), TURQ);
  } else if (i == 5) {
    float a = atan(q.y, q.x), teeth = .205 + .028 * clamp(cos(a * 12.) * 2.2, -1., 1.);
    add(max(extrude((r - teeth) * .7, y - .065, .065, .012), .070 - r), TEAL_);
    add(extrude(abs(r - .092) - .024, y - .10, .045, .008), BRASS_);
  } else if (i == 6) {
    // A spring.
    vec3 k = vec3(q.x, y - .125, q.y);
    float z = k.z - clamp(round(k.z / .078), -3., 3.) * .078;
    add(length(vec2(length(k.xy) - .098, z + k.x * .10)) * .9 - .024, STEEL);
  } else if (i == 7) {
    // A bearing.
    add(extrude(abs(r - .225) - .030, y - .07, .072, .012), STEEL);
    add(extrude(abs(r - .105) - .028, y - .07, .072, .012), STEEL);
    float w = 2. * PI / 9., a = atan(q.y, q.x);
    a -= round(a / w) * w;
    add(length(vec3(r * cos(a) - .165, r * sin(a), y - .075)) - .044, BRASS_);
  } else if (i == 8) {
    // A switch.
    add(extrude(segment2(q, vec2(0, -.12), vec2(0, .12)) - .150, y - .05, .052, .016), TURQ);
    add(cylinder(length(q - vec2(0, .12)), y - .11, .108, .045, .018), PAPER_);
  } else {
    // A plug.
    add(extrude(round2(q - vec2(0, -.04), vec2(.165, .150), .035), y - .085, .085, .022), PAPER_);
    add(extrude(rect2(q - vec2(0, -.235), vec2(.060, .060)), y - .075, .050, .014), INK_);
    add(box(vec3(abs(q.x) - .080, y - .085, q.y - .175), vec3(.026, .020, .100), .008), BRASS_);
  }
}


// The lines that show where each thing belongs. Each lies inside its thing, so
// the thing covers it.
float place2(int i, vec2 q) {
  float r = length(q);
  if (i == 0) return r - .125;
  if (i == 1) return hexagon2(q, .115);
  if (i == 2) return r - .165;
  if (i == 3) return min(rect2(q - vec2(0, -.19), vec2(.105, .045)), rect2(q - vec2(0, .09), vec2(.050, .235)));
  if (i == 4) return round2(q, vec2(.175), .02);
  if (i == 5) return r - .150;
  if (i == 6) return rect2(q, vec2(.080, .235));
  if (i == 7) return r - .225;
  if (i == 8) return segment2(q, vec2(0, -.12), vec2(0, .12)) - .120;
  return round2(q - vec2(0, -.04), vec2(.135, .120), .02);
}

void shapes(vec3 p) {
  vec2 s = vec2(p.x, -p.z);
  if (T > 0.) bolt(p);
  if (T > 3.) wrench(p);
  if (T > 2.) nut(p);
  float line = 9.;
  for (int i = 0; i < 10; i++) {
    vec2 u = partAt[i], k = s - 1.60 * u;
    vec2 flat_ = vec2(dot(k, vec2(u.y, -u.x)), dot(k, u));
    if (parts[i].at.y > 0.) line = min(line, length(k) > .5 ? length(k) - .4 : abs(place2(i, flat_)));
    if (parts[i].size < .19) continue;
    vec3 m = (vec3(flat_.x, p.y, flat_.y) - vec3(dot(vec2(parts[i].at.x, -parts[i].at.z), vec2(u.y, -u.x)), parts[i].at.y, dot(vec2(parts[i].at.x, -parts[i].at.z), u))) / parts[i].size;
    if (parts[i].turn != 0.) m.xz *= rot(parts[i].turn);
    if (skip((length(vec3(m.xz, m.y - .1)) - .38) * parts[i].size)) continue;
    float before = solidD;
    solidD = 1e5;
    int id = solidId;
    part(i, m.xz, m.y);
    solidD *= parts[i].size;
    if (before < solidD) { solidD = before; solidId = id; }
  }
  if (T < 4.) {
    line = min(line, abs(length(s) - .20));
    if (T < 3.94) {
      vec2 q = vec2(dot(s, vec2(cos(TURN - PULL), sin(TURN - PULL))), dot(s, vec2(-sin(TURN - PULL), cos(TURN - PULL))));
      line = min(line, abs(wrench2(q) + .035));
    }
  }
  if (line < 8.) add(extrude(line - .008, p.y, .004, .001), PLACE);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == WRENCH) return metal(hex(0x9FC4C4), .30);
  if (id == GROOVE) return TEAL_ENAMEL;
  if (id == NUT) return AMBER_ENAMEL;
  if (id == THREAD || id == BRASS_) return warmBrass(hex(0xF1B360), .22, .18, p, n);
  if (id == STEEL) return metal(hex(0xBFD0D0), .24);
  if (id == TURQ) return TURQUOISE_ENAMEL;
  if (id == TEAL_) return TEAL_ENAMEL;
  if (id == PAPER_) return PAPER_ENAMEL;
  if (id == PLACE) return solid(TURQUOISE * .55, .5, .02);
  return INK_ENAMEL;
}

void camera() {
  moments();
  look(vec3(-.30, 11., .02), vec3(-.30, 0., 0.), 2.45);
}
