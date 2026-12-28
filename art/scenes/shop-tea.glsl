// A glass of red tea and one pastry, at table height, the light behind.
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-1.6, 0., -1.5);
const vec3 BOX_MAX = vec3(1.9, 1.45, 1.3);
#define FLOOR_Y 0.
#define SYRUP vec3(1.15, 5.2, 17.)
#define LIQ_IOR 1.335
#define SAUCER 1
#define PIE 2
#define NUT 3
#define TEAGLASS 4
#define POD 5
#define SPOON 6
#define GLASS_TOP 1.10
#define TEA_LEVEL .93
const vec2 GLASS_AT = vec2(-.36, -.02);
const vec2 DISH = vec2(.70, .16);

// The small waisted glass of the coffee houses: a round belly, a waist, an open rim.
float glassOut(float y) {
  float belly = .285 - .075 * smoothstep(.22, .60, y) + .115 * smoothstep(.55, 1.10, y);
  return belly - .060 * smoothstep(.20, .02, y);
}
float glassIn(float y) { return glassOut(y) - .020 - .012 * smoothstep(.40, .10, y); }
void glassOfTea(vec3 p) {
  float r = length(p.xz), y = p.y;
  float side = (r - glassOut(y)) * .93;
  float foot = smax(side, -(y - .012 + .026 * (1. - smoothstep(0., .17, r))), .05);
  float in_ = (r - glassIn(y)) * .93;
  float bowl = smax(in_, .125 - y, .10);
  addGlass(smax(smax(foot, y - GLASS_TOP, .014), -bowl, .012), TEAGLASS);
  float wall = max(-in_, 0.);
  addLiquid(max(bowl, (y - TEA_LEVEL - .016 * exp(-wall / .014)) * .8));
}
const float PIE_S = .40;
vec3 toPie(vec3 p) { vec3 q = p - vec3(DISH.x + .01, .049, DISH.y - .02); q.xz = turn(q.xz, .52); return q / PIE_S; }
void saucer(vec3 p, vec2 at, float R) {
  float r = length(p.xz - at), dish = .035 + .055 * smoothstep(.52, 1., r / R);
  float d = smax(abs(p.y - dish) - .016, r - R, .025);
  d = min(d, max(abs(r - R * .5) - .03, abs(p.y - .018) - .018));
  add(d * .85, SAUCER);
}
void shapes(vec3 p) {
  vec3 g = p; g.xz -= GLASS_AT;
  float near = max(length(g.xz) - .36, g.y - 1.12);
  if (!skipGlass(near)) glassOfTea(g - vec3(0, .062, 0));
  if (p.y < .4) { saucer(p, DISH, .58); saucer(p, GLASS_AT, .47); } else add(p.y - .30, SAUCER);
  vec3 k = toPie(p);
  float b = box(k - vec3(0, .32, 0), vec3(1.05, .46, .70), 0.) * PIE_S;
  if (!skip(b)) {
    add(pie(k, .43) * PIE_S, PIE);
    float top = PIE_H + .075 * (noise2(k.xz * 2.7 + .43 * 17.3) - .5);
    vec3 m = k - vec3(0, top + .05, 0); m.xz = turn(m.xz, .5); m.y -= .06 * m.x;
    add(almond(m / .27) * .27 * PIE_S, NUT);
  }
  // Three pods of cardamom by the saucer.
  float pb = box(p - vec3(-.02, .05, .82), vec3(.40, .06, .22), 0.);
  if (!skip(pb)) for (int i = 0; i < 3; i++) {
    vec3 q = p - (i == 0 ? vec3(-.22, .032, .80) : i == 1 ? vec3(.02, .032, .92) : vec3(.20, .032, .76));
    q.xz = turn(q.xz, float(i) * 1.3 + .3);
    float t = clamp(q.x / .085, -1., 1.), r = .037 * pow(max(1. - t * t, 0.), .6) * (1. - .16 * t) + .002;
    float lobe = 1. - .10 * (.5 + .5 * cos(3. * atan(q.z, q.y) + float(i))) - .04 * (.5 + .5 * cos(24. * atan(q.z, q.y)));
    add((length(vec3(max(abs(q.x) - .085, 0.), q.yz)) - r * lobe) * .7, POD);
  }
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == TEAGLASS) return glass(vec3(.985, .995, .985));
  if (id == PIE) return pieSkin(toPie(p), n, .43, .95);
  if (id == NUT) return solid(mix(vec3(.90, .70, .45), vec3(.76, .48, .22), noise2(p.xz * 60.)), .32, .045);
  if (id == POD) return solid(mix(vec3(.27, .32, .10), vec3(.50, .50, .22), noise3(p * 50.)), .55, .035);
  if (id == SAUCER) {
    vec2 at = distance(p.xz, DISH) < .60 && distance(p.xz, DISH) / .58 < distance(p.xz, GLASS_AT) / .47 ? DISH : GLASS_AT;
    float r = distance(p.xz, at) / (at == DISH ? .58 : .47);
    vec3 c = vec3(.90, .84, .74);
    c = mix(c, vec3(.040, .290, .340), smoothstep(.030, .018, abs(r - .90)) + smoothstep(.016, .008, abs(r - .83)));
    float a = atan(p.z - at.y, p.x - at.x) * 12. / PI;
    vec2 q = vec2((fract(a) - .5) * .20, r - .71);
    c = mix(c, vec3(.44, .016, .042), smoothstep(.004, -.004, max(length(q - vec2(.045, 0)) - .062, length(q + vec2(.045, 0)) - .062)));
    return solid(c, .12, .05);
  }
  // Pale scrubbed wood, its boards run toward the window.
  float board = 2., x = .5;   // one wide board: a joint behind the glass reads as a crack
  float g = noise2(vec2(p.x * 9. + board * 5., p.z * .7 + 3. * noise2(p.xz * vec2(1.6, .3)))) * .5 + noise2(vec2(p.x * 46., p.z * 2.1 + board)) * .35 + .15 * noise2(vec2(p.x * 110., p.z * 6.));
  vec3 c = mix(vec3(.62, .40, .21), vec3(.36, .195, .085), g) * (.85 + .25 * hash21(vec2(board, 4.)));
  c *= smoothstep(.0, .014, min(x, 1. - x)) * .8 + .2;
  return solid(c, .34, .045);
}
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-1.7, 2.7, -5.2), vec3(-.1, .3, 0), 1.25, 1.1, vec3(1., .82, .56) * 17.);
  return panel(vec3(3.6, 2.6, 3.4), vec3(0, .4, 0), 1.5, 1.3, vec3(1., .90, .78) * 1.7);
}
#define CAMERA_BACK
vec3 scene_(vec3 d) {
  // A room far out of focus: a window full of evening sun, a wall, leaves of light.
  vec2 s = d.xy / max(-d.z, .15);
  vec3 c = mix(vec3(.250, .115, .042), vec3(.520, .285, .115), smoothstep(-.35, .35, s.y));
  float w = smoothstep(.30, .08, abs(s.x + .23)) * smoothstep(-.12, .10, s.y) ;
  c = mix(c, vec3(1.85, 1.22, .62), w);
  c = mix(c, vec3(.60, .30, .11), w * .55 * smoothstep(.05, .015, abs(abs(s.x + .23) - .0)));
  for (int i = 0; i < 7; i++) {
    float k = float(i); vec2 at = vec2(.10 + .34 * hash21(vec2(k, 1.)), -.06 + .52 * hash21(vec2(k, 2.)));
    float r = .028 + .022 * hash21(vec2(k, 3.));
    c += vec3(.62, .30, .09) * (.4 + .6 * hash21(vec2(k, 5.))) * smoothstep(r, r * .86, length(s - at));
  }
  return c;
}
vec3 room(vec3 d) { return d.z < 0. ? scene_(d) * .8 : mix(vec3(.10, .06, .035), vec3(.24, .19, .14), smoothstep(-.2, .9, d.y)); }
vec3 backdrop(vec3 d) { return scene_(d); }
void camera() {
  look(vec3(.05, 1.22, 5.2), vec3(.20, .56, 0.), 2.16);
  camShift = vec2(0., .045);
  sharpAt(vec3(0., .4, .22), .045);
}
