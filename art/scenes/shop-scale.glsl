// A brass balance, almonds against a weight, straight from the front on turquoise.
#define PILE_X0 -1.2
#define PILE_Y0 -1.2
#define PILE_CELL .2
#define PILE_NX 12
#define PILE_NY 12
#define PILE_ROWS 1
#define PILE_SHAPE(q, i) almond(q)
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-2.95, 0., -1.1);
const vec3 BOX_MAX = vec3(2.95, 4.75, 1.15);
#define FLOOR_Y 0.
#define WALL_Z -4.2
#define BRASS_ 1
#define ALMOND_ 2
#define FOOT 3
#define THREAD 4
#define WEIGHT 5
const float ARM = 1.60, BEAM_Y = 3.86, TILT = .035, PAN_Y = 1.10;
float weight(vec3 q, float s) {
  q /= s; float r = length(q.xz);
  float d = extrude(r - .34 + .035 * smoothstep(.0, .5, q.y), q.y - .27, .27, .045);
  d = max(d, -(length(vec2(r - .355, q.y - .43)) - .022));
  d = smin(d, extrude(r - .10, q.y - .57, .06, .02), .06);
  d = smin(d, length(vec3(q.x, (q.y - .735) * 1.12, q.z)) - .155, .05);
  return d * s * .9;
}
void pan(vec3 q) {
  // A shallow bowl, its rim at y = .42, on three threads.
  float r = length(q.xz), s = length(q - vec3(0, 1.42, 0));
  float bowl = smax(abs(s - 1.452) - .020, q.y - .42, .02);
  bowl = min(bowl, length(vec2(r - 1.055, q.y - .425)) - .034);
  add(bowl * .92, BRASS_);
}
void shapes(vec3 p) {
  float ct = cos(TILT), st = sin(TILT);
  // Foot and column.
  float r = length(p.xz);
  float f = extrude(r - .92, p.y - .09, .09, .04);
  float t = extrude(r - .72, p.y - .22, .07, .03);
  add(f, FOOT);
  t = smin(t, extrude(r - .30, p.y - .36, .12, .05), .16);
  float col = r - .085 - .030 * exp(-pow((p.y - 1.05) / .22, 2.)) - .055 * exp(-pow((p.y - 1.05) / .07, 2.)) - .05 * exp(-pow((p.y - 3.35) / .07, 2.));
  t = smin(t, max(col, max(p.y - 3.78, .3 - p.y)), .10);
  t = min(t, length(vec2(r - .105, p.y - 3.60)) - .026);
  // The head: a ring with an almond in it, over the beam.
  vec3 h = p - vec3(0, 4.20, 0);
  t = min(t, (length(vec2(length(h.xy) - .265, h.z)) - .040));
  t = min(t, extrude(max(length(h.xy - vec2(.105, 0)) - .175, length(h.xy + vec2(.105, 0)) - .175), h.z, .030, .012));
  add(t * .85, BRASS_);
  // The beam: thick in the middle, thin and curled at its ends.
  vec3 b = p - vec3(0, BEAM_Y, 0); b.xy = vec2(ct * b.x - st * b.y, st * b.x + ct * b.y);
  float u = clamp(abs(b.x) / ARM, 0., 1.);
  float line = .13 * sin(u * 3.1416) * (1. - .3 * u) ;
  float beam = smax(max(abs(b.y - line) - mix(.115, .036, smoothstep(0., .9, u)), abs(b.x) - ARM), abs(b.z) - .050, .03);
  beam = min(beam, cylinder(length(b.xy), b.z, .15, .085, .02));
  beam = min(beam, length(vec2(length(vec2(abs(b.x) - ARM - .01, b.y + .075)) - .068, b.z)) - .022);
  // The pointer.
  beam = min(beam, max(abs(b.x) - .026 * clamp((b.y + 1.05) / .9, .25, 1.), max(abs(b.z - .10) - .012, max(b.y, -b.y - 1.05))));
  add(beam * .82, BRASS_);
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1. : 1.; vec2 end_ = vec2(s * ARM * ct, BEAM_Y - .145 - s * -1. * ARM * st * -1.);
    end_.y = BEAM_Y - .145 - s * st * ARM * -1. * -1.;
    float low = end_.y - (BEAM_Y - .145) + PAN_Y;
    vec3 q = p - vec3(end_.x, low, 0.);
    float bound = box(q - vec3(0, 1.45, 0), vec3(1.10, 1.50, 1.10), 0.);
    if (skip(bound)) continue;
    pan(q);
    float top = end_.y - low - .04;
    for (int k = 0; k < 3; k++) {
      float a = float(k) * 2.0944 + (i == 0 ? .52 : .52); vec3 foot_ = vec3(cos(a) * 1.05, .42, sin(a) * 1.05);
      add(capsule(q, vec3(0, top, 0), foot_, .0105), THREAD);
      add(length(q - foot_) - .045, BRASS_);
    }
    add(length(q - vec3(0, top, 0)) - .050, BRASS_);
    if (i == 0) { if (q.y < 1.) add(pileOf(q, q.xz), ALMOND_); }
    else { add(weight(q - vec3(-.12, -.005, .05), 1.12), WEIGHT); add(weight(q - vec3(.50, .085, .12), .58), WEIGHT); }
  }
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == WALL_ID || id == FLOOR_ID) {
    // Wall and table are one sheet of paper, bent in a wide curve.
    float a = id == FLOOR_ID ? clamp(1. - (p.z + 4.2) / 2.4, 0., 1.) : 1. - clamp(p.y / 2.4, 0., 1.);
    float k = id == FLOOR_ID ? .5 * a * a : 1. - .5 * a * a;
    return normalize(mix(vec3(0, 1, 0), vec3(0, 0, 1), k));
  }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == BRASS_ || id == WEIGHT || id == FOOT) {
    float old = fbm2(vec2(p.x * 3.1 + p.z * 2., p.y * 3.));
    if (id == WEIGHT) return metal(mix(vec3(.95, .70, .33), vec3(.60, .37, .13), smoothstep(.5, .85, old)), .15);
    if (id == FOOT) return solid(mix(vec3(.135, .050, .022), vec3(.225, .092, .038), noise2(vec2(p.x * 2., p.z * 14. + p.y * 9.))), .22, .05);
    return metal(mix(vec3(.95, .68, .30), vec3(.62, .37, .13), smoothstep(.45, .85, old)), mix(.13, .24, old));
  }
  if (id == THREAD) return metal(vec3(.90, .62, .28), .3);
  if (id == ALMOND_) {
    vec3 q = p - vec3(-ARM * cos(TILT), PAN_Y + ARM * sin(TILT), 0.);
    pileOf(q, q.xz); return solid(almondSkin(pileAt, fract(float(pileId) * .618)) * 1.35, .44, .04);
  }
  // Brass that mirrors turquoise turns green: it gets to see a warmer ground.
  return solid(firstLook ? vec3(.095, .500, .575) : vec3(.42, .40, .33), .75, 0.);
}
#define LAMPS 3
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-6., 7.2, 5.6), vec3(0, 2., 0), 1.5, 1.7, vec3(1., .95, .87) * 26.);
  if (i == 1) return panel(vec3(6.5, 3.6, 4.6), vec3(0, 2., 0), .7, 2.6, vec3(1., .96, .90) * 6.);
  return panel(vec3(0., 8., 1.), vec3(0, 2., -2.), 3.0, 1.0, vec3(1.) * 4.5);
}
vec3 room(vec3 d) {
  // Brass needs something dark to stand out: the studio behind the camera.
  vec3 c = mix(vec3(.20, .19, .15), vec3(.42, .38, .31), smoothstep(-.5, .9, d.y));
  return d.z > .1 ? mix(c, vec3(.045, .036, .028), smoothstep(.1, .5, d.z)) : c;
}
//
vec3 backdrop(vec3 d) { return vec3(.09, .46, .53); }
void camera() {
  look(vec3(0., 4.9, 15.), vec3(0., 2.26, 0.), 2.24);
  sharpAt(vec3(0., 2., .5), .03);
}
