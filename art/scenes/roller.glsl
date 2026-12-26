// roller: a printer's roller lying across the page, seen from in front. The
// long middle is the same all along, so the page can stretch it.

const vec3 BOX_MIN = O + vec3(-7., -.68, -.68);
const vec3 BOX_MAX = O + vec3(7., .68, .68);
#define ORTHO PIC_H
#define RUBBER 0
#define GOLD 1
#define KNOB 2
#define INK_ 3
#define SHEET 4

float disc(float r, float x, float from, float to, float R, float round_) {
  return cylinder(r, x - .5 * (from + to), R, .5 * (to - from), round_);
}
void shapes(vec3 p) {
  vec3 q = p - O;
  float x = abs(q.x), r = length(q.yz);
  add(disc(r, q.x, -5.02, 5.02, .56, .05), RUBBER);
  // The cap: a thick disc, a step, a collar.
  add(disc(r, x, 4.98, 5.20, .605, .045), GOLD);
  add(disc(r, x, 5.18, 5.30, .50, .035), INK_);
  add(disc(r, x, 5.28, 5.42, .40, .045), GOLD);
  add(disc(r, x, 5.38, 5.80, .115, .02), GOLD);
  add(length(vec2(x - 5.56, r - .125)) - .040, GOLD);
  // The handle: turned, swelling toward its end.
  float u = clamp((x - 5.72) / 1.0, 0., 1.);
  float R = mix(.175, .30, smoothstep(0., .72, u)) - .16 * smoothstep(.80, 1.12, u);
  add(roundMax(r - R, abs(x - 6.24) - .52, .075) * .82, KNOB);
  add(disc(r, x, 5.68, 5.78, .215, .03), GOLD);
  add(length(vec3((x - 6.755) * 1.5, q.yz)) * .8 - .085, GOLD);
#ifdef BOARD
  add(q.z + .60, SHEET);
#endif
}
Mat material(int id, vec3 p, vec3 n) {
#ifdef BOARD
  if (id == SHEET) return solid(vec3(.6), 1., 0.);
#endif
#ifdef BLACK
  return black();
#endif
  if (id == GOLD) return brass(.12);
  if (id == RUBBER) { hazeGain = .25; return enamel(hex(0x13292A) * vec3(.75, 1., 1.), .33, .075); }
  if (id == INK_) return enamel(hex(0x0E2628), .12, .055);
  Mat m = enamel(hex(0xEF901E), .10, .050);
  m.glow = hex(0xF27A1E) * .05;
  return m;
}
void camera() { look(O + vec3(PIC_AT, 20.), O + vec3(PIC_AT, 0.), 20. / PIC_H); }
