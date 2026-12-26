// console: what stands on the machine's console, and the shutter of a bay.
// VARIANT 1 a stretch of brass shutter that repeats downward, 2 its foot with a
// pull, 3 the lock, 4 the key's bow, 5 the button standing out, 6 the button
// pressed in, 7 the paper slot. z = 0 is the face they stand on.

#define GOLD 0
#define BRUSHED 1
#define INK_ 2
#define CAP 3
#define HOLLOW 4
#define SHEET 5
#define FACET 6

#if KIND == 1
const vec3 BOX_MIN = O + vec3(-PIC_W, -PIC_H * 1.5, -.3);
const vec3 BOX_MAX = O + vec3(PIC_W, PIC_H * 1.5, .3);
#elif KIND == 2
const vec3 BOX_MIN = O + vec3(-.5 * PIC_W, -.62, -.3);
const vec3 BOX_MAX = O + vec3(.5 * PIC_W, .24, .42);
#elif KIND == 7
const vec3 BOX_MIN = O + vec3(-2.4, -.5, -.9);
const vec3 BOX_MAX = O + vec3(2.4, .5, .3);
#else
const vec3 BOX_MIN = O + vec3(-1.14, -1.14, -.9);
const vec3 BOX_MAX = O + vec3(1.14, KIND == 4 ? 1.44 : 1.14, .75);
#endif

// ---------------------------------------------------------------- shutter
#if KIND < 3
// One slat: a bowed strip that hooks under the one above it.
float slats(vec3 q) {
  float y = q.y / SLAT, i = floor(y);
  float d = 1e4;
  for (int k = -1; k < 2; k++) {
    float at = (q.y - (i + float(k) + .5) * SLAT);
    // a round front, flatter than half a circle
    float R = SLAT * .70;
    float bow = length(vec2(at, q.z + R - .12)) - R;
    float one = roundMax(bow, abs(at) - SLAT * .465, .012);
    // a fine groove near its foot, where it is folded
    d = min(d, max(one, -(length(vec2(at + SLAT * .30, q.z - .055)) - .012)));
  }
  return max(d, -q.z - .12);
}
#endif

// Two shapes that melt into each other over a width of k.
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}

