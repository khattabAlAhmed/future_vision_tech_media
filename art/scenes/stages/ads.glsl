// ads, while it is made: a great panel at dusk. T from 0 to 5: the ground with
// two marks; the posts grow from their plates and are tied together; the frame
// spreads across them and the bare panel is raised; the picture is pasted up
// strip by strip, then its pieces; a ladder and three lamps, unlit; the lamps
// come on one after the other and the panel pours its light on the ground.

vec3 boxHigh;   // round what is there now: empty air costs time
#define BOX_MIN vec3(-1.80, 0., -.45)
#define BOX_MAX boxHigh
#define POOL vec4(0, 0., .3, 4.8)
#define KEY_FROM vec3(.90, .95, .30)
#define KEY_SOFT .20
// The floor is teal in the dusk, before the lamps come on.
#undef POOL_LIGHT
#define POOL_LIGHT (hex(0x2A5C5C) * .60)
#define POOL_OVAL vec2(.490, .150)
#define POOL_REACH vec3(.450, .50, .105)
#define POOL_FULL .30

#define CASE 1
#define FACE 2
#define LEG 3
#define LADDER 4
#define SHADE_ 5
#define BULB 6
#define SUN 7
#define BOTTLE 8
#define BAR 9
#define CAP 10
#define BUTTON 11
#define DUNE 12
#define ROLL 13
#define SPOT_ 14

const vec3 C = vec3(0, 1.72, 0);
const vec2 H = vec2(1.52, .80);
const float FOOT = .92;       // the lower edge of the frame
const float STRIP = .71;      // the panel is pasted in four of these

struct Way { vec3 at; float size, turn; };
Way flight(float x, vec3 from, float turn) {
  float s = soft(x);
  return Way(from * fall(x), mix(.22, 1., s), turn * (1. - s));
}
Way plates[2]; Way bottleWay, buttonWay, ladderWay;
vec2 posts;                   // how high they stand
float rail, braces;
vec3 frameHalf;               // the frame as it is now: half its sides, and its middle
vec4 pasted;                  // how far down each strip has come
float sunUp, duneUp;
vec2 bars;
vec3 arms, on;                // the lamps: out of the frame, and lit

void moments() {
  // 1. Plates, posts, the rail between them, the two braces.
  plates[0] = flight(part(T, 0., .34), vec3(-.15, 1.5, .2), 0.);
  plates[1] = flight(part(T, .10, .46), vec3(.05, 1.6, .2), 0.);
  posts = .96 * vec2(soft(part(T, .32, .66)), soft(part(T, .44, .78)));
  rail = soft(part(T, .70, .88));
  braces = soft(part(T, .84, 1.));
  // 2. The frame runs from one post over to the other, then goes up.
  float wide = soft(part(T, 1., 1.42)), high = part(T, 1.36, 1.92);
  vec2 ends = vec2(mix(-1.08, -H.x, wide), mix(-.82, H.x, wide));
  frameHalf = vec3(.5 * (ends.y - ends.x), mix(.105, H.y, soft(high) + .015 * sin(PI * part(T, 1.86, 2.))), .5 * (ends.x + ends.y));
  // 3. Four strips of paper from the top down, then the pieces.
  for (int i = 0; i < 4; i++) pasted[i] = soft(part(T, 2. + .10 * float(i), 2.26 + .10 * float(i)));
  duneUp = 1. - soft(part(T, 2.50, 2.66));
  sunUp = 1. - spring(part(T, 2.56, 2.80));
  bottleWay = flight(part(T, 2.62, 2.92), vec3(-.10, .75, 1.10), .7);
  bars = vec2(soft(part(T, 2.66, 2.86)), soft(part(T, 2.74, 2.94)));
  buttonWay = flight(part(T, 2.74, 3.), vec3(.30, .60, 1.10), -.6);
  // 4. The ladder, and the lamps out of the top edge.
  ladderWay = flight(part(T, 3., 3.42), vec3(.05, 1.25, .30), 1.9);
  for (int i = 0; i < 3; i++) arms[i] = spring(part(T, 3.36 + .16 * float(i), 3.66 + .16 * float(i)));
  // 5. One after the other. Each stutters once before it stays.
  for (int i = 0; i < 3; i++) {
    float x = part(T, 4.06 + .28 * float(i), 4.38 + .28 * float(i));
    on[i] = .45 * soft(part(x, 0., .3)) - .25 * soft(part(x, .3, .5)) + .80 * soft(part(x, .5, 1.));
  }
  boxHigh = vec3(1.80, 2.75, .95);
  if (T <= 0.) boxHigh.y = .10;
  if (T > .46 && T <= 1.) boxHigh.y = 1.10;
  if (T > 2.6 && T < 3.) boxHigh.z = 1.40;
}

// How much of the lamps' light is at this height of the panel's width.
float lit(float x) {
  vec3 w = exp(-pow((clamp(x, -1.8, 1.8) - vec3(-.95, 0., .95)) / .52, vec3(2)));
  return dot(w, on) / (w.x + w.y + w.z);
}

