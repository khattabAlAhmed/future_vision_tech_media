// plate: the enamel part that drops into a bay: a thick frame with four small
// brass screws round a blank screen that lies a little deeper. KIND is the
// colour: 1 turquoise, 2 amber, 3 coral, 4 cream, 5 teal, 6 ink. The sizes come
// from art/machine-layout.mjs, one set for each kind of bay.

const vec3 BOX_MIN = O + vec3(-PLATE_H, -.45);
const vec3 BOX_MAX = O + vec3(PLATE_H, .06);
#define ORTHO PIC_H
#define FRAME 0
#define SCREEN 1
#define BEAD 2
#define SCREW 3
const float SINK = .115;   // how deep the screen lies

float screenAt(vec2 a) { return rrect(a - SCREEN_C, SCREEN_H, SCREEN_R); }

void shapes(vec3 p) {
  vec3 q = p - O;
  vec2 a = q.xy;
  float o = rrect(a, PLATE_H, PLATE_R), s = screenAt(a);
  float frame = roundMax(o, q.z, .085);
  frame = roundMax(frame, -(s - .02), .045);
  add(max(frame, -q.z - .40), FRAME);
  add(max(max(o + .04, q.z + SINK), -q.z - .38), SCREEN);
  // A hair of brass holds the glass.
  add(length(vec2(s - .005, q.z + SINK - .012)) - .020, BEAD);
  vec2 c = abs(a) - PLATE_H + (a.y > 0. ? vec2(.170) : vec2(.142, .128));
  add(screw(c, q.z + .006, .052, .7 + 1.3 * step(0., a.x) + 2.1 * step(0., a.y)), SCREW);
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return black();
#endif
  windowGain = .9;
  if (id == BEAD) return brass(.16);
  if (id == SCREW) return brass(.20);
  if (id == SCREEN) {
#if KIND == 6
    // Dark glass: it holds a faint leaning pane of the window.
    hazeGain = .12; windowGain = .35; paneGain = .30;
    return enamel(hex(0x0B1A1C) * vec3(.35, .72, .75), .03, .030);
#else
    Mat m = enamel(hex(0xFBF8F1) * .98, .8, 0.);
    m.glow = vec3(.60, .60, .60);
    return m;
#endif
  }
#if KIND == 1
  return enamel(TURQUOISE * .90, .13, .050);
#elif KIND == 2
  Mat m = enamel(hex(0xEF901E), .13, .045);
  m.glow = hex(0xF27A1E) * .06;
  return m;
#elif KIND == 3
  Mat m = enamel(CORAL * .95, .13, .045);
  m.glow = CORAL * .04;
  return m;
#elif KIND == 4
  return enamel(PAPER * .92, .15, .045);
#elif KIND == 5
  return enamel(hex(0x2B7A76), .12, .050);
#else
  hazeGain = .20;
  return enamel(hex(0x16302F) * vec3(.62, 1.02, 1.), .11, .050);
#endif
}

#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  vec2 a = p.xy - O.xy;
  if (id == FRAME && n.z > .9) n.xy += a * vec2(.020, .030) + .010 * vec2(wave(a * 1.7), wave(a * 1.7 + 13.));
  if (id == SCREEN) n.xy += a * vec2(.055, .080) * min(1., 2.7 / PLATE_H.x);
  return n;
}

void camera() { look(O + vec3(0., 0., 20.), O, 20. / PIC_H); }
