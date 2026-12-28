// A tall glass jar of small pastries on a shelf by a window, by day.
#define PILE_X0 -.9
#define PILE_Y0 0.
#define PILE_CELL .18
#define PILE_NX 10
#define PILE_NY 15
#define PILE_ROWS 1
float sweetOf(vec3 q, int i);
#define PILE_SHAPE(q, i) sweetOf(q, i)
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-1.5, -.02, -.95);
const vec3 BOX_MAX = vec3(2.3, 3.75, 1.1);
#define FLOOR_Y 0.
#define WALL_Z -1.45
#define GLASS_ 1
#define SWEET 2
#define DISH_ 3
#define SPRIG 4
#define NUT 5
float sweetOf(vec3 q, int i) { return max(pie(q, float(i) * .137), -9.); }
const vec3 AT = vec3(-.28, 0., 0.);
void shapes(vec3 p) {
  vec3 q = p - AT; float r = length(q.xz);
  // Body, shoulder, neck; the lid with a glass knob.
  float body = smax(r - .90, abs(q.y - 1.36) - 1.36, .16);
  float inner = smax(r - .845, max(.10 - q.y, q.y - 2.62), .12);
  body = smax(body, q.y - 2.66, .03);
  body = max(body, -max(r - .845, 2.0 - q.y));
  float glass_ = smax(body, -inner, .012);
  glass_ = min(glass_, max(length(vec2(r - .885, q.y - 2.66)) - .040, 0. - q.y));
  float ly = q.y - 2.72;
  float lid = smax(r - .955, abs(ly - .035) - .035, .03);
  float dome = length(vec3(q.x, (ly + 1.02) * 1., q.z)) - 1.38;
  float lid2 = max(max(dome, -(dome + .045)), .03 - ly);
  lid = smin(max(lid, -(r - .80)), lid2, .02);
  lid = smin(lid, length(vec3(q.x, (ly - .50) * .95, q.z)) - .165, .06);
  if (!skipGlass(max(r - 1.0, q.y - 3.42))) addGlass(min(glass_, lid) * .85, GLASS_);
  if (r < .86 && q.y < 2.6) add(pileOf(q, q.xy), SWEET);
  else add(max(max(r - .82, q.y - 2.5), .04), SWEET);
  // A small dish with two of them in front of the light.
  vec3 d = p - vec3(1.38, 0., .30); float dr = length(d.xz);
  if (!skip(max(dr - .74, d.y - .62))) {
    float dish = .035 + .09 * smoothstep(.3, .7, dr);
    add(smax(abs(d.y - dish) - .018, dr - .70, .03) * .85, DISH_);
    for (int i = 0; i < 2; i++) {
      vec3 k = d - (i == 0 ? vec3(-.08, .055, -.10) : vec3(.10, .235, .13));
      k.xz = turn(k.xz, i == 0 ? .5 : -.45); if (i == 1) k.yz = turn(k.yz, .22);
      add(pie(k / .37, .3 + float(i) * .4) * .37, SWEET);
      vec3 g = k / .37 - vec3(0, PIE_H + .06, 0); g.xz = turn(g.xz, .4);
      add(almond(g / .26) * .26 * .37, NUT);
    }
  }
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == WALL_ID) {
    float e = .03; vec2 u = p.xy; float a = fbm2(u * 1.7) + .3 * fbm2(u * 8.), b = fbm2((u + vec2(e, 0)) * 1.7) + .3 * fbm2((u + vec2(e, 0)) * 8.), c = fbm2((u + vec2(0, e)) * 1.7) + .3 * fbm2((u + vec2(0, e)) * 8.);
    return n + vec3(a - b, a - c, 0.) / e * .05;
  }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == GLASS_) return glass(vec3(.975, .992, .985));
  if (id == SWEET) {
    vec3 q = p - AT;
    if (length(q.xz) < .9) { pileOf(q, q.xy); float s = float(pileId) * .137;
      // Tumbled every way: which side this is follows from the place on the pastry.
      vec3 k = pileAt; bool flat_ = k.y > PIE_H * .86 || k.y < .045; if (k.y < .045) k.y = PIE_H - .02;
      return pieSkin(k, flat_ ? vec3(0, 1, 0) : vec3(0, 0, 1), s, .8); }
    vec3 d = p - vec3(1.38, 0., .30); int i = d.y > .235 && d.z > -.12 ? 1 : 0;
    vec3 k = d - (i == 0 ? vec3(-.08, .055, -.10) : vec3(.10, .235, .13)); k.xz = turn(k.xz, i == 0 ? .5 : -.45); if (i == 1) k.yz = turn(k.yz, .22);
    return pieSkin(k / .37, n, .3 + float(i) * .4, .7);
  }
  if (id == NUT) return solid(vec3(.86, .66, .42), .35, .045);
  if (id == DISH_) return solid(mix(vec3(.90, .86, .78), vec3(.05, .32, .37), smoothstep(.030, .020, abs(length(p.xz - vec2(1.38, .30)) - .645))), .13, .05);
  if (id == FLOOR_ID) {
    float g = noise2(vec2(p.x * .7 + 3. * noise2(p.xz * vec2(.3, 1.6)), p.z * 9.)) * .5 + noise2(vec2(p.x * 2.1, p.z * 46.)) * .35 + .15 * noise2(vec2(p.x * 6., p.z * 110.));
    return solid(mix(vec3(.70, .50, .30), vec3(.45, .27, .135), g), .36, .04);
  }
  return solid(vec3(.86, .83, .77) * (.95 + .07 * fbm2(p.xy)), .8, .0);
}
#define LAMPS 2
// The sun comes through a window with bars; the sky beside it is wide and soft.
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-10., 8.6, 7.6), vec3(0, 1.4, 0), .50, .50, vec3(1., .93, .80) * 1150.);
  return panel(vec3(-5.4, 4.0, 3.0), vec3(0, 1.4, 0), 1.7, 2.1, vec3(.86, .94, 1.) * 5.2);
}
#define GOBO
float gobo(int i, vec3 p, vec3 d) {
  if (i == 1) return 1.;
  float t = (-4. - p.x) / d.x; vec3 q = p + d * t;      // the window's plane
  vec2 u = vec2(q.z - 3.05, q.y - 4.35);
  float w = rect2(u, vec2(1.55, 2.0)), bars = min(abs(u.x) - .055, min(abs(abs(u.x) - .78) - .04, abs(abs(u.y - .1) - .62) - .045));
  return smoothstep(.03, -.03, w) * smoothstep(-.02, .03, bars);
}
#define PANEL_FACE
float panelFace(int i, vec2 s) { return i == 0 ? 1. : smoothstep(.02, .07, abs(s.x)) * smoothstep(.02, .06, abs(abs(s.y) - .40)); }
vec3 room(vec3 d) { return mix(vec3(.42, .36, .29), vec3(.74, .76, .76), smoothstep(-.3, .8, d.y)) * .62; }
vec3 backdrop(vec3 d) { return vec3(.7); }
void camera() {
  look(vec3(.55, 2.25, 9.4), vec3(.26, 1.62, 0.), 2.28);
  sharpAt(vec3(0., 1.4, .7), .04);
}