void shapes(vec3 p) {
  vec3 q = p - O;
  vec2 a = q.xy;
  float r = length(a);
#if KIND == 1
  add(slats(q), GOLD);
  add(q.z + .10, HOLLOW);
#elif KIND == 2
  // A heavy bar with a round face, a line of ink enamel in it, a small pull.
  float y = a.y - .02, side = abs(a.x) - .5 * PIC_W;
  float bar = roundMax(abs(y) - .185, length(vec2(y * .72, q.z + .06)) - .26, .03);
  bar = max(bar, -(length(vec2(y - .03, q.z - .205)) - .040));
  add(max(max(bar, side + .004), -q.z - .1), GOLD);
  add(max(length(vec2(y - .03, q.z - .175)) - .032, side + .004), INK_);
  vec2 k = vec2(abs(a.x), a.y + .06);
  float bail = min(segment2(k, vec2(.40, -.02), vec2(.40, -.20)), segment2(k, vec2(0, -.36), vec2(.24, -.36)));
  vec2 c = k - vec2(.24, -.20);
  if (c.x > 0. && c.y < 0.) bail = min(bail, abs(length(c) - .16));
  add(length(vec2(bail, q.z - .24)) - .050, GOLD);
  add(roundMax(length(k - vec2(.40, -.0)) - .098, q.z - .27, .035), GOLD);
#elif KIND == 3
  // The lock: a heavy brass rim, a sunk field of ink enamel, a brass boss with
  // the keyway, and three brass notches: straight up and 50 degrees each way.
  float plate_ = max(roundMax(r - .98, q.z - .13, .075), .745 - r);
  add(max(plate_, -q.z - .5), GOLD);
  add(torus(vec3(a, q.z - .130), .855, .050), GOLD);
  float t = atan(abs(a.x), a.y);
  t = t > radians(25.) ? t - radians(50.) : t;
  vec2 k = r * vec2(sin(t), cos(t)) - vec2(0, .595);
  float notch = segment2(k, vec2(0, -.045), vec2(0, .060)) - .042;
  float way = min(r - .085, max(abs(a.x) - .040, abs(a.y + .11) - .13));
  float field_ = max(q.z - .035 - .05 * smoothstep(.55, .76, r), r - .78);
  add(max(max(field_, -way), -q.z - .5) * .95, INK_);
  add(extrude(notch, q.z - .05, .045, .030), GOLD);
  add(max(max(roundMax(r - .345, q.z - .17, .05), -way), -q.z - .5), BRUSHED);
#elif KIND == 4
  // An old cabinet key: a broad bow of heavy round brass, twice as wide as tall
  // lobes make it, with one open hole and a cusp at its foot.
  vec2 b = vec2(abs(a.x), a.y - .787);
  float outer = smin(length(b - vec2(.150, 0.)), length(vec2(b.x + .150, b.y)), .10) - .340;
  float hole = smin(length(b - vec2(.150, .004)), length(vec2(b.x + .150, b.y - .004)), .10) - .205;
  hole = -smin(-hole, length(b - vec2(0., -.235)) - .085, .05);
  float bow = max(outer, -hole);
  add(roundMax(bow, abs(q.z - .20) - .085, .064) * .9, GOLD);
  // What is seen through the hole is dark, whatever the key stands over.
  add(max(max(outer - .026, q.z - .085), -q.z + .02), INK_);
  // A short collar, and the thick stem that goes down into the lock.
  vec2 st = vec2(length(vec2(a.x, q.z - .19)), a.y);
  add(roundMax(st.x - .178, abs(st.y - .418) - .052, .040), GOLD);
  add(max(st.x - .118, max(a.y - .44, -a.y)), GOLD);
  add(length(vec3(a.x, a.y, q.z - .19)) - .118, GOLD);
  add(roundMax(r - .262, q.z - .13, .04), INK_);
#elif KIND == 5 || KIND == 6
  // A heavy collar, a dark gap, and the cap of amber enamel.
  float flange = roundMax(r - 1.00, q.z - .10, .06);
  float ring = length(vec2(r - .845, q.z - .12)) - .125;
  float d = max(flange, .735 - r);
  add(max(d, -q.z - .5), GOLD);
  add(ring, GOLD);
  add(max(r - .80, abs(q.z + .55) - .1), HOLLOW);
#if KIND == 5
  float top = .52;
#else
  float top = .08;
#endif
  float R = 1.55;
  float dome = length(q - vec3(0, 0, top - R)) - R;
  add(max(roundMax(r - .695, dome, .10), -q.z - .44), CAP);
#else
  // The slot: a wide lip that rolls in to a dark mouth.
  float o = rrect(a, vec2(2.28, .37), .37), m = rrect(a, vec2(1.90, .075), .070);
  float lip = roundMax(o, q.z - .12 + .16 * smoothstep(.26, .0, m), .055);
  lip = roundMax(lip, -m, .035);
  add(max(lip, -q.z - .5) * .9, GOLD);
  add(max(o + .02, abs(q.z + .75) - .1), HOLLOW);
  vec2 s = vec2(abs(a.x) - 2.09, a.y);
  add(roundMax(length(s) - .128, q.z - .124, .018), GOLD);
  add(screw(s, q.z - .124, .085, a.x > 0. ? .4 : -.8), GOLD);
#endif
#ifdef BOARD
  add(q.z, SHEET);
#endif
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BOARD
  if (id == SHEET) return solid(vec3(.6), 1., 0.);
#endif
#ifdef BLACK
  return black();
#endif
  if (id == HOLLOW) return enamel(hex(0x050A0B), .8, 0.);
#if KIND == 1
  // Calm enough to carry a word, and darker where it runs under the lips.
  stripGain = .62;
  Mat s = brass(.23);
  float edge = max(.5 * PIC_W - abs(p.x - O.x), 0.);
  // The lamp is nearer on the left; and rolled brass keeps faint streaks.
  float y4 = mod(p.y - O.y + 40. * SLAT, 4. * SLAT) / (4. * SLAT);
  s.color *= (1.06 - .20 * smoothstep(-.35, .5, (p.x - O.x) / PIC_W)) * (1. + .10 * (hash21(vec2(floor(y4 * 172.), 7.)) - .5));
  s.color *= 1. - .62 * exp(-edge / .10);
  s.glow *= 1. - .62 * exp(-edge / .10);
  return s;
#endif
  if (id == GOLD || id == FACET) return brass(id == FACET ? .16 : .12);
  if (id == BRUSHED) return brass(.20);
  if (id == INK_) return enamel(hex(0x0E2628), .10, .055);

  Mat m = enamel(hex(0xEF901E), .10, .050);
  m.glow = hex(0xF27A1E) * .05;
  windowGain = 3.2;
  return m;
}

#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  vec2 a = p.xy - O.xy;
#if KIND == 1
  // No two slats lie quite the same, but every fifth is the first again.
  float i = mod(floor(a.y / SLAT) + 8., 4.);
  n.y += .030 * (hash21(vec2(i, 3.)) - .5);
  n.x += .05 * a.x / PIC_W;
#endif
  // Turned on a lathe: fine rings spread the light along the radius.
  if (id == BRUSHED && n.z > .9) {
    vec2 w = normalize(a + 1e-5);
    float g = rand2().x + rand2().x - 1.;
    n.xy += w * (g * .42 + .05 * wave(vec2(length(a) * 90., 0.)));
  }
  return n;
}

#if KIND == 5 || KIND == 6
void camera() { vec3 c = O; look(c + vec3(0., 0., 14.), c, 14. / PIC_H); camPos += vec3(PIC_AT, 0.); }
#else
#define ORTHO PIC_H
void camera() { look(O + vec3(PIC_AT, 20.), O + vec3(PIC_AT, 0.), 20. / PIC_H); }
#endif
