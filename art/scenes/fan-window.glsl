// A half moon window of carved white gypsum with six tall panes that
// open like a fan from the middle of its sill, seen exactly from the front.
// VARIANT 1 is the window in the dusk, its glass dark; 2 to 7 hold only the
// light of one lit pane, from the left.
#define ORTHO 5.3
#define LIT (KIND - 1)
const vec2 MID = vec2(0., -1.73);          // where the panes meet, seen from the picture's middle
const vec3 BOX_MIN = O + vec3(-4.46, -2.62, -.02);
const vec3 BOX_MAX = O + vec3(4.46, 2.58, 1.52);
#undef KEY_FROM
#define KEY_FROM vec3(.95, .95, .46)
#undef KEY_SOFT
#define KEY_SOFT .20
#undef KEY_COLOR
#undef RIM_COLOR
#undef GROUND
#ifdef BLACK
#define GROUND vec3(.6)
#else
#define GROUND vec3(0.)
#endif
#if LIT > 0
#define PANE_ONLY_SEEN
#define KEY_COLOR vec3(0.)
#define RIM_COLOR vec3(0.)
vec3 noRoom(vec3 d) { return vec3(0.); }
#define ambient noRoom
#define lamps noRoom
#else
#define KEY_COLOR (vec3(1., .89, .75) * .66)
#define RIM_COLOR (vec3(.62, .85, 1.) * .10)
vec3 dusk(vec3 d) { return mix(vec3(.052, .047, .041), vec3(.150, .146, .136), .5 + .5 * d.y); }
vec3 duskLamps(vec3 d) {
  vec3 c = vec3(1., .97, .92) * 1.10 * lamp(d, onScreen(vec3(.62, .60, 1.)), vec2(.05, .34), .05);
  c += vec3(.75, .92, 1.) * .55 * lamp(d, onScreen(vec3(-.80, .50, .60)), vec2(.10, .40), .14);
  return c;
}
#define ambient dusk
#define lamps duskLamps
#endif

#define PLASTER_ 0
#define PANE_ 1
#define CORE 2

const float RIM_OUT = 4.12;
const float RIM_IN = 3.50;
const float HALF_ = .2618;      // half of a pane's opening angle, in radians
const vec2 SIDE = vec2(.425, 1.84);
const float ARC = 1.20;

// A tall petal: two straight sides that open from the middle and close in a point.
float petal2(vec2 k) {
  float x = abs(k.x);
  vec2 dir = vec2(sin(HALF_), cos(HALF_)), out_ = vec2(cos(HALF_), -sin(HALF_));
  float side = dot(vec2(x, k.y) - SIDE, out_);
  vec2 c = SIDE - ARC * out_;
  float along = dot(vec2(x, k.y) - SIDE, dir);
  float d = along > 0. ? length(vec2(x, k.y) - c) - ARC : side;
  return max(d, .84 - length(k));
}
// An almond standing upright: half length l, half width w.
float almond2(vec2 k, float l, float w) {
  float R = (l * l + w * w) / (2. * w);
  return length(vec2(abs(k.x) + R - w, k.y)) - R;
}
vec2 turned(vec2 k, float a) { float s = sin(a), c = cos(a); return vec2(dot(k, vec2(s, -c)), dot(k, vec2(c, s))); }

