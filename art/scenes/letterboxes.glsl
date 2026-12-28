// Three brass letter boxes in the wall of the entrance, at night, straight on.
// VARIANT 1 the wall with its one lamp above; 2 only the light in the middle box.
// WIDE_ is the width of the picture in units, PITCH how far the boxes stand apart.
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-6.2, -1.9, 0.);
const vec3 BOX_MAX = vec3(6.2, 1.25, .75);
#define WALL_Z 0.
#define BRASS_ 1
#define FLAP 2
#define DARK_ 3
#define PANE_ 4
#define STONE_ 5
#define SCREW 6
#define RECESS 7
const vec2 HALF = vec2(.86, .80);
int whichBox(float x) { return int(clamp(floor(x / PITCH + .5), -1., 1.)); }
float arch(vec2 p, vec2 h) { // a half moon on a straight sill
  float r = h.x; return max(length(vec2(p.x, max(p.y + h.y - (2. * h.y - r), 0.))) - r, -p.y - h.y);
}
void shapes(vec3 p) {
  vec3 q = p; q.x -= PITCH * float(whichBox(p.x));
  float b = box(q - vec3(0, 0, .22), vec3(.98, .92, .34), 0.);
  if (!skip(b)) {
    // A rim that lies on the plaster, and the body that comes out of it.
    float rim = extrude(rect2(q.xy, HALF + .035) - .03, q.z - .03, .045, .02);
    float face = extrude(rect2(q.xy, HALF - .09) - .05, q.z - .13, .13, .045);
    // A sunk panel, with a bead round it.
    float sunk = rect2(q.xy - vec2(0, -.02), HALF - .175) - .03;
    face = smax(face, -extrude(sunk, q.z - .27, .035, .012), .012);
    face = min(face, length(vec2(sunk + .012, q.z - .240)) - .016);
    float slot = rect2(q.xy - vec2(0, .375), vec2(.50, .070)) - .015;
    face = max(face, -extrude(slot, q.z - .25, .16, .01));
    vec2 w = q.xy - vec2(0, -.22);
    float win = arch(w, vec2(.235, .165));
    face = max(face, -extrude(win, q.z - .25, .12, .01));
    add(min(rim, face) * .92, BRASS_);
    // Frames of the slot and of the window.
    float fr = extrude(abs(slot - .035) - .024, q.z - .250, .030, .014);
    fr = min(fr, extrude(abs(win - .030) - .024, q.z - .250, .030, .014));
    float bars = min(abs(w.x) - .008, abs(length(w + vec2(0, .165)) - .13) - .007);
    fr = min(fr, extrude(max(bars, win), q.z - .205, .012, .005));
    add(fr * .92, BRASS_);
    add(max(slot, abs(q.z - .10) - .01), DARK_);
    add(extrude(win - .01, q.z - .170, .010, .004), PANE_);
    // The flap hangs on a pin over the slot and stands open by a finger.
    vec3 f = q - vec3(0, .455, .285); f.yz = turn(f.yz, .16);
    float flap = extrude(rect2(f.xy + vec2(0, .085), vec2(.515, .088)) - .012, f.z, .014, .010);
    float al = max(length(f.xy + vec2(.075, .085)) - .105, length(f.xy + vec2(-.075, .085)) - .105);
    flap = smin(flap, extrude(al, f.z - .012, .010, .008), .012);
    add(flap * .9, FLAP);
    float pin = max(length(f.yz) - .022, abs(f.x) - .53);
    pin = min(pin, max(length(f.yz) - .032, abs(abs(f.x) - .40) - .045));
    add(pin * .9, FLAP);
    // The lock at the lower right: a round plate with a keyhole.
    vec2 k = q.xy - vec2(.47, -.30);
    float key = min(length(k - vec2(0, .026)) - .030, max(abs(k.x) - .014 - .12 * max(-k.y - .01, 0.), abs(k.y + .026) - .044));
    float lock = extrude(length(k * vec2(1.25, 1.)) - .105, q.z - .252, .026, .012);
    add(max(lock, -extrude(key, q.z - .25, .06, .003)) * .8, FLAP);
    add(extrude(key - .004, q.z - .232, .010, .002), DARK_);
    vec2 c = abs(q.xy) - HALF + .115;
    float sc = max(length(vec3(c, (q.z - .245) * 1.7)) - .040, -max(abs(turn(c, float(whichBox(p.x)) + sign(q.x) * 1.1 + q.y).x) - .006, .262 - q.z));
    add(sc * .55, SCREW);
  }
  // The foot of the wall: rows of cut stone that stand out a little.
  float row = floor((p.y + 1.02) / .46), off = mod(row, 2.) * .55 + row * .13;
  float X = (p.x + off) / 1.36, col = floor(X); vec2 u = vec2((fract(X) - .5) * 1.36, p.y + 1.02 - (row + .5) * .46);
  float h = hash21(vec2(col, row)), top = -1.02;
  if (p.y < -.80) {
    float s = rect2(u, vec2(.68, .23) - .022 - .010 * h) - .012;
    vec4 t = textureLod(stone, p.xy * .22 + h, 0.);
    float d = extrude(s, p.z - .0, .135 + .035 * h, .035) + .010 * t.x + .028 * clamp(t.z, 0., 1.);
    if (p.y > top) d = max(d, .02 + p.y - top);
    add(min(d * .7, max(p.z + .02, -9.) * 0. + 9.), STONE_);
    add(max(p.z - .06, p.y - top + .02), RECESS);
  } else add(max(p.y + .95, .0) + .02, STONE_);
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == WALL_ID) {
    float e = .02; vec2 u = p.xy + 3.;
    #define PL(v) (fbm2((v) * 1.1) * 1.3 + fbm2((v) * 4.3) * .30 + fbm2((v) * 15.) * .05)
    float a = PL(u), b = PL(u + vec2(e, 0)), c = PL(u + vec2(0, e));
    return n + vec3(a - b, a - c, 0.) / e * .11;
  }
  if (id == BRASS_ || id == FLAP) {
    // Hands and years: hardly a dent, and a crown that lets the light run over it.
    vec3 q = p; q.x -= PITCH * float(whichBox(p.x));
    float e = .02; vec2 u = p.xy * 2.1; float a = fbm2(u), b = fbm2(u + vec2(e, 0)), c = fbm2(u + vec2(0, e));
    return n + vec3((a - b) / e * .030 + q.x * .06, (a - c) / e * .030 + q.y * .09, 0.) + vec3(0., (noise2(vec2(p.x * 3., p.y * 210.)) - .5) * .030, 0.);
  }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  vec3 q = p; int w = whichBox(p.x); q.x -= PITCH * float(w);
  if (id == BRASS_ || id == FLAP || id == SCREW) {
    float old = fbm2(p.xy * 1.9 + 9.) * .8 + .2 * fbm2(p.xy * 8.);
    float inner = rect2(q.xy, HALF - .20);
    // Polished where it stands out, dull in its corners.
    float dull = clamp(smoothstep(.40, .85, old) * .60 + .45 * smoothstep(.0, -.05, inner) * smoothstep(-.16, -.02, inner) + (p.z < .12 ? .35 : 0.), 0., 1.);
    if (id == FLAP) dull *= .35;
    if (n.z < .85) dull *= .45;
#if VARIANT == 2
    // Its own light falls on the brass: as a satin face takes it.
    return solid(mix(vec3(.62, .40, .15), vec3(.30, .17, .06), dull), .4, .05);
#endif
    return metal(mix(vec3(1., .70, .32), vec3(.50, .29, .11), dull), mix(.20, .38, dull));
  }
  if (id == DARK_) return solid(vec3(.004), .8, 0.);
  if (id == PANE_) {
#if VARIANT == 2
    float g = noise2(q.xy * 9.);
    if (w == 0) return glowing(vec3(1., .72, .36), 1.5 * (.75 + .35 * g) * (1.1 - .9 * length(q.xy - vec2(0, -.28))));
#endif
    return solid(vec3(.018, .030, .032), .08, .06);
  }
  if (id == STONE_ || id == RECESS) {
    vec4 t = textureLod(stone, p.xy * .22, 0.), b = textureLod(stone, p.xy * .05 + .4, 1.);
    vec3 c = mix(vec3(.20, .165, .125), vec3(.34, .29, .225), clamp(.5 + .2 * t.w + .25 * b.x, 0., 1.));
    return solid(id == RECESS ? c * .5 : c, .65, .03);
  }
  float g = fbm2(p.xy * .8 + 4.), stain = fbm2(vec2(p.x * 2.2, p.y * .5 + 7.));
  vec3 c = mix(vec3(.50, .435, .350), vec3(.66, .59, .49), g) * (.82 + .3 * stain);
  c *= 1. - .35 * smoothstep(-.70, -1.05, p.y);
  return solid(c, .85, .0);
}
#if VARIANT == 1
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-.9, 4.3, 2.9), vec3(0, -.2, 0), 1.3, .42, vec3(1., .82, .58) * 21.);
  return panel(vec3(3., 2., 9.), vec3(0, 0, 0), 4., 2.4, vec3(1., .84, .62) * .16);
}
vec3 room(vec3 d) {
  // The hall behind us: lit from above, its far wall takes the light softly.
  vec3 c = mix(vec3(.018, .016, .014), vec3(.40, .30, .185), smoothstep(-.22, .42, d.y - .12 * d.x));
  return c * (d.z > 0. ? 1. : .25);
}
#else
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return ball(vec3(0., -.24, .42), .05, vec3(1., .62, .28) * 60.);
  return ball(vec3(0., -.45, 1.1), .12, vec3(1., .62, .28) * 9.);
}
vec3 room(vec3 d) { return vec3(0); }
#endif
vec3 backdrop(vec3 d) { return vec3(0); }
void camera() {
  look(vec3(0., .30, 30.), vec3(0., -.05, 0.), 30. / (WIDE_ / ASPECT));
  camF = vec3(0, 0, -1); camR = vec3(1, 0, 0); camU = vec3(0, 1, 0); camPos = vec3(0., .55, 30.); camShift = vec2(0., (MID_Y - .55) / (WIDE_ / ASPECT));
}
