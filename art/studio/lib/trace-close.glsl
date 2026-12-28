// The tracer for close.glsl: no perspective, dusk from the upper left. With
// LAMPS only the light of the room behind, in grey.
uniform vec2 size;
uniform uint frame;
layout(location = 0) out vec4 outLight;
layout(location = 1) out vec4 outAlbedo;
layout(location = 2) out vec4 outNormal;
layout(location = 3) out vec4 outSquare;

const vec3 SUNSET = vec3(-.600, .560, .571);

vec3 dome(vec3 d) {
  vec3 c = mix(vec3(.17, .22, .30), vec3(.13, .21, .345), smoothstep(.0, .9, d.y));
  c += vec3(1., .70, .46) * pow(max(dot(d, SUNSET), 0.), 4.) * 1.0;
  return mix(vec3(.055, .046, .042), c, smoothstep(-.25, .35, d.y));
}
// What polished things see: a bright west, a dark street, a strip of sky.
vec3 mirrorAt(vec3 d) {
  vec3 c = mix(vec3(.020, .018, .018), vec3(.16, .22, .32), smoothstep(-.1, .7, d.y));
  c += vec3(2.6, 1.9, 1.2) * smoothstep(.80, .97, dot(d, normalize(vec3(-.75, .45, .48))));
  c += vec3(.55, .65, .80) * smoothstep(.10, .0, abs(d.y - .62)) * smoothstep(.0, .3, d.z);
  return c + vec3(.30, .16, .08) * smoothstep(.90, .99, dot(d, normalize(vec3(.8, -.2, .55))));
}
int walk(vec3 o, vec3 d, float far, int steps, out float t) {
  t = o.z > .60 ? (.60 - o.z) / d.z : 0.;
  if (t < 0.) return 0;
  for (int i = 0; i < 160; i++) {
    if (i >= steps || t > far) return 0;
    vec3 p = o + d * t;
    if ((d.z > 0. && p.z > .64) || p.z < -.75 || abs(p.x) > FRAME.z * .5 + .3 || abs(p.y) > FRAME.w * .5 + .3) return 0;
    float e = field(p);
    if (e < .0007) return what;
    t += e * .82;
  }
  return 0;
}
vec3 normalAt(vec3 p, float h) {
  vec3 n = vec3(0);
  for (int i = 0; i < 4; i++) {
    vec3 e = 2. * vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.;
    n += e * field(p + e * h);
  }
  return normalize(n + 1e-9);
}
#if KIND == 1
vec3 paneTone(float id) {
  int k = int(id);
  if (k >= 40) return hex(0xF2A541);
  if (k >= 20) return k % 2 == 0 ? hex(0x5EC6D0) : hex(0xF2A541);
  int m = k < 5 ? k : 8 - k;
  return m == 0 ? hex(0x159086) : m == 1 ? hex(0xFF6544) : m == 2 ? hex(0x46C8D8) : m == 3 ? hex(0xFFA52E) : hex(0xFF6544);
}
#endif

