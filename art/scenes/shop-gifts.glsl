// Three boxes with ribbons, one on the other, on honey yellow in clear sun.
#include "shop.glsl"
#include "shop-pattern.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-2.2, 0., -2.2);
const vec3 BOX_MAX = vec3(2.6, 4.75, 2.5);
#define FLOOR_Y 0.
#define BOXES 1
#define RIBBON 2
#define ALMOND_ 3
int boxNo; vec3 boxAt_;
vec3 inBox(vec3 p, int i) {
  vec3 q = p - (i == 0 ? vec3(0, .62, 0) : i == 1 ? vec3(-.10, 1.24 + .52, .04) : vec3(.10, 2.28 + .36, .02));
  q.xz = turn(q.xz, i == 0 ? .42 : i == 1 ? .74 : .30);
  return q;
}
vec3 sizeOf(int i) { return i == 0 ? vec3(1.48, .62, 1.18) : i == 1 ? vec3(1.02, .52, .92) : vec3(.62, .36, .62); }
// A loop of ribbon standing on its edge: y along its width.
float loop_(vec3 p, float len, float tall, float wide) {
  // A drop shape in the xy plane, thin, `wide` in z.
  float t = clamp(p.x / len, 0., 1.);
  float s = pow(t, .70), half_ = tall * 2. * sqrt(max(s * (1. - s), 0.)) * smoothstep(-.1, .45, t);
  float edge = abs(abs(p.y - .10 * t) - half_) * .62;
  edge = max(edge, max(-p.x, p.x - len));
  edge = min(edge, length(vec2(p.x - len + .02, p.y - .10)) - .03);
  float w = wide * (.50 + .50 * smoothstep(.0, .5, t));
  return smax(edge - .013, abs(p.z) - w, .015) * .7;
}
void shapes(vec3 p) {
  for (int i = 0; i < 3; i++) {
    vec3 q = inBox(p, i), h = sizeOf(i);
    float b = box(q, h + .06, 0.);
    if (skip(b)) continue;
    // The lid sits over the box, a little wider.
    float lid = h.y * (i == 0 ? .42 : .46), body = box(q + vec3(0, .02, 0), h - vec3(.035, .02, .035), .02);
    float top = box(q - vec3(0, h.y - lid * .5, 0), vec3(h.x, lid * .5, h.z), .022);
    float d = min(body, top);
    add(d, BOXES);
    float rw = i == 0 ? .17 : i == 1 ? .135 : .095;
    float over = box(q, h + vec3(.012, .012, .012), .02);
    float cross_ = min(abs(q.x + (i == 1 ? .28 : 0.)) - rw, abs(q.z) - rw);
    if (i == 1) cross_ = abs(q.x + .28) - rw;
    add(smax(over, cross_, .008), RIBBON);
  }
  // The bow on the top box.
  vec3 q = inBox(p, 2) - vec3(0, .375, 0); q.xz = turn(q.xz, .5);
  float bb = box(q - vec3(0, .28, 0), vec3(1.0, .42, .62), 0.);
  if (!skip(bb)) {
    float d = 9.;
    for (int k = 0; k < 4; k++) {
      vec3 w = q; float a = k < 2 ? .18 : 1.25; if (k == 1) { w.xz = -w.xz; } if (k == 2) a = -.95; if (k == 3) { a = 2.45; }
      w.xz = turn(w.xz, a); w.xy = turn(w.xy, k < 2 ? -.42 : -.60);
      d = min(d, loop_(w - vec3(.02, .06, 0), k < 2 ? .72 : .56, k < 2 ? .19 : .16, .135));
    }
    d = min(d, box(q - vec3(0, .10, 0), vec3(.085, .10, .115), .06));
    // Two tails that run over the edge of the lid.
    for (int k = 0; k < 2; k++) {
      vec3 w = q; w.xz = turn(w.xz, k == 0 ? -1.15 : 2.15);
      float y = .055 + .055 * sin(w.x * 9. + float(k)) * smoothstep(0., .3, w.x);
      d = min(d, smax(max(abs(w.y - y) * .8 - .010, abs(w.z - .03 * sin(w.x * 6.)) - .10), max(-w.x, w.x - .60 + .5 * abs(w.z)), .01) * .75);
    }
    add(d, RIBBON);
  }
  // Four almonds at its foot.
  float ab = box(p - vec3(1.35, .1, 1.62), vec3(.95, .12, .62), 0.);
  if (!skip(ab)) for (int i = 0; i < 4; i++) {
    float k = float(i); vec3 w = p - (i == 0 ? vec3(.72, .072, 1.72) : i == 1 ? vec3(1.18, .072, 1.98) : i == 2 ? vec3(1.62, .072, 1.40) : vec3(1.95, .072, 1.82));
    w.xz = turn(w.xz, k * 2.1 + .4);
    add(almond(w / .20) * .20, ALMOND_);
  }
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == BOXES) { vec3 q = p * 60.; return n + (vec3(noise3(q), noise3(q + 9.), noise3(q + 19.)) - .5) * .03; }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  int i = p.y < 1.245 ? 0 : p.y < 2.285 ? 1 : 2;
  if (id == ALMOND_) return solid(vec3(.50, .235, .085) * (.75 + .5 * noise3(p * vec3(20.))), .46, .04);
  if (id == RIBBON) {
    vec3 c = i == 0 ? CREAM : i == 1 ? HONEY * vec3(1.02, .95, .9) : vec3(.60, .022, .055);
    vec3 q = inBox(p, i); float w = noise3(vec3(q.x, q.y, q.z) * 90.);
    return solid(c * (.94 + .1 * w), .24, .07);
  }
  if (id == BOXES) {
    vec3 q = inBox(p, i), h = sizeOf(i);
    vec2 u = abs(n.y) > .7 ? q.xz : dot(abs(n - vec3(0, n.y, 0)), vec3(1)) > 0. && abs(abs(q.x) - h.x) < abs(abs(q.z) - h.z) ? q.zy : q.xy;
    if (i == 0) return solid(SEA, .42, .045);
    if (i == 1) return solid(pattern(u / .62 + vec2(.5, .3), CREAM, POMEGRANATE * 1.15, SEA, HONEY), .42, .045);
    return solid(vec3(.93, .855, .73), .42, .045);
  }
  float far = smoothstep(-1., -12., p.z);
  Mat m = solid(vec3(.880, .420, .062) * (1. - far), .6, .03 * (1. - smoothstep(-.5, -4., p.z)));
  m.glow = far * vec3(.830, .390, .058);
  return m;
}
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-9., 11., 8.5), vec3(0, 1.4, 0), .8, .8, vec3(1., .95, .87) * 330.);
  return panel(vec3(7., 7., 6.), vec3(0, 1.4, 0), 3., 3., vec3(.86, .92, 1.) * 1.6);
}
vec3 room(vec3 d) { return mix(vec3(.62, .34, .10), vec3(.62, .62, .60), smoothstep(-.2, .7, d.y)); }
vec3 backdrop(vec3 d) { return vec3(.830, .390, .058); }
void camera() {
  look(vec3(1.6, 4.3, 12.2), vec3(.16, 1.72, 0.), 2.30);
  sharpAt(vec3(0., 1.6, 1.), .03);
}
