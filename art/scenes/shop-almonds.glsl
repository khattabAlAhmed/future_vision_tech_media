// Shelled almonds run out of a wooden scoop onto stone, hard light from the side.
#define PILE_X0 -4.
#define PILE_Y0 -3.5
#define PILE_CELL .32
#define PILE_NX 25
#define PILE_NY 22
#define PILE_ROWS 2
#define PILE_SHAPE(q, i) almond(q)
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-5.8, 0., -3.6);
const vec3 BOX_MAX = vec3(4.4, 2.3, 3.6);
#define FLOOR_Y 0.
#define ALMOND_ 1
#define WOOD 2
#define HUSK 3
vec3 toScoop(vec3 p) { vec3 q = p - vec3(-1.25, .98, -.55); q.xz = turn(q.xz, -.42); return q; }
void shapes(vec3 p) {
  vec3 q = toScoop(p);
  float b = box(q - vec3(-1.9, .1, 0.), vec3(2.95, 1.12, 1.05), 0.);
  if (!skip(b)) {
    float a = clamp(q.x, -1.55, 1.4);
    float r = length(vec3(q.x - a, q.yz));
    float shell = abs(r - .905) - .048;
    // The opening on top, and a mouth cut on the slant.
    float cut = q.y - .20 - .10 * cos(q.x * 1.1) + .22 * smoothstep(0., 1.0, q.x);
    float mouth = dot(q.xy - vec2(.86, -.9), normalize(vec2(1., .34)));
    shell = smax(smax(shell, cut, .05), mouth, .05);
    float t = clamp((-q.x - 2.3) / 2.2, 0., 1.);
    float grip = length(vec2((q.y - .05 - .42 * t) * 1.15, q.z)) - mix(.17, .14, sin(t * 3.1)) - .05 * smoothstep(.85, 1., t);
    grip = smax(grip, max(q.x + 2.35, -q.x - 4.6), .12);
    add(smin(shell, grip, .16) * .85, WOOD);
  }
  if (p.y < 1.6) add(pileOf(p, p.xz), ALMOND_); else add(p.y - 1.45, ALMOND_);
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == FLOOR_ID) {
    vec2 u = p.xz * .16; float e = .004;
    float a = textureLod(stone, u, 0.).x + .5 * textureLod(stone, u * 3.1, 0.).x - 1.6 * textureLod(stone, u, 0.).z;
    float b = textureLod(stone, u + vec2(e, 0), 0.).x + .5 * textureLod(stone, (u + vec2(e, 0)) * 3.1, 0.).x - 1.6 * textureLod(stone, u + vec2(e, 0), 0.).z;
    float c = textureLod(stone, u + vec2(0, e), 0.).x + .5 * textureLod(stone, (u + vec2(0, e)) * 3.1, 0.).x - 1.6 * textureLod(stone, u + vec2(0, e), 0.).z;
    return n + vec3(a - b, 0., a - c) * .30;
  }
  if (id == WOOD) { vec3 q = toScoop(p); float g = noise3(q * vec3(1.6, 16., 16.)); return n + vec3(0., g - .5, .5 - g) * .10; }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == ALMOND_) {
    pileOf(p, p.xz);
    float s = fract(float(pileId) * .6180339);
    vec3 c = almondSkin(pileAt, s) * 1.25;
    // One here and there has lost its skin.
    if (mod(float(pileId), 11.) == 4.) c = mix(vec3(.88, .72, .50), vec3(.76, .55, .32), noise3(pileAt * 4.));
    return solid(c, .46, .04);
  }
  if (id == WOOD) {
    vec3 q = toScoop(p);
    float ring = length(q.yz - vec2(-2.2, .4)) * 5.5 + 1.2 * noise3(q * vec3(.5, 2., 2.));
    float g = .5 + .5 * sin(ring * 2.6); g = mix(g, noise3(q * vec3(1.2, 26., 26.)), .45);
    vec3 c = mix(vec3(.36, .165, .060), vec3(.58, .32, .135), g);
    return solid(c, .40, .045);
  }
  vec4 s = textureLod(stone, p.xz * .16, 0.), w = textureLod(stone, p.xz * .035 + .3, 1.);
  vec3 c = mix(vec3(.300, .262, .225), vec3(.480, .430, .370), clamp(.5 + .25 * s.w + .2 * w.x, 0., 1.));
  return solid(c * (1. - .6 * clamp(s.z * 1.5, 0., 1.)), .62, .035);
}
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(13., 5.6, -5.5), vec3(0, .2, 0), .62, .62, vec3(1., .84, .62) * 780.);
  return panel(vec3(-5., 8., 5.), vec3(0, 0, 0), 3., 3., vec3(.62, .78, 1.) * .42);
}
vec3 room(vec3 d) { return mix(vec3(.07, .055, .045), vec3(.13, .15, .18), smoothstep(-.1, .9, d.y)); }
vec3 backdrop(vec3 d) { return vec3(.05, .04, .035); }
void camera() {
  look(vec3(2.2, 5.0, 6.0), vec3(.42, .1, .42), 2.15);
  sharpAt(vec3(.7, .3, .75), .14);
}