vec4 radiance(vec3 o, vec3 d, inout vec4 albedo, inout vec4 normal) {
  vec3 sum = vec3(0), left = vec3(1);
  bool mirror = false;
  for (int b = 0; b < 3; b++) {
    sampleDim = uint(2 + b * 6);
    float t;
    int id = walk(o, d, 9., b == 0 ? 150 : 60, t);
    vec3 p = o + d * t;
    if (id == 0) {
#ifndef LAMPS
      if (b > 0) sum += left * (mirror ? mirrorAt(d) : d.z < -.02 ? vec3(.012) : dome(d));
#endif
      break;
    }
    vec3 n = normalAt(p, .0012);
    if (id == PLASTER_ && b == 0) n = normalize(n + vec3(.075 * vec2(wave(p.xy * 6.), wave(p.xy * 9. + 9.)) + .060 * vec2(wave(p.xy * 37.), wave(p.xy * 37. + 5.)), 0.));
    if (dot(n, d) > -.01) n = normalize(n - d * (dot(n, d) + .01));
#if KIND == 1
    if (id == GLASS_) {
      float pid; vec2 m = (p.xy - vec2(0., SPRING)) / RM;
      float in_ = -panes2(m, pid) * RM;
      float streak = noise2(vec2(p.x * 9. + pid * 3., p.y * 9.) + 2. * noise2(p.xy * 4.)), fine = noise2(p.xy * 60.);
      if (b == 0) { albedo += vec4(1); normal += vec4(n, t); }
#ifdef LAMPS
      float r = length(m - vec2(0., .1));
      sum += left * (.45 + .55 * exp(-r * r * 1.2)) * (.72 + .40 * streak) * (.93 + .14 * fine) * mix(.45, 1., smoothstep(.0, .035, in_)) * .92;
#else
      vec3 c = pow(paneTone(pid), vec3(1.2)) * (.040 + .055 * streak) * mix(.4, 1., smoothstep(.0, .05, in_));
      vec3 g = normalize(n + vec3(.10 * vec2(wave(p.xy * 5.), wave(p.xy * 5. + 7.)), 0.));
      vec3 r = reflect(d, g);
      sum += left * (c + (.05 + .4 * pow(1. - abs(dot(d, g)), 4.)) * mirrorAt(r));
      // The evening sky lies across all the panes as one pale reflection.
      float s = p.x * .80 + p.y * .55 + .16 * noise2(p.xy * 2.) - .20;
      sum += left * vec3(.55, .74, .86) * .030 * smoothstep(-.42, -.20, s) * smoothstep(.22, .0, s);
#endif
      break;
    }
#endif
    float shine;
    vec3 body = colorOf(id, p, n, shine);
#ifdef LAMPS
    body = vec3(luma(body)); 
#endif
    if (b == 0) { albedo += vec4(body, 1); normal += vec4(n, t); } else left *= body;
    vec3 from = p + n * .003;
    if (shine > .5) {
      vec3 h = ggxHalf(-d, n, .06, rand2());
      d = reflect(d, h); o = from; mirror = true;
      if (dot(d, n) <= 0.) break;
      continue;
    }
    mirror = false;
    vec3 to; float c, s;
#ifdef LAMPS
#if KIND == 1
    vec2 pickOne = rand2(), r = rand2();
    vec3 at; float power;
    if (pickOne.x < .6) { // the lit room behind the opening
      at = vec3(OPEN_MID + OPEN * (r * 2. - 1.), -.56);
      to = at - from; float l = dot(to, to); to /= sqrt(l); c = dot(n, to);
      power = 3.5 * max(-to.z, 0.) / (l + .02) / PI * .80 / .6;
    } else {              // the glow in the evening air before it
      at = vec3(OPEN_MID + vec2(.75, .95) * (r * 2. - 1.), .46 + .25 * pickOne.y);
      to = at - from; float l = dot(to, to); to /= sqrt(l); c = dot(n, to);
      power = .215 / (l + .28) * exp(-l * .32) / .4;
    }
    if (c > 0. && walk(from + to * .003, to, length(at - from) - .02, 60, s) == 0) sum += left * power * c * 1.2;
#endif
#else
    to = coneDir(SUNSET, .34, rand2()); c = dot(n, to);
    if (c > 0. && walk(from + to * .003, to, 5., 70, s) == 0) sum += left * vec3(1., .75, .54) * 1.05 * c;
    if (b == 2) sum += left * vec3(.05, .06, .075);
#endif
    d = cosineDir(n, rand2());
    o = from;
  }
  return vec4(sum, 1.);
}

void main() {
  uvec2 px = uvec2(gl_FragCoord.xy);
  pixelSeed = mixBits(px.x + mixBits(px.y + 1u));
  sampleIndex = frame; sampleDim = 0u;
  vec2 r = rand2() * 2. - 1.;
  r = sign(r) * (1. - sqrt(1. - abs(r))) * .75;
  vec2 at = FRAME.xy + (gl_FragCoord.xy + r) / size * FRAME.zw;
  vec4 albedo = vec4(0), normal = vec4(0);
  vec4 c = radiance(vec3(at, 3.), vec3(0, 0, -1), albedo, normal);
  if (any(isnan(c)) || any(isinf(c))) c = vec4(0);
  c = min(c, vec4(6.));
  outLight = c;
  if (any(isnan(albedo)) || any(isnan(normal)) || any(isinf(normal))) { albedo = vec4(.02, .02, .02, 1.); normal = vec4(0, 0, 1, 1); }
  outAlbedo = albedo; outNormal = normal; outSquare = c * c;
}
