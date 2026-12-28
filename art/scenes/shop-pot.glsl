// Golden syrup in a copper pan, a thread of it from a wooden spoon, dark.
#include "shop.glsl"
uniform sampler2D stone;
const vec3 BOX_MIN = vec3(-3.0, 0., -2.2);
const vec3 BOX_MAX = vec3(3.1, 4.4, 2.2);
#define FLOOR_Y 0.
#define SYRUP vec3(.035, .46, 3.3)
#define POT_ 1
#define WOOD 2
#define BRASS_ 3
const float R_ = 1.72, LEVEL = .92;
const vec3 TIP = vec3(.10, 2.42, .12);
const float ST = .62;     // how far the spoon leans
vec3 toSpoon(vec3 p) { vec3 q = p - vec3(.36, 2.72, .06); q.xy = turn(q.xy, -ST); return q; }
float spoon(vec3 q) {
  // Its bowl looks up and to the left, the handle goes along +x.
  vec3 s = vec3(.46, .20, .33);
  float k = length(q / s), d = (k - 1.) * .20;
  float in_ = (length((q - vec3(0, .10, 0)) / vec3(.41, .19, .285)) - 1.) * .19;
  d = smax(smax(d, q.y - .06, .03), -in_, .02);
  float t = clamp((q.x - .3) / 2.6, 0., 1.);
  float h = length(vec2(q.y - .02 - .10 * t, q.z)) - mix(.085, .068, t);
  h = max(h, .34 - q.x);
  return smin(d, h, .10) * .8;
}
float thread(vec3 p) {
  float down = clamp((TIP.y - p.y) / (TIP.y - LEVEL), 0., 1.);
  float x = TIP.x - .015 * down + .010 * sin(down * 9.), z = TIP.z + .008 * sin(down * 7. + 1.);
  float r = mix(.080, .026, pow(down, .45)) + .030 * smoothstep(.93, 1., down);
  float d = length(vec2(p.x - x, p.z - z)) - r;
  d = max(d, max(p.y - TIP.y, LEVEL - .1 - p.y));
  d = smin(d, length((p - TIP - vec3(.02, .05, 0)) * vec3(.85, 1., 1.)) - .125, .14);
  // It lies down in rings where it lands.
  vec3 q = p - vec3(TIP.x - .015, LEVEL, TIP.z);
  float a = atan(q.z, q.x), rr = length(q.xz);
  float coil = length(vec2(rr - .105 - .012 * sin(a + 1.), q.y - .030)) - .030;
  coil = min(coil, length(vec2(rr - .055, q.y - .070)) - .028);
  d = smin(d, coil, .03);
  return d * .7;
}
void shapes(vec3 p) {
  float r = length(p.xz);
  float pan = max(r - R_ - .40, p.y - 1.45);
  if (!skip(pan)) {
    // A wide pan: flat foot, round heel, a wall that leans out, a rolled rim.
    vec2 q = vec2(r, p.y);
    float lean = .10 * p.y;
    float outer = smax(r - R_ + .10 - lean, -p.y + .02, .42), inner = smax(r - R_ + .16 - lean, -p.y + .09, .38);
    float d = smax(max(outer, p.y - 1.30), -inner, .02);
    d = min(d, length(q - vec2(R_ + .015, 1.30)) - .052);
    add(d * .9, POT_);
    // Two brass handles on plates.
    vec3 h = vec3(abs(p.x) - R_ - .06, p.y - 1.05, p.z);
    float ring = length(vec2(length(vec2(h.x * 1.05, h.z)) - .27, h.y - .10 * smoothstep(0., .3, h.x))) - .045;
    ring = max(ring, -h.x - .06);
    float foot = box(vec3(h.x + .07, h.y, abs(h.z) - .27), vec3(.03, .115, .10), .025);
    foot = min(foot, length(vec3(h.x + .035, abs(h.y) - .06, abs(h.z) - .27)) - .028);
    add(min(ring, foot) * .9, BRASS_);
  }
  float in_ = smax(r - R_ + .162 - .10 * p.y, -p.y + .092, .38);
  // The skin of the syrup: rings run out from the thread.
  float far = length(p.xz - TIP.xz);
  float level = LEVEL + .020 * exp(-far * 3.) * cos(far * 21.) + .028 * exp(-max(-in_, 0.) / .035);
  float syrup = max(in_, (p.y - level) * .8);
  vec3 q = toSpoon(p);
  float sb = box(q - vec3(1.2, .05, 0), vec3(1.80, .34, .42), 0.);
  if (!skip(sb)) add(spoon(q), WOOD);
  // Syrup fills the spoon and hangs under it.
  if (sb < .3) {
    float wet = max((length((q - vec3(0, .10, 0)) / vec3(.42, .195, .295)) - 1.) * .19, q.y - .045);
    syrup = min(syrup, wet * .8);
  } else syrup = min(syrup, sb - .1);
  float tb = max(length(p.xz - TIP.xz) - .26, abs(p.y - 1.7) - .95);
  if (tb < .08) syrup = smin(syrup, thread(p), .04); else syrup = min(syrup, tb);
  // Small bubbles at the wall.
  if (false) {
    for (int k = 0; k < 2; k++) {
      float n = k == 0 ? 38. : 26., slot = atan(p.z, p.x) / 6.2831853 * n, c = floor(slot), h = hash21(vec2(c, 3. + float(k)));
      if (h < .45) continue;
      float a = (c + .5) / n * 6.2831853, R = .020 + .030 * hash21(vec2(c, 8. + float(k))), at = R_ - .07 - R - float(k) * (.06 + .1 * h);
      syrup = smin(syrup, length(p - vec3(cos(a) * at, LEVEL + .006, sin(a) * at)) - R, .010);
    }
  }
  addLiquid(syrup);
}
#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  if (id == POT_ && length(p.xz) > R_ - .12 + .1 * p.y) {
    vec2 q = vec2(atan(p.z, p.x) * 7., p.y * 4.6), c = floor(q); vec2 to = vec2(0); float sum = 1e-5;
    for (int i = 0; i < 9; i++) { vec2 g = c + vec2(i % 3, i / 3) - 1.; vec2 o = g + vec2(hash21(g), hash21(g + 7.)) - q; float w = exp(-7. * dot(o, o)); to += o * w; sum += w; }
    to /= sum; vec3 side = normalize(vec3(-p.z, 0., p.x));
    return n + (side * to.x + vec3(0, 1, 0) * to.y) * .17;
  }
  if (id == WOOD) { vec3 q = toSpoon(p); float g = noise3(q * vec3(2., 40., 40.)); return n + vec3(0., g - .5, .5 - g) * .10; }
  return n;
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == POT_) {
    float old = fbm2(vec2(atan(p.z, p.x) * 3., p.y * 2.2)), low = smoothstep(.45, .0, p.y);
    if (length(p.xz) < R_ - .10 + .1 * p.y && p.y < 1.29) return metal(vec3(.93, .60, .40), .22);
    return metal(mix(COPPER, vec3(.46, .19, .10), clamp(old * .7 + low * .55 - .12, 0., 1.)), mix(.17, .34, old));
  }
  if (id == BRASS_) return metal(GOLDEN * .92, .20);
  if (id == WOOD) {
    vec3 q = toSpoon(p); float g = noise3(q * vec3(1.6, 30., 30.)) * .6 + .4 * noise3(q * vec3(.8, 9., 9.));
    return solid(mix(vec3(.30, .125, .045), vec3(.56, .29, .115), g), .36, .045);
  }
  float g = noise2(p.xz * vec2(.7, 7.)) * .6 + .4 * noise2(p.xz * vec2(2.4, 34.));
  return Mat(KIND_SOLID, mix(vec3(.020, .011, .008), vec3(.052, .027, .017), g), .38, .045 * smoothstep(-6., -1.5, p.z), wet ? vec3(.80, .43, .14) * smoothstep(-1.6, -9., p.z) : vec3(0));
}
#define LAMPS 3
Lamp lampNo(int i) {
  if (i == 0) return panel(vec3(-5.6, 5.2, -5.4), vec3(0, 1.1, 0), 1.3, 1.8, vec3(1., .80, .54) * 46.);
  if (i == 1) return panel(vec3(6.0, 3.6, 2.4), vec3(0, 1.0, 0), .8, 1.9, vec3(1., .84, .64) * 17.);
  return panel(vec3(-3., 6., 6.), vec3(0, 1.0, 0), 1.6, 1.4, vec3(1., .86, .66) * 17.);
}
vec3 room(vec3 d) {
  vec3 c = mix(vec3(.020, .013, .010), vec3(.085, .062, .046), smoothstep(-.1, .9, d.y));
  // A warm wall stands far behind: only the syrup sees it.
  return c + vec3(.75, .47, .22) * smoothstep(.05, -.5, d.z) * smoothstep(-.35, .0, d.y) * smoothstep(.75, .2, d.y);
}
vec3 backdrop(vec3 d) { return mix(vec3(.030, .015, .010), vec3(.012, .007, .006), smoothstep(-.1, .3, d.y)); }
void camera() {
  look(vec3(.0, 4.9, 8.4), vec3(.10, 1.46, 0.), 2.42);
  sharpAt(vec3(.1, 1.4, .3), .10);
}