#define HAZE
#define HAZE_MIN vec3(-2.2, 0., .1)
#define HAZE_MAX vec3(2.2, 2.7, 1.9)
vec3 haze(vec3 p) {
  // Light falls from the face, outward and down.
  float out_ = p.z / 1.9;
  float across = smoothstep(1.95 - .6 * out_, 1.1 - .5 * out_, abs(p.x));
  float down = smoothstep(2.6 - 1.2 * out_, 1.5 - 1.2 * out_, p.y);
  return hex(0xFF6A48) * .10 * lit(p.x) * across * down * pow(1. - out_, 2.) * (.6 + .8 * noise2(p.xy * 2. + p.z));
}
#define FLOOR_GLOW
vec3 floorGlow(vec2 q) {
  float e = smoothstep(2.1, .7, abs(q.x)) * smoothstep(-.25, .35, q.y) * exp(-max(q.y - .3, 0.) * 1.5) * smoothstep(1.5, .55, q.y);
  return hex(0xFF5A36) * .72 * e * lit(q.x);
}

// Into the space of a thing on its way, turned round its own middle.
vec3 inside(vec3 p, Way way, vec3 middle) {
  vec3 q = (p - way.at - middle) / way.size;
  q.xz *= rot(way.turn);
  return q;
}

void panel(vec3 p) {
  vec3 q = p - vec3(frameHalf.z, FOOT + frameHalf.y, 0);
  vec2 h = frameHalf.xy;
  float open = rect2(q.xy, h - .10);
  float outline = rect2(q.xy, h - .05) - .05;
  add(extrude(max(outline, -max(open, -q.z)), q.z, .12, .025), CASE);
  add(extrude(rect2(q.xy, h - .09), q.z - .03, .03, .0), FACE);
  if (T <= 2.) return;
  // The roll of paper at the foot of each strip that is coming down.
  if (pasted[3] < 1.) for (int i = 0; i < 4; i++) {
    if (pasted[i] <= 0. || pasted[i] >= 1.) continue;
    vec2 r = vec2(q.y - (.70 - 1.40 * pasted[i]), q.z - .105);
    add(cylinder(length(r), q.x - (float(i) - 1.5) * STRIP, .045 * (1.3 - .6 * pasted[i]), .5 * STRIP - .02, .004), ROLL);
  }
  if (T <= 2.5) return;
  if (!skip(box(q - vec3(0, 0, .60), vec3(1.42, .72, .62), 0.))) {
    float inside_ = rect2(q.xy, H - .10);
    vec2 s = q.xy - vec2(-.72, .02 - 1.15 * sunUp);
    add(extrude(max(length(s) - .56, inside_), q.z - .07, .025, .01), SUN);
    float dune = max(inside_, q.y + .56 + .30 * duneUp - .10 * sin(q.x * 1.9 + 2.6));
    add(extrude(dune * .9, q.z - .085, .035, .012), DUNE);
    if (T > 2.62) {
      vec3 k = inside(q, bottleWay, vec3(-.72, -.10, .11));
      float body = rect2(k.xy, vec2(.17, .30) - .08) - .08;
      body = min(body, rect2(k.xy - vec2(0, .36), vec2(.065, .12)));
      add(extrude(body, k.z, .055, .035) * bottleWay.size, BOTTLE);
      add(extrude(rect2(k.xy - vec2(0, .50), vec2(.085, .055) - .015) - .015, k.z, .06, .015) * bottleWay.size, CAP);
    }
    // The lines of words run in from the left.
    if (bars.x > 0.) add(extrude(rect2(q.xy - vec2(.02 + .60 * bars.x, .36), vec2(.60 * bars.x, .045)) - .035, q.z - .07, .03, .012), BAR);
    if (bars.y > 0.) add(extrude(rect2(q.xy - vec2(.02 + .42 * bars.y, .14), vec2(.42 * bars.y, .045)) - .035, q.z - .07, .03, .012), BAR);
    if (T > 2.74) {
      vec3 k = inside(q, buttonWay, vec3(.36, -.28, .07));
      add(extrude(cutRect2(k.xy, vec2(.38, .15), .13), k.z, .035, .012) * buttonWay.size, BUTTON);
    }
  }
}

void legs(vec3 p) {
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? -1. : 1.;
    vec3 q = vec3(p.x - side * .95, p.y, p.z + .06);
    Way way = plates[i];
    vec3 k = (q - way.at) / way.size;
    // A mark on the ground until its plate has come down on it.
    if (way.at.y > 0. || T <= 0.) add(cylinder(length(q.xz), q.y, .17, .006, .001), SPOT_);
    if (T > .10 * float(i)) add(cylinder(length(k.xz), k.y - .03, .20, .035, .012) * way.size, LEG);
    float h = .5 * posts[i];
    if (h > .01) add(cylinder(length(q.xz), q.y - h, .062, h, .004), LEG);
  }
  float x = abs(p.x) - .95;
  if (rail > 0.) add(cylinder(length(p.yz - vec2(.55, -.08)), p.x + .95 * (1. - rail), .024, .95 * rail, .004), LEG);
  if (braces > 0.) add(capsule(vec3(x, p.y, p.z), vec3(-.42, .55, -.08), mix(vec3(-.42, .55, -.08), vec3(0, .86, -.08), braces), .024), LEG);
}

