// Brass and coloured glass on a ledge at dusk; its colours on the plaster.
#include "shop.glsl"
#include "shop-pattern.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-1.35, -.02, -1.0);
const vec3 BOX_MAX = vec3(2.35, 3.9, 1.35);
#define FLOOR_Y 0.
#define WALL_Z -1.02
#define BRASS_ 1
#define PANE_A 2
#define FLAME 3
#define WAX 4
#define DISH_ 5
#define SWEET 6
#define NUT 7
const vec3 AT = vec3(-.38, 0., .10);
const float SIDE = .56, LOW = .34, HIGH_ = 1.92;
int face_;
vec2 onFace(vec3 q, out float out_) {
  // Eight sides: s runs across a side, out_ is how far from the axis.
  float a = atan(q.z, q.x) + .2, k = floor(a / (PI / 4.) + .5); face_ = int(mod(k + 8., 8.));
  float b = a - k * PI / 4., r = length(q.xz); out_ = r * cos(b);
  return vec2(r * sin(b), q.y);
}
void shapes(vec3 p) {
  vec3 q = p - AT; float r = length(q.xz);
  float bound = max(r - .84, q.y - 3.62);
  if (!skip(bound)) {
    float o; vec2 s = onFace(q, o); float w = o * .4142;   // half a side
    float mid = .5 * (LOW + HIGH_), tall = .5 * (HIGH_ - LOW);
    // The frame: posts at the corners, an arch and an almond of brass in each side.
    float plane_ = abs(o - SIDE) - .022;
    vec2 f = vec2(s.x, s.y - mid);
    float post = SIDE * .4142 - abs(f.x) - .034;
    float rail = tall - abs(f.y) - .045;
    float net = abs(vesica(f.yx, tall * .60, .150)) - .013;
    float ribs = min(abs(f.x) - .010, 9.);
    ribs = max(ribs, -vesica(f.yx, tall * .60, .150));
    net = min(net, ribs);
    net = min(net, max(abs(abs(f.y) - tall * .60) - .012, 0.));
    float frame = smax(min(min(post, rail), net), plane_, .010);
    frame = max(frame, max(f.y - tall - .01, -f.y - tall - .01));
    add(frame * .85, BRASS_);
    // Foot and shoulder: turned rings.
    float foot = extrude(o - .66, q.y - .055, .055, .02);
    foot = min(foot, extrude(o - .52, q.y - .20, .10, .03));
    foot = min(foot, extrude(o - .62, q.y - .315, .035, .018));
    foot = min(foot, extrude(o - .635, q.y - 1.955, .040, .018));
    add(foot * .85, BRASS_);
    // The dome: an onion with ribs, pierced with almonds.
    float y = q.y - 1.99, R = .54 * sqrt(max(1. - pow(clamp(y / .86, 0., 1.), 1.7), 0.)) + .030;
    float rib = .012 * smoothstep(.75, 1., abs(cos(atan(q.z, q.x) * 8.)));
    float dome = (r - R - rib) * .58;
    dome = max(dome, max(-y, y - .84));
    vec2 h = vec2((s.x) , y - .27);
    float hole = max(vesica(h.yx, .150, .062), -dome - .09);
    dome = max(dome, -(r - R + .035) * .58);
    dome = max(dome, -hole);
    add(dome, BRASS_);
    float cap = length(vec3(q.x, (q.y - 2.88) * .9, q.z)) - .10;
    cap = smin(cap, cylinder(r, q.y - 2.78, .13, .03, .02), .04);
    cap = min(cap, torus(q - vec3(0, 3.21, 0), .23, .028));
    add(cap * .9, BRASS_);
    // The panes.
    addGlass(max(abs(o - SIDE) - .008, abs(f.y) - tall + .02) * .9, PANE_A);
    // A candle.
    add(cylinder(r, q.y - .52, .15, .24, .02), WAX);
    vec3 c = q - vec3(0, .93, 0);
    add((length(vec3(c.x, c.y * (c.y > 0. ? .42 : 1.), c.z)) - .050) * .5, FLAME);
  } else glassD = min(glassD, max(bound, .05));
  // The dish of sweets.
  vec3 d = p - vec3(1.22, 0., .42); float dr = length(d.xz);
  float db = max(dr - .74, d.y - .62);
  if (!skip(db)) {
    float dish = .04 + .12 * smoothstep(.3, .72, dr);
    add(smax(abs(d.y - dish) - .018, dr - .70, .03) * .85, DISH_);
    add(max(abs(dr - .34) - .03, abs(d.y - .02) - .02), DISH_);
    for (int i = 0; i < 6; i++) {
      float k = float(i), a = k * 1.2566 + .3; vec3 at = i == 5 ? vec3(.02, .43, .0) : vec3(cos(a) * .305, .205, sin(a) * .305);
      vec3 m = d - at; float b = length(m) - .165;
      if (b < .05) b += .010 * (noise3(m * 26. + k * 3.) - .5) * 2.;
      add(b * .8, SWEET);
      vec3 g = m - vec3(0, .165, 0); g.xz = turn(g.xz, k * 1.7);
      add(almond(g / .095) * .095, NUT);
    }
  }
}
vec3 paneColor(vec3 p) {
  float o; vec2 s = onFace(p - AT, o); float mid = .5 * (LOW + HIGH_), tall = .5 * (HIGH_ - LOW);
  bool in_ = vesica(vec2(s.y - mid, s.x), tall * .60, .150) < 0.;
  int k = face_ % 4;
  vec3 a = vec3(.92, .40, .035), b = vec3(.035, .50, .60), c = vec3(.80, .020, .055), m = vec3(.95, .84, .62);
  if (in_) return k == 0 ? b : k == 1 ? c : k == 2 ? vec3(.98, .62, .16) : a;
  return k == 0 ? c : k == 1 ? b : k == 2 ? m : b;
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == WALL_ID || id == FLOOR_ID) {
    vec2 u = id == WALL_ID ? p.xy : p.xz; float e = .03;
    float a = fbm2(u * 2.3) * 1.4 + fbm2(u * 9.) * .35;
    float b = fbm2((u + vec2(e, 0)) * 2.3) * 1.4 + fbm2((u + vec2(e, 0)) * 9.) * .35, c = fbm2((u + vec2(0, e)) * 2.3) * 1.4 + fbm2((u + vec2(0, e)) * 9.) * .35;
    vec2 g = (vec2(a) - vec2(b, c)) / e * .055;
    return n + (id == WALL_ID ? vec3(g, 0.) : vec3(g.x, 0., g.y));
  }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == PANE_A) return glass(paneColor(p));
  if (id == FLAME) return glowing(vec3(1., .62, .22), 26.);
  if (id == WAX) return solid(vec3(.90, .76, .55), .5, .035);
  if (id == BRASS_) { float old = fbm2(vec2(atan(p.z - AT.z, p.x - AT.x) * 4., p.y * 5.)); return metal(mix(vec3(.93, .64, .27), vec3(.46, .27, .09), smoothstep(.45, .85, old)), mix(.18, .32, old)); }
  if (id == DISH_) return solid(mix(vec3(.88, .82, .72), vec3(.04, .29, .34), smoothstep(.030, .020, abs(length(p.xz - vec2(1.22, .42)) - .655))), .15, .05);
  if (id == SWEET) return solid(mix(vec3(.80, .52, .20), vec3(.93, .85, .70), smoothstep(.3, .7, noise3(p * 14.) * .6 + n.y * .3)), .6, .03);
  if (id == NUT) return solid(vec3(.86, .66, .42), .35, .045);
  float g = fbm2((id == WALL_ID ? p.xy : p.xz) * 1.1);
  return solid(mix(vec3(.70, .62, .52), vec3(.84, .77, .67), g), .8, .02);
}
#define LAMPS 4
Lamp lampNo(int i) {
  if (i < 2) return ball(AT + vec3(0, 1.0, 0), .075, vec3(1., .70, .36) * 520.);
  if (i == 2) return panel(vec3(-6.5, 6.0, 5.5), vec3(0, 1., 0), 3., 2.6, vec3(.36, .56, 1.) * .60);
  return panel(vec3(3.0, 1.9, 3.3), vec3(1.2, .3, .4), .45, .55, vec3(1., .72, .42) * 13.);
}
vec3 room(vec3 d) { return mix(vec3(.030, .020, .014), vec3(.060, .062, .085), smoothstep(-.1, .8, d.y)) + vec3(.34, .20, .09) * smoothstep(.55, .95, d.x) + vec3(.16, .10, .05) * smoothstep(.6, .95, -d.x); }
vec3 backdrop(vec3 d) { return vec3(.01, .014, .03); }
void camera() {
  look(vec3(.75, 2.25, 8.6), vec3(.32, 1.62, 0.), 2.05);
  sharpAt(vec3(0., 1.2, .5), .03);
}
