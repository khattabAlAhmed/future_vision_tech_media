// Coral wax with a flower of eight almonds pressed in, from straight above.
// VARIANT 1 the wax, 101 its outline (white on black).
#include "shop.glsl"
#include "shop-pattern.glsl"
const vec3 BOX_MIN = vec3(-1.2, 0., -1.2);
const vec3 BOX_MAX = vec3(1.2, .42, 1.2);
#define WAX 1
float edgeOf(float a) { return .985 + .030 * sin(a * 2. + .6) + .026 * sin(a * 3. + 2.2) + .018 * sin(a * 5. + 4.) + .010 * sin(a * 9. + 1.); }
float height(vec2 p) {
  float r = length(p), a = atan(p.y, p.x), R = edgeOf(a);
  float t = clamp((R - r) / .20, 0., 1.);
  // A fat uneven lip that the stamp pushed up, and the flat it left.
  float lip = .205 + .035 * sin(a * 2. + 1.) + .022 * sin(a * 5. + .4);
  float outer = lip * sqrt(max(1. - (1. - t) * (1. - t), 0.));
  float press = smoothstep(.745, .665, r + .010 * sin(a * 3.));
  float h = mix(outer, .110, press);
  h += .030 * smoothstep(.055, .0, abs(r - .628)) * press;
  float s = floor((a - PI / 8.) / (PI / 4.) + .5); vec2 f = turn(p, -(s * PI / 4. + PI / 8.));
  float d = vesica(f - vec2(.345, 0.), .225, .088);
  // Each almond stands up out of the pressed ground, with a vein cut along it.
  h += press * (.075 * smoothstep(.014, -.050, d) - .022 * smoothstep(.012, .0, abs(f.y)) * smoothstep(-.012, -.03, d));
  h += press * .055 * smoothstep(.070, .020, r);
  return h + .006 * (noise2(p * 5.) - .5) + .0025 * (noise2(p * 17.) - .5);
}
void shapes(vec3 p) {
  float r = length(p.xz), a = atan(p.z, p.x);
  float d = p.y - height(p.xz); 
  add(max(d * .42, (r - edgeOf(a)) * .8), WAX);
}
Mat material(int id, vec3 p, vec3 n) {
#if VARIANT > 100
  return glowing(vec3(1.), .70);
#endif
  float v = fbm2(p.xz * 2.1);
  vec3 c = mix(vec3(.96, .145, .058), vec3(.80, .085, .032), v);
  Mat m = solid(c, .23, .055);
  // Light sinks into wax and comes back warmer.
  m.glow = c * vec3(.10, .055, .04);
  return m;
}
#if VARIANT > 100
#define LAMPS 1
Lamp lampNo(int i) { return panel(vec3(0, 9, 0), vec3(0), .01, .01, vec3(0)); }
vec3 room(vec3 d) { return vec3(0); }
#else
#define LAMPS 2
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-4.4, 4.0, -3.8), vec3(0), 1.0, 1.0, vec3(1., .95, .88) * 27.);
  return panel(vec3(4., 5., 3.), vec3(0), 1.6, 1.6, vec3(1., .93, .88) * 2.0);
}
vec3 room(vec3 d) { return mix(vec3(.16), vec3(.42, .40, .38), smoothstep(-.1, .9, d.y)) * (d.y > .93 ? .35 : 1.); }
#endif
vec3 backdrop(vec3 d) { return vec3(0); }
void camera() { look(vec3(0., 16., 0.), vec3(0.), 16. / 2.42); }