void shapes(vec3 p) {
  vec3 q = p - O;
  vec2 k = q.xy - MID;
  float r = length(k), a = atan(k.y, k.x), z = q.z;
  float under = -k.y;
  // The half moon: a deep rim and a lower ground inside it.
  float moon = roundMax(max(r - RIM_OUT, under), z - .80, .06);
  float bowl = max(r - RIM_IN + .10 * smoothstep(.45, .80, z), .02 - k.y);
  float body = max(moon, -max(bowl, .46 - z));
  // The six panes: a wide slope, a small step, then a deep straight cut.
  float w = PI / 6., i = clamp(floor(a / w), 0., 5.), mid_ = (i + .5) * w;
  vec2 t = turned(k, mid_);
  float pet = petal2(t);
  body = max(body, -(pet - .010 - max(0., z - .22) * .34));
  // A bead along the edge of each pane.
  float ground = max(r - RIM_IN, .02 - k.y);
  add(max(max(length(vec2(pet - .150, z - .452)) - .026, ground), .15 - petal2(t + vec2(0., 0.)) - .03), PLASTER_);
  // Between two panes, near the rim: a blind almond, cut in.
  {
    float j = clamp(round(a / w), 1., 5.) * w;
    vec2 u = turned(k, j) - vec2(0., 2.98);
    float al = almond2(u, .25, .085);
    body = max(body, -max(max(al - .075 + (.46 - z) * .55, .28 - z), z - .52));
  }
  // The rim's carving: a chain of almonds, a bead on each side of it.
  if (abs(r - 3.80) < .34 && k.y > -.05) {
    float n = 26., s = PI / n, b = a - (clamp(floor(a / s), 0., n - 1.) + .5) * s;
    vec2 u = vec2(r - 3.80, b * 3.80);
    float al = almond2(u, .222, .125);
    body = max(body, -max(al + (.80 - z) * .55, .62 - z));
    float al2 = almond2(u, .120, .050);
    add(max(max(al2 - .02 + max(0., z - .66) * .6, z - .755), -z) * .8, PLASTER_);
  }
  add(max(length(vec2(r - 4.035, z - .81)) - .040, -k.y), PLASTER_);
  add(max(length(vec2(r - 3.572, z - .81)) - .036, -k.y), PLASTER_);
  add(max(body, -z) * .74, PLASTER_);

  // The boss where the panes meet: a half flower of small petals.
  {
    float n = 9., s = PI / n, b = (clamp(floor(a / s), 0., n - 1.) + .5) * s;
    vec2 u = turned(k, b);
    float up = .74 + .10 * smoothstep(.1, .5, r) - .16 * smoothstep(.40, .66, r);
    float leaf = max(max(abs(u.x) - .105 * smoothstep(.0, .38, u.y) + 1.2 * max(0., u.y - .50) * max(0., u.y - .50) * 9., r - .655), z - up + abs(u.x) * .8);
    add(max(max(leaf, -k.y - .08), .1 - z) * .6, PLASTER_);
    add(max(roundMax(r - .70, z - .52, .03), -k.y - .08), PLASTER_);
    add(max(length(vec3(k, (z - .60) * 1.1)) - .238, -k.y - .08), PLASTER_);
    add(max(length(vec2(r - .215, z - .725)) - .026, -k.y - .08), PLASTER_);
  }

  // The sill: a slab that comes forward, with a slope on top and a row of teeth under it.
  {
    float x = abs(q.x);
    float slab = roundMax(roundMax(x - 4.42, max(k.y - .02, -k.y - .34), .03), z - 1.30, .05);
    slab = max(slab, (k.y - .02 + (z - .82) * .52) * .88);
    add(max(slab, -z) * .85, PLASTER_);
    float foot = roundMax(roundMax(x - 4.24, abs(k.y + .54) - .24, .03), z - .92, .05);
    float c = q.x - clamp(round(q.x / .33), -12., 12.) * .33;
    foot = max(foot, -max(almond2(vec2(c, k.y + .555), .165, .110) + (.92 - z) * .7, .80 - z));
    add(max(foot, -z) * .8, PLASTER_);
    add(length(vec2(max(x - 4.28, 0.), length(vec2(k.y + .365, z - .93)))) - .045, PLASTER_);
  }

  // The glass, a hair in front of the back, a little domed in its frame.
  add(max(max(pet - .06, z - .17 - .05 * smoothstep(0., -.35, pet)), .02 - z), PANE_);
}

