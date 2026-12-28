// The tracer for the room (scenes/room.glsl). It adds up light and no colour:
// four channels at once, each for one group of the window's glass, or the red,
// green and blue of the room without the sun (BASE). studio/light.js cleans and
// saves them.

uniform vec2 size;
uniform uint frame;
layout(location = 0) out vec4 outLight;   // the light on each surface, its colour left out
layout(location = 1) out vec4 outAlbedo;  // the colour, and 1
layout(location = 2) out vec4 outNormal;  // direction and depth
layout(location = 3) out vec4 outSquare;  // for the noise estimate

#define BOUNCES 3

// ----------------------------------------------------------------- walking
vec2 slab(vec3 o, vec3 d, vec3 lo, vec3 hi) {
  vec3 k = 1. / d, a = (lo - o) * k, b = (hi - o) * k, m = min(a, b), n = max(a, b);
  return vec2(max(max(m.x, max(m.y, m.z)), 0.), min(n.x, min(n.y, n.z)));
}
const vec3 TH_LO = vec3(-9., LB - .06, -.02), TH_HI = vec3(RX + .01, SIGN_C.y + SIGN_H.y + .36, LZ + .06);
const vec3 WI_LO = vec3(RX - .22, WY - .24, WZ - WR * 1.2), WI_HI = vec3(RX + REC + TH + .01, WY + WR * 1.18, WZ + WR * 1.2);

// Walks to the nearest surface. n is left empty for the parts that are walked to.
bool trace(vec3 o, vec3 d, out float t, out int id, out vec3 n) {
  t = 1e4; id = 0; n = vec3(0);
  if (d.z < 0. && o.z > 0.) { t = -o.z / d.z; id = BACKWALL; n = vec3(0, 0, 1); }
  if (d.x > 0. && o.x < RX) {
    float s = (RX - o.x) / d.x; vec3 p = o + d * s;
    bool through = all(greaterThan(p.yz, WI_LO.yz)) && all(lessThan(p.yz, WI_HI.yz));
    if (s < t && !through) { t = s; id = SIDEWALL; n = vec3(-1, 0, 0); }
  }
  vec2 s = slab(o, d, TH_LO, TH_HI);
  if (s.x < min(s.y, t)) {
    float x = s.x, end = min(s.y, t);
    for (int i = 0; i < 110 && x < end; i++) {
      things(o + d * x);
      if (best < .0005 + x * .00002) { t = x; id = what; break; }
      x += best;
    }
  }
  s = slab(o, d, WI_LO, WI_HI);
  if (s.x < min(s.y, t)) {
    float x = s.x, end = min(s.y, t);
    for (int i = 0; i < 90 && x < end; i++) {
      windowParts(o + d * x);
      if (best < .0006 + x * .00002) { t = x; id = what; break; }
      x += best;
    }
  }
  if (id > 0 && id <= GLASS_ID) {
    vec3 p = o + d * t;
    n = vec3(0);
    if (id == GLASS_ID) n = vec3(-1, 0, 0);
    else for (int i = 0; i < 4; i++) {
      vec3 e = 2. * vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.;
      if (id >= GYPSUM) windowParts(p + e * .002); else things(p + e * .0008);
      n += e * best;
    }
    n = normalize(n + 1e-9);
  }
  return id > 0;
}
// 1 where nothing on the shelf or the wall stands between p and the lamp.
float open(vec3 o, vec3 d, float far) {
  vec2 s = slab(o, d, TH_LO, TH_HI);
  float x = max(s.x, .004), end = min(s.y, far);
  for (int i = 0; i < 70 && x < end; i++) {
    things(o + d * x);
    if (best < .0006) return 0.;
    x += max(best, .003);
  }
  return 1.;
}

// The same for the carved window itself, for its own shadows.
float openWindow(vec3 o, vec3 d) {
  vec2 s = slab(o, d, WI_LO, WI_HI);
  float x = .012;
  for (int i = 0; i < 40 && x < s.y; i++) {
    windowParts(o + d * x);
    if (best < .0008) return 0.;
    x += max(best, .004);
  }
  return 1.;
}

