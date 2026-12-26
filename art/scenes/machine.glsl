// machine: the console of the Custom systems page, from exactly in front.
// VARIANT 1 is the wide one, 2 the tall one for phones; the sizes come from
// art/machine-layout.mjs. +100 is the black twin. Left and right mirror in shape.

#define TALL (KIND == 2)
const float DEEP = 1.30;      // how deep a bay is
const float TAPER = .25;      // how much its walls lean in
const float LEAN = .24;       // the console leans toward you under the line
const vec3 BOX_MIN = O + vec3(BODY_C - BODY_H, -2.5) - vec3(.1, .4, 0.);
const vec3 BOX_MAX = O + vec3(BODY_C + BODY_H, .95) + vec3(.1, .1, 0.);

#define SHELL 0
#define BRASS_ 1
#define SCREW 2
#define STEEL 3
#define RUBBER 4


vec2 bayAt(vec2 a) {
  vec2 b = a - BAYS_C, n = vec2(COLS, ROWS);
  vec2 i = clamp(floor(b / PITCH + .5 * n), vec2(0), n - 1.);
  return b - (i - .5 * (n - 1.)) * PITCH;
}
// `less` makes the mouth smaller all round and keeps its corners round.
float mouthAt(vec2 a, float less) {
  return min(rrect(bayAt(a), BAY_H - less, BAY_R), rrect(a - STRIP_C, STRIP_H - less, BAY_R));
}
float mouthAt(vec2 a) { return mouthAt(a, 0.); }
float outline(vec2 a) { return rrect(a - BODY_C, BODY_H, CORNER); }

float tube(vec2 a, float z, vec2 from, vec2 to, float r) { return length(vec2(segment2(a, from, to), z)) - r; }
float ferrule(vec2 a, float z, vec2 at, vec2 way, float r, float len) {
  vec2 d = a - at;
  float along = dot(d, way), side = dot(d, vec2(-way.y, way.x));
  return extrude(length(vec2(side, z)) - r, along, len, .022);
}

void rail(vec2 a, float g) {
  float z = g - .105;
  float R = RAIL_R, J = RAIL_R * 1.75;
#if TALL
  // One rail down the middle, an arm to each bay, then through the strip.
  float top = BAYS_C.y + PITCH.y, low = STRIP_C.y + STRIP_H.y, x = abs(a.x);
  float d = tube(a, z, vec2(0, top), vec2(0, low), R);
  d = min(d, tube(a, z, vec2(0, LINE_Y), vec2(0, STRIP_C.y - STRIP_H.y), R));
  float y = a.y - BAYS_C.y;
  y -= clamp(round(y / PITCH.y), -1., 1.) * PITCH.y;
  float in_ = .5 * PITCH.x - BAY_H.x;
  d = min(d, tube(vec2(x, y), z, vec2(0), vec2(in_, 0), R));
  d = min(d, length(vec3(x, y, z)) - J);
  d = min(d, ferrule(vec2(x, y), z, vec2(in_ - LIP - .02, 0), vec2(1, 0), J * .92, .045));
  d = min(d, ferrule(a, z, vec2(0, low + LIP + .02), vec2(0, 1), J * .92, .045));
  d = min(d, ferrule(a, z, vec2(0, STRIP_C.y - STRIP_H.y - LIP - .02), vec2(0, 1), J * .92, .045));
  d = min(d, length(vec3(a.x, a.y - LINE_Y, z)) - J);
#else
  // The main rail between the two rows, an arm to each bay, and two that go
  // down through the strip to the line of the console.
  float ty = BAYS_C.y, x = abs(a.x), gx = .5 * PITCH.x;
  float d = tube(vec2(x, a.y), z, vec2(0, ty), vec2(PITCH.x, ty), R);
  float cx = x - clamp(round(x / PITCH.x), 0., 1.) * PITCH.x;
  float y = abs(a.y - ty), up = .5 * PITCH.y - BAY_H.y;
  d = min(d, tube(vec2(cx, y), z, vec2(0), vec2(0, up), R));
  d = min(d, length(vec3(cx, y, z)) - J);
  float low = STRIP_C.y + STRIP_H.y;
  vec2 k = vec2(x - gx, a.y);
  d = min(d, tube(k, z, vec2(0, ty), vec2(0, low), R));
  d = min(d, tube(k, z, vec2(0, LINE_Y), vec2(0, STRIP_C.y - STRIP_H.y), R));
  d = min(d, length(vec3(k.x, k.y - ty, z)) - J);
  d = min(d, length(vec3(k.x, k.y - LINE_Y, z)) - J);
  d = min(d, ferrule(k, z, vec2(0, low + LIP + .02), vec2(0, 1), J * .92, .045));
  d = min(d, ferrule(k, z, vec2(0, STRIP_C.y - STRIP_H.y - LIP - .02), vec2(0, 1), J * .92, .045));
#endif
  add(d, BRASS_);
}