vec3 paneTone(int i) {  // from the left
  return i == 1 || i == 6 ? hex(0xFF6544) : i == 2 || i == 5 ? hex(0xFFA52E) : i == 3 ? hex(0x46C8D8) : hex(0x159086);
}
int paneAt(vec2 k) { return 6 - int(clamp(floor(atan(k.y, k.x) / (PI / 6.)), 0., 5.)); }

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return black();
#endif
  vec3 q = p - O;
  vec2 k = q.xy - MID;
  if (id == PANE_) {
    int i = paneAt(k);
    vec2 t = turned(k, (6.5 - float(i)) * PI / 6.);
    float pet = petal2(t);
    // Hand made glass: streaks along the pane, a few bubbles, deeper at the edge.
    float streak = noise2(vec2(t.x * 7. + 3. * noise2(t * vec2(2., .9) + float(i) * 7.), t.y * 1.1 + float(i) * 13.));
    float fine = noise2(vec2(t.x * 26., t.y * 5.) + float(i) * 31.);
    vec3 c = paneTone(i);
#if LIT > 0
    if (i != LIT) return solid(vec3(0.), .1, 0.);
    vec2 far = (t - vec2(.02, 1.95)) / vec2(.52, 1.05);
    float hot = exp(-dot(far, far)), edge = smoothstep(.0, -.26, pet);
    // Thick at the edge, thin in the middle: the colour deepens the way glass does, by the power.
    float thick = 2.5 - 1.05 * edge - .75 * hot * (.35 + .9 * streak) + .55 * (1. - streak) - .25 * fine;
    vec3 g = pow(c, vec3(max(thick, .55))) * (.50 + .55 * hot) * mix(.50, 1., edge);
    g += vec3(1., .86, .62) * .10 * hot * hot * smoothstep(.45, .9, streak);
    // Bubbles, stretched along the pane.
    for (int j = 0; j < 5; j++) {
      vec2 at = vec2(.52 * (hash21(vec2(float(i) * 3. + float(j), 1.7)) - .5), 1.25 + 1.35 * hash21(vec2(float(i) + 2.3, float(j) * 5.1)));
      float d = length((t - at) / vec2(.024, .040)) / (.6 + .5 * hash21(vec2(float(j), float(i))));
      g *= 1. - .30 * smoothstep(1.15, .95, d) * smoothstep(.55, .95, d);
      g += c * .22 * smoothstep(.7, .1, length((t - at - vec2(-.006, .012)) / vec2(.020, .030)));
    }
    float b = 1.05;
    return Mat(KIND_PANE, c, .1, .0, g * b * 1.12);
#else
    vec3 d = pow(c, vec3(1.25)) * (.050 + .060 * streak + .020 * fine) * mix(.45, 1., smoothstep(.0, -.2, pet));
    Mat m = solid(d + vec3(.0025, .0045, .005), .07, .050);
    // The evening sky lies across all six as one long pale reflection.
    float s = q.x * .80 + q.y * .55 + .22 * noise2(q.xy * 1.3) + .9;
    float band = smoothstep(-.75, -.55, s) * smoothstep(.32, .05, s) + .5 * smoothstep(.45, .52, s) * smoothstep(.80, .70, s);
    m.glow = vec3(.62, .84, .92) * .040 * band * smoothstep(-1.6, 1.8, q.y);
    return m;
#endif
  }
  float f = noise2(q.xy * 7.) * .5 + noise2(q.xy * 23.) * .3 + noise2(q.xy * 71.) * .2;
  vec3 c = hex(0xF6F0E4) * (.80 + .20 * f);
  // Dust lies in the hollows.
  c *= mix(vec3(.80, .76, .70), vec3(1.), smoothstep(.05, .55, q.z));
  return solid(c, .85, 0.);
}

#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  vec2 q = p.xy - O.xy;
  if (id == PLASTER_) { n.xy += .050 * vec2(wave(q * 5.), wave(q * 5. + 9.)) + .055 * vec2(wave(q * 19.), wave(q * 19. + 5.)); }
  else n.xy += .10 * vec2(wave(q * 2.6), wave(q * 2.6 + 7.)) + .05 * vec2(wave(q * 8.), wave(q * 8. + 3.));
  return n;
}

#if LIT > 0
// The light of the lit pane: it hangs a little in front of the glass, as light
// in a dusty room does, so it falls on the carving beside it and on the sill.
#define LAMP
vec3 lampAt(vec3 p, vec2 r, out vec3 to) {
  float a = (6.5 - float(LIT)) * PI / 6., y = .85 + 2.15 * pow(r.y, .62), w = .46 * clamp(y / 2., 0., 1.) * (y > 2. ? sqrt(max(0., 1. - pow((y - 2.) / 1.1, 2.))) : 1.);
  vec2 s = vec2(sin(a), cos(a)), x = vec2(s.x, -s.y);
  vec2 k = vec2(s.y, s.x) * y + x * (r.x * 2. - 1.) * w;
  to = O + vec3(MID + k, .34 + .55 * fract(r.x * 7.31 + r.y * 3.17));
  vec3 d = to - p;
  float l = dot(d, d);
  return pow(paneTone(LIT), vec3(1.25)) * .80 / (l + .16) * exp(-l * .70);
}
vec3 lampOnFloor(vec3 light, vec3 p) { return vec3(0); }
#endif

void camera() { look(O + vec3(0., 0., 20.), O, 20. / 5.3); }