// ---------------------------------------------------------------- the path
vec4 radiance(vec3 o, vec3 d, inout vec4 albedo, inout vec4 normal) {
  vec4 sum = vec4(0), left = vec4(1);
  bool mirror = true;
  for (int b = 0; b <= BOUNCES; b++) {
    sampleDim = uint(1 + b * 6);
    float t; int id; vec3 n;
    bool hit = trace(o, d, t, id, n);
#ifndef BASE
    if (b == 0) { // the haze between the window and the wall
      vec2 s = slab(o, d, vec3(2., .4, .02), vec3(RX, WY + WR, WZ + WR * 1.05));
      float run = min(s.y, t) - s.x;
      if (run > 0.) {
        vec3 p = o + d * (s.x + run * rand2().x), to = coneDir(TO_SUN, SUN_SOFT * 2.2, rand2());
        vec4 g = sunAt(p, to);
        if (dot(g, g) > 0.) sum += g * run * HAZE * open(p, to, 1e3);
      }
    }
#endif
    if (!hit) {
      vec4 s = sky(d);
#ifdef BASE
      if (mirror && b > 0) { // what brass sees of the room behind us
        s.rgb = vec3(.018, .017, .016)
          + vec3(.36, .27, .18) * smoothstep(.55, 1., dot(d, normalize(vec3(-.35, .30, 1.))))
          + vec3(1., .82, .58) * 4.5 * lamp3(d)
          + vec3(.10, .13, .16) * smoothstep(.55, .62, d.y) * smoothstep(.80, .72, d.y);
      }
#endif
      sum += left * s;
      break;
    }
    vec3 p = o + d * t;
    if (id == GLASS_ID) {
      vec2 q = onWindow(p);
      vec4 g = glassAt(q) * handmade(q), e = textureLod(panes, paneUv(q), 0.);
      // Thick glass is fullest in its middle, and brighter toward the sky.
      float in_ = -min(min(e.x, e.y), min(e.z, e.w));
      g *= mix(.62, 1.12, smoothstep(0., .045, in_)) * (.86 + .30 * q.y);
      if (b == 0) { albedo += vec4(1); normal += vec4(n, t); }
#ifdef BASE
      sum += left * vec4(vec3(.010, .013, .016), 0.);
#else
      sum += left * g * (mirror ? GLOW : .5 + GLOW * .9 * smoothstep(1.7, .6, t)) /* the reveal beside a pane catches its colour */;
#endif
      break;
    }
    Skin s = skin(id, p, n);
    if (dot(n, d) > -.01) n = normalize(n - d * (dot(n, d) + .01));
    if (b == 0) {
      albedo += vec4(s.color, 1); normal += vec4(n, t);
      left *= mix(.76, 1., smoothstep(3.2, 6.6, p.x)); // the words' side stays dusky
    }
#ifdef BASE
    vec4 body = vec4(s.color, 1.);
#else
    vec4 body = vec4(s.shiny ? .8 : luma(s.color));
#endif
    // The picture holds the light alone: the first surface's colour is put back later.
    if (b > 0) left *= body;
    o = p + n * .003;
    if (s.shiny) {
      vec3 h = ggxHalf(-d, n, s.rough * s.rough, rand2());
      d = reflect(d, h);
      if (dot(d, n) <= 0.) break;
      continue;
    }
#ifdef BASE
    {
      vec2 r = rand2() * 2. - 1.;
      r = sign(r) * (1. - sqrt(1. - abs(r))); // brighter in its middle
      vec3 q = DOOR + vec3(r * DOOR_H, 0), to = q - o;
      float far = length(to); to /= far;
      float c = dot(n, to);
      if (c > 0. && frameOpen(o, q, id) > 0.) {
        float v = open(o, to, far) * frameOpen(o, q, id);
        if (v > 0. && id == GYPSUM) v *= openWindow(o, to);
        vec3 face = b == 0 && (id == SIGN || id == SWEETS || id == CARD) ? FACE_DOOR : vec3(1);
        sum += left * vec4(DOOR_LIGHT * face, 0.) * c * v * 280. / (far * far);
      }
      if (id == GYPSUM || id == SIDEWALL) { // the cool sky, across the room onto the window's wall
        vec2 e = rand2() * 2. - 1.;
        to = normalize(vec3(-1., .55 + .35 * e.x, .55 + .45 * e.y));
        c = dot(n, to);
        if (c > 0.) sum += left * vec4(vec3(.62, .84, 1.) * .034, 0.) * smoothstep(10., 7., p.z)
          * smoothstep(0., .5, p.z) * c * (id == GYPSUM ? 2.1 * openWindow(o, to) : 1.);
      }
    }
#else
    {
      vec3 to = coneDir(TO_SUN, SUN_SOFT, rand2());
      float c = dot(n, to);
      if (c > 0.) {
        vec4 g = sunAt(o, to);
        if (dot(g, g) > 0.) {
          float k = b == 0 && (id == SIGN || id == SWEETS || id == CARD) ? FACE_SUN : b > 0 ? SUN_AGAIN : 1.;
          sum += left * g * SUN * c * k * open(o, to, 1e3);
        }
      }
    }
#endif
    mirror = false;
    sampleDim = uint(1 + b * 6 + 5);
    d = cosineDir(n, rand2());
  }
  return sum;
}

void main() {
  uvec2 px = uvec2(gl_FragCoord.xy);
  pixelSeed = mixBits(px.x + mixBits(px.y + 1u));
  sampleIndex = frame;
  sampleDim = 0u;
  vec2 r = rand2() * 2. - 1.;
  r = sign(r) * (1. - sqrt(1. - abs(r))) * .75;
  vec2 uv = (gl_FragCoord.xy + r) / size;
  vec3 at = vec3(FRAME.xy + uv * FRAME.zw, 0.);
  vec4 albedo = vec4(0), normal = vec4(0);
  vec4 c = radiance(EYE, normalize(at - EYE), albedo, normal);
  if (any(isnan(c)) || any(isinf(c))) c = vec4(0);
  c = min(c, vec4(8.));
  outLight = c;
  if (any(isnan(albedo)) || any(isnan(normal)) || any(isinf(normal))) { albedo = vec4(.02, .02, .02, 1.); normal = vec4(0, 0, 1, 1); }
  outAlbedo = albedo;
  outNormal = normal;
  outSquare = c * c;
}
