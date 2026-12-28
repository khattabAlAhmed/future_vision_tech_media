// A copper tray of diamonds from straight above, on a dark table.
#include "shop.glsl"
uniform sampler2D stone;
const vec2 TRAY = vec2(.55, -2.35);
const float TRAY_R = 5.25;
const vec3 BOX_MIN = vec3(-6., 0., -8.2);
const vec3 BOX_MAX = vec3(6.2, 1.05, 5.6);
#define FLOOR_Y 0.
#define TRAY_ID 1
#define PIE 2
#define NUT 3
#define DUST 4

const float GAP = 1.075;
const vec2 A_ = vec2(1., .62) * GAP, B_ = vec2(1., -.62) * GAP;
const float LATTICE_TURN = .35;
vec2 cellOf(vec2 q) { return vec2(q.x / A_.x + q.y / A_.y, q.x / A_.x - q.y / A_.y) * .5; }
bool gone(vec2 c) { return c == vec2(1., -2.) || c == vec2(2., -2.); }

void shapes(vec3 p) {
  vec3 q = p; q.xz -= TRAY;
  float r = length(q.xz);
  // The tray: a flat floor, a low wall that leans out, a rolled lip.
  float floor_ = max(abs(q.y - .07) - .04, r - TRAY_R + .30);
  vec2 w = vec2(r - (TRAY_R - .30), q.y - .07);
  float wall = length(w - vec2(.30, .62) * clamp(dot(w, vec2(.30, .62)) / .4744, 0., 1.)) - .035;
  float lip = length(vec2(r - TRAY_R, q.y - .70)) - .075;
  add(min(smin(floor_, wall, .12), smin(wall, lip, .04)), TRAY_ID);
  float bound = max(q.y - .90, r - TRAY_R + .25);
  if (!skip(bound)) {
    vec2 u = turn(q.xz, LATTICE_TURN), f = cellOf(u), c = floor(f + .5);
    vec2 in_ = f - c;
    float gap = (.5 - max(abs(in_.x), abs(in_.y))) * 1.133 + .045;
    vec2 o = c.x * A_ + c.y * B_;
    float seed = hash21(c + 31.7);
    bool here = length(o) < TRAY_R - 1.12 && !gone(c);
    float h = q.y - .11;
    if (here) {
      vec3 k = vec3(u - o, 0.).xzy; k.y = h - .012 * sin(seed * 40.);
      k.xz = turn(k.xz, (seed - .5) * .07);
      float d = pie(k, seed);
      add(d, PIE);
      float top = PIE_H + .075 * (noise2(k.xz * 2.7 + seed * 17.3) - .5 + .55 * (noise2(k.xz * 6.3 + seed * 7.7) - .5));
      if (d < .32) {
        if (mod(c.x + c.y, 2.) == 0.) {
          vec3 m = k - vec3(0, top + .045, 0); m.xz = turn(m.xz, .2 + seed); m.y -= .03 * m.x;
          add(almond(m / .27) * .27, NUT);
        } else {
          float tone, heap = 1. - length(k.xz * vec2(1., 1.5)) / .52;
          float g = dust(k.xz, k.y - top - max(heap, 0.) * .05, .066, clamp(heap * 3., 0., .95), tone);
          g = min(g, dust(turn(k.xz, .7) + 7.31, k.y - top - max(heap, 0.) * .02, .047, clamp(heap * 2. + .12, 0., .85), tone));
          g = min(g, dust(turn(k.xz, 1.9) + 3.11, k.y - top - max(heap, 0.) * .07, .089, clamp(heap * 1.6 - .1, 0., .6), tone));
          add(max(g, -(.55 - length(k.xz)) * 0. + abs(k.y - top) - .16), DUST);
        }
      }
    }
    add(max(gap, h - .62), PIE);
  }
}
vec4 pieAt(vec3 p, out float seed) {
  vec2 u = turn(p.xz - TRAY, LATTICE_TURN), f = cellOf(u), c = floor(f + .5);
  seed = hash21(c + 31.7);
  vec2 k = turn(u - c.x * A_ - c.y * B_, (seed - .5) * .07);
  return vec4(k.x, p.y - .11 - .012 * sin(seed * 40.), k.y, mod(c.x + c.y, 2.));
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == TRAY_ID) {
    // Brushed on the wheel: fine rings that spread the light.
    vec2 q = p.xz - TRAY; float r = length(q); if (r > TRAY_R - .30) return n;
    float f = (noise2(vec2(r * 130., 1.)) - .5) * .034;
    return n + vec3(q.x, 0., q.y) / r * f;
  }
  if (id == FLOOR_ID) { vec4 s = textureLod(stone, p.xz * .11, 1.); return n + vec3(s.x, 0., s.y) * .012; }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == PIE) {
    float seed; vec4 k = pieAt(p, seed);
    return pieSkin(k.xyz, n, seed, .92);
  }
  if (id == NUT) {
    float seed; vec4 k = pieAt(p, seed);
    return solid(mix(vec3(.86, .67, .43), vec3(.74, .46, .20), noise2(k.xz * 22.)), .30, .045);
  }
  if (id == DUST) return solid(pistachio(hash21(floor(p.xz * 19.))), .55, .035);
  if (id == TRAY_ID) {
    float r = length(p.xz - TRAY);
    float old = fbm2(p.xz * 1.1) * .8;
    // Syrup has run over its floor.
    if (r < TRAY_R - .35) return metal(mix(vec3(.83, .40, .17), vec3(.62, .25, .08), old * .6), .20);
    return metal(mix(vec3(.95, .55, .36), vec3(.70, .33, .19), old), .22);
  }
  // The table: dark oiled wood, planks across.
  float plank = floor(p.z / 1.9 + 20.), z = fract(p.z / 1.9 + 20.);
  vec2 g = vec2(p.x * .35 + plank * 7.7, p.z * 5.);
  float grain = noise2(g + .6 * noise2(g * vec2(1.7, .4))) * .5 + noise2(vec2(p.x * 1.4 + plank * 3., p.z * 27.)) * .35 + .15 * noise2(vec2(p.x * 9., p.z * 60.));
  vec3 c = mix(vec3(.010, .030, .033), vec3(.030, .078, .080), grain) * (.8 + .4 * hash21(vec2(plank, 2.)));
  c *= smoothstep(.0, .012, min(z, 1. - z)) * .9 + .1;
  return solid(c, .42, .045);
}
#define LAMPS 3
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-10., 6.0, -8.), vec3(0, 0, -1.), 1.7, 2.6, vec3(1., .90, .76) * 52.);
  if (i == 2) return panel(vec3(-6.5, 20., -9.), vec3(0, 0, -1.), 5., 1.1, vec3(1., .96, .90) * 8.);
  return panel(vec3(8., 9., 4.), vec3(0, 0, -1.), 4., 4., vec3(.70, .86, 1.) * .9);
}
vec3 room(vec3 d) {
  float up = smoothstep(.75, .95, d.y);
  return mix(vec3(.10, .075, .06), vec3(.20, .19, .18), .5 + .5 * d.y) * .8 + up * vec3(1.5, 1.12, .72) * smoothstep(.10, -.22, d.x + .6 * d.z);
}
vec3 backdrop(vec3 d) { return vec3(0); }
void camera() {
  look(vec3(-.1, 30., .1), vec3(-.1, 0., .1), 3.15);
}