void overhead(vec3 p) {
  // Three lamps lean over the top edge.
  int i = int(clamp(round(p.x / .95), -1., 1.)) + 1;
  float grown = arms[i];
  if (grown <= 0.) return;
  vec3 l = vec3(p.x - float(i - 1) * .95, p.yz - vec2(2.47, 0)) / grown + vec3(0, -.05, 0);
  add(capsule(l, vec3(0, -.05, 0), vec3(0, .10, .20), .018) * grown, LEG);
  add(capsule(l, vec3(0, .10, .20), vec3(0, .09, .34), .018) * grown, LEG);
  vec3 m = l - vec3(0, .06, .40); m.yz *= rot(.5);
  add(max(cylinder(length(m.xz), m.y, .10 - m.y * .5, .06, .01), -cylinder(length(m.xz), m.y + .04, .08 - m.y * .5, .06, .0)) * .8 * grown, SHADE_);
  add((length(m + vec3(0, .02, 0)) - .045) * grown, BULB);
}

void ladder(vec3 p) {
  vec3 s = inside(p, ladderWay, vec3(-1.18, 0, .62));
  float size_ = ladderWay.size;
  s.xz *= rot(.35);
  if (skip(box(s - vec3(0, .37, 0), vec3(.20, .40, .26), 0.) * size_)) return;
  float side = abs(s.x) - (.15 - .05 * s.y);
  add(capsule(vec3(side, s.yz), vec3(0, .0, .20), vec3(0, .72, .02), .016) * size_, LADDER);
  add(capsule(vec3(side, s.yz), vec3(0, .0, -.20), vec3(0, .72, -.02), .013) * size_, LADDER);
  float r = clamp(round(s.y / .15), 1., 4.) * .15;
  add(box(s - vec3(0, r, .20 - r * .25), vec3(.15 - .05 * r, .010, .035), .005) * size_, LADDER);
  add(box(s - vec3(0, .725, 0), vec3(.125, .014, .06), .006) * size_, LADDER);
}

void shapes(vec3 p) {
  legs(p);
  if (T > 1.) panel(p);
  if (T > 3.) { ladder(p); overhead(p); }
}

// Paint that takes the lamps' light, and gives it back as the panel's own.
Mat paint(vec3 color, vec3 bright, float light, float gloss) {
  return Mat(KIND_SOLID, color * .52 * (1. - .90 * light), gloss, .02 * (1. - light), bright * light);
}

Mat material(int id, vec3 p, vec3 n) {
  float k = 1.35, l = lit(p.x);
  if (id == FACE) {
    vec2 q = p.xy - C.xy;
    int i = int(clamp(floor((q.x + 2. * STRIP) / STRIP), 0., 3.));
    // Bare board with the seams of its sheets, until the paper covers it.
    if (T <= 2. || q.y < .70 - 1.40 * pasted[i]) {
      float seam = abs(q.x - round(q.x / STRIP) * STRIP);
      return solid(hex(0x9FAFA8) * .62 * (seam < .007 ? .35 : 1. - .10 * noise2(p.xy * 3.)), .55, .03);
    }
    vec3 c = mix(hex(0xFF7A59), hex(0xF04A28), smoothstep(.2, 1.7, length(q - vec2(-.72, 0))));
    return paint(c, c * k, l, .5);
  }
  if (id == ROLL) return solid(hex(0xE9E2D6), .6, .03);
  if (id == SUN) return paint(AMBER, hex(0xFFB84A) * k * 1.1, l, .5);
  if (id == BAR) return paint(PAPER, PAPER * (n.z > .8 ? 1.06 : .7), l, .5);
  if (id == DUNE) return paint(hex(0xD8432C), hex(0xC8321E) * k * (n.z > .8 ? 1. : 1.5), l, .5);
  if (id == BUTTON) return Mat(KIND_SOLID, TEAL, .35, .04, TEAL * .25 * l);
  if (id == BOTTLE) return Mat(KIND_SOLID, hex(0x2FA9B6), .14, .06, hex(0x2FA9B6) * .10 * l);
  if (id == CAP) return TEAL_ENAMEL;
  if (id == BULB) {
    float o = on[int(clamp(round(p.x / .95), -1., 1.)) + 1];
    return Mat(KIND_SOLID, hex(0xD9D2C4) * (1. - o), .2, .04, hex(0xFFE2B0) * 3. * o);
  }
  if (id == SPOT_) return solid(CORAL * .9, .5, .03);
  if (id == CASE) return solid(INK_900, .32, .05);
  if (id == SHADE_) return TEAL_ENAMEL;
  if (id == LADDER) return TURQUOISE_ENAMEL;
  return BRASS;
}

void camera() {
  moments();
  look(vec3(2.15, .62, 5.4), vec3(.03, 1.32, .15), 1.62);
}