void shapes(vec3 p) {
  vec3 q = p - O;
  vec2 a = q.xy;
  float o = outline(a);
  float f = q.z;
  float body = max(roundMax(o, f, NOSE), -q.z - 2.3);
  // The panel is a sheet of its own, let into the case with a fine seam.
  body = max(body, -extrude(abs(o + BAND) - .028, f, .11, .02));
  // The console: a wedge that leans out toward you under the line.
  float lean = (f - LEAN * (LINE_Y - a.y)) * .9724;
  body = min(body, max(roundMax(max(o + BAND + .055, a.y - LINE_Y), lean, .075), -f - .2));
  float g = f;
  float mouth = mouthAt(a);
  float hole = roundMax(mouthAt(a, TAPER * clamp(-q.z, 0., DEEP)), -(q.z + DEEP), .14) * .96;
  body = max(body, -hole);
  add(body, SHELL);

  // The brass band round it, and the line over the console.
  add(length(vec2(o - .01, q.z + .62) * vec2(1., .55)) - BAND_R, BRASS_);
  if (!skip(max(abs(a.y - LINE_Y), abs(g)) - .1))
    add(max(length(vec2(a.y - LINE_Y, g - .02)) - .058, o + BAND + .06), BRASS_);

  // A lip round every bay: a step, then a round edge.
  if (!skip(max(abs(mouth - .5 * LIP) - LIP, abs(g) - .16))) {
    add(extrude(abs(mouth - .5 * LIP) - .5 * LIP, g - .01, .075, .055), BRASS_);
    add(extrude(abs(mouth - .025) - .035, g + .02, .080, .030), BRASS_);
  }
  if (!skip(max(abs(g - .1) - .16, max(o + .3, -mouth)))) {
    rail(a, g);
#if !TALL
    // Two screws hold the panel, where no rail runs.
    vec2 s = vec2(abs(a.x) - .5 * PITCH.x, a.y - BAYS_C.y - .5 * PITCH.y);
    float turn = a.x > 0. ? .5 : -.9;
    add(screw(s, g, .15, turn), SCREW);
    vec2 t = s * rot(turn);
    add(max(max(abs(t.y) - .028, length(s) - .132), abs(g - .020) - .012), RUBBER);
#endif
  }

  // In every bay: two contact pins and the rail a part slides home on.
  vec2 m = bayAt(a), h = BAY_H;
  bool inStrip = rrect(a - STRIP_C, STRIP_H, BAY_R) < rrect(m, BAY_H, BAY_R);
  if (inStrip) { m = a - STRIP_C; h = STRIP_H; }
  if (!skip(max(max(abs(m.x) - h.x, abs(m.y) - h.y) + .2, abs(q.z + 1.05) - .5))) {
    float z = q.z + DEEP;
    float u = inStrip ? 0. : .10;
    vec2 pin = vec2(abs(m.x) - .235, m.y + h.y - .60 + u);
    if (inStrip) pin.y = m.y;
    float r = length(pin);
    add(extrude(r - .072, z, .38, .04), BRASS_);
    add(extrude(rrect(vec2(m.x, pin.y), vec2(.44, .155), .155), z, .09, .03), RUBBER);
    add(torus(vec3(pin, z - .10), .102, .020), BRASS_);
    // The two guides stand along the side walls.
    vec2 k = vec2(abs(m.x) - h.x + .60, m.y);
    float run = inStrip ? .13 : h.y - .72;
    float bar = segment2(k, vec2(0, -run), vec2(0, run));
    add(length(vec2(bar, z - .16)) - .060, BRASS_);
    add(extrude(rrect(k, vec2(.13, run + .13), .13), z, .06, .03), RUBBER);
  }

  // Two short feet.
  vec3 t = vec3(abs(q.x) - (TALL ? BODY_H.x - 1.9 : BODY_H.x - 2.6), q.y - BODY_C.y + BODY_H.y + .06, q.z + 1.0);
  if (!skip(max(length(t.xz) - .9, abs(t.y) - .4))) {
    float r = length(t.xz), W = TALL ? .62 : .78;
    add(cylinder(r, t.y + .02, W, .20, .05), BRASS_);
    add(torus((t + vec3(0, .035, 0)).xzy, W + .01, .030), BRASS_);
  }
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return black();
#endif
  vec3 q = p - O;
  paneGain = 0.;
  if (id == BRASS_) return brass(.13);
  if (id == SCREW) return brass(.18);
  if (id == RUBBER) return enamel(hex(0x0B1719), .35, .04);
  float mouth = mouthAt(q.xy);
  if (mouth < .03 && q.z < -.05) {
    if (n.z > .7) return enamel(hex(0x12302F), .26, .040);
    return enamel(TEAL * .80, .24, .045);
  }
  // The lamp stands near the upper left corner, so its light falls off.
  float far = dot(q.xy - BODY_C, vec2(.6, -.8)) / length(BODY_H);
  hazeGain = n.z < .8 ? .62 : .26;
  paneGain = n.z < .8 ? 0. : q.y < LINE_Y ? .66 : .92;
  return enamel(TEAL * vec3(.66, .86, .87) * (1. - .26 * far), .08, .060);
}

// Enamel is never quite flat: the panel is a little crowned, and it ripples.
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  vec3 q = p - O;
  if (id == SHELL && n.z > .85 && mouthAt(q.xy) > .02) {
    n.xy += (q.xy - BODY_C) / vec2(46., 46.);
    vec2 k = q.xy * 1.1;
    n.xy += .0055 * vec2(wave(k * .6), wave(k * .6 + 17.)) + .0022 * vec2(wave(k * 5.), wave(k * 5. + 9.));
  }
  return n;
}

void camera() { look(O + vec3(0., 0., 92.), O, 92. / PIC_H); }
