// The tracer for the tower house (scenes/house.glsl). Without LAMPS it adds up
// the dusk in red, green and blue; with LAMPS the white light of the rooms, one
// channel for each group of windows, (row % 2) * 2 + (column % 2).
uniform vec2 size;
uniform uint frame;
layout(location = 0) out vec4 outLight;   // light on the first surface, its colour left out
layout(location = 1) out vec4 outAlbedo;
layout(location = 2) out vec4 outNormal;
layout(location = 3) out vec4 outSquare;

const vec3 WEST = vec3(-.800, .270, .535);   // where the last glow comes from
const float LO = -3.4, HI = 6. * FH + 1.0;

// ------------------------------------------------------------------ the sky
float ridge(float x, float k) { return noise2(vec2(x, k)) * .5 + noise2(vec2(x * 2.3, k + 3.)) * .27 + noise2(vec2(x * 5.1, k + 8.)) * .13; }
// One row of far houses as a height, softened by the lens: 1 inside.
float skyline(vec2 p, float seed, float wide, float base, float tall, float soft) {
  float in_ = 0.;
  for (int j = -1; j <= 1; j++) {
    float i = floor(p.x / wide) + float(j), a = hash21(vec2(i, seed)), b = hash21(vec2(i, seed + 5.)), e = hash21(vec2(i, seed + 9.));
    float c = (i + .5 + (b - .5) * .5) * wide, h = base + tall * a * a, w = wide * (.34 + .26 * e);
    float d = max(abs(p.x - c) - w, p.y - h);
    d = min(d, max(abs(p.x - c - w * (e - .5)) - w * .48, p.y - h - wide * (.22 + .3 * b)));
    in_ = max(in_, smoothstep(soft, -soft, d));
  }
  return in_;
}
vec3 neighbour(vec3 c, vec2 p, float half_, float top, float seed) {
  const float soft = .0085;
  p.x += .004 * sin(p.y * 9. + seed);
  float n = .040, cx = abs(p.x - round(p.x / n) * n);
  float in_ = smoothstep(soft, -soft, max(abs(p.x) - half_, p.y - top - .010 * smoothstep(.018, .004, cx)));
  if (in_ <= 0.) return c;
  float low = top - p.y, fl = .125, b = low - .034, v = b - floor(b / fl) * fl;
  float white = .8 * smoothstep(soft, -soft, low - .014) + .40 * smoothstep(.014, .0, min(v, fl - v)) * step(0., b);
  float bx = .094, u = p.x + bx * .5 * seed - floor((p.x + bx * .5 * seed) / bx) * bx - bx * .5;
  float win = max(abs(u) - .016, abs(v - .068) - .030), ring_ = win - .009;
  white = max(white, .36 * smoothstep(soft, -soft, ring_));
  vec3 wall = mix(vec3(.0125, .0088, .0092), vec3(.030, .031, .040), clamp(white, 0., 1.)) * mix(1.1, .45, smoothstep(.0, .35, low));
  wall = mix(wall, vec3(.0030, .0040, .0070), .9 * smoothstep(soft, -soft, win));
  return mix(c, wall, in_);
}
vec3 backdrop(vec2 p) { // p in metres on the wall's plane
  float y = (p.y - FRAME.y) / FRAME.w, x = (p.x - FRAME.x) / FRAME.w;
#ifdef PHONE
  y = .62 + .38 * y;
#endif
#ifndef PHONE
  x *= 1.7778 * FRAME.w / FRAME.z;
#endif
  float west = smoothstep(1.35, -.15, x);
  vec3 c = mix(vec3(.034, .094, .180), vec3(.0060, .0205, .056), smoothstep(.08, .98, y));
  c = mix(c, vec3(.120, .108, .150), .42 * exp(-pow(max(y - .13, 0.) / .155, 1.5)) * (.35 + .65 * west));
  c = mix(c, vec3(.66, .245, .090), .80 * exp(-pow(max(y - .140, 0.) / .060, 1.30)) * (.22 + .78 * west));
  // Thin clouds, long and low, their feet still warm.
  vec2 q = vec2(x * 1.5 + y * .7, y * 9.5 + 1.1 * noise2(vec2(x * 2.2, y * 4.)));
  float n = fbm(q * 1.3 + 4.);
  float cloud = smoothstep(.47, .78, n) * smoothstep(.16, .30, y) * smoothstep(1.0, .45, y);
  c = mix(c, mix(vec3(.026, .052, .098), vec3(.30, .125, .085), exp(-pow(y / .30, 2.))), cloud * .40);
  // Mountains, then the town, both out of focus.
  float h = .150 + .085 * (ridge(x * 1.9 + 3., 1.) - .35);
  c = mix(c, vec3(.0165, .0290, .0520), smoothstep(.011, -.011, y - h) * .92);
  h = .112 + .06 * (ridge(x * 2.7 + 9., 4.) - .35);
  c = mix(c, vec3(.0100, .0165, .0300), smoothstep(.011, -.011, y - h) * .90);
  c = mix(c, vec3(.0058, .0088, .0155), skyline(vec2(x, y), 3., .066, .040, .070, .0085));
  c = mix(c, vec3(.0040, .0050, .0080), skyline(vec2(x + .03, y), 17., .115, -.015, .085, .0120));
  // Two neighbours, just behind and out of focus.
  c = neighbour(c, vec2(x - 1.700, y), .13, .400, 2.);
  c = neighbour(c, vec2(x - .852, y), .062, .205, 5.);
  return c;
}
// What lights the front: the open sky, the street, the houses across.
vec3 dome(vec3 d) {
  vec3 c = mix(vec3(.066, .118, .200), vec3(.034, .078, .165), smoothstep(.0, .9, d.y));
  float w = max(dot(d, WEST), 0.);
  c += vec3(.62, .27, .12) * pow(w, 5.) * .45;
  return mix(vec3(.018, .015, .014), c, smoothstep(-.06, .16, d.y));
}
// The same, seen in a window pane: the sky over the roofs across the street.
vec3 inPane(vec3 d, float w) {
  float roofs = .07 + .05 * noise2(vec2(d.x * 7. + w, 1.)) + .06 * step(.55, noise2(vec2(floor(d.x * 9. + w * 3.), 4.)));
  return mix(vec3(.004, .0045, .007), vec3(.060, .115, .240) + vec3(.16, .07, .03) * smoothstep(.0, -.5, d.x), smoothstep(roofs - .012, roofs + .012, d.y));
}

// ------------------------------------------------------------------ walking
int walk(vec3 o, vec3 d, float far, int steps, out float t) {
  // Into the slab that holds the front.
  t = 0.;
  if (o.z > .55) t = (.55 - o.z) / d.z;
  if (t < 0.) return 0;
  for (int i = 0; i < 280; i++) {
    if (i >= steps || t > far) return 0;
    vec3 p = o + d * t;
    if ((d.z > 0. && p.z > .56) || p.y < LO || p.y > HI + .6 || abs(p.x) > HALF_W + .7 || p.z < -9.) return 0;
    float e = field(p);
    if (e < .0011 + .00004 * t) return what;
    t += e * .86;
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

// ---------------------------------------------------------------- the rooms
// A plain white room behind the opening, one lamp under its ceiling.
float roomLight(vec3 q, vec3 d, float seed) {
  vec3 lo = vec3(-1.05, .05, -2.15), hi = vec3(1.05, 1.98, -.26);
  vec3 k = 1. / d, a = (lo - q) * k, b = (hi - q) * k, m = max(a, b);
  float t = min(m.x, min(m.y, m.z));
  vec3 p = q + d * t, n = t == m.z ? vec3(0, 0, 1) : t == m.x ? vec3(-sign(d.x), 0, 0) : vec3(0, -sign(d.y), 0);
  // The lamp hangs high at one side; the far corners stay dark.
  vec3 lamp = vec3((fract(seed * 5.7) < .5 ? -1. : 1.) * (.09 + .13 * fract(seed * 11.3)), 1.27 + .10 * fract(seed * 3.1), -REC) - d / d.z * .52;
  float past = length(cross(normalize(d), lamp - q));
  vec3 to = lamp + vec3(0., 0., -.75) - p;
  float r = dot(to, to), l = max(dot(n, to), 0.) / sqrt(r) / (r + .22);
  float e = .34 + 1.05 * l;
  if (abs(n.x) > .5) e *= .55;
  if (n.y > .5) e *= .60;
  vec2 near_ = abs(p.xy - vec2(0., 1.01)) - vec2(1.05, .97);          // corners gather shade
  if (n.z > .5) e *= mix(.55, 1., smoothstep(.0, -.34, max(near_.x, near_.y)));
  e += .75 * exp(-past * past / .085) + 1.75 / (1. + pow(past / .080, 2.4));
  if (n.y < -.5) e *= .35 + .5 * smoothstep(.10, .16, abs(fract(p.z / .38) - .5)); // beams
  if (n.z > .5) { // a shelf runs round the room, as in every old house
    e *= 1. - .45 * smoothstep(.022, .008, abs(p.y - 1.66));
    e *= mix(.72, 1., smoothstep(.10, .55, p.y));
  }
  if (seed < .62) { // thin curtains drawn to the sides
    float w = .15 + .10 * fract(seed * 7.3) + .05 * sin(q.y * 2.4 + seed * 20.), x = .405 - abs(q.x);
    float fold = .5 + .5 * sin(x * 150. + 3. * sin(q.y * 3. + seed * 9.));
    e = mix(e, (.12 + .40 * e) * (.55 + .75 * fold), smoothstep(w, w - .035, x) * .88);
  }
  return e;
}
float glassLight(vec2 m, float id) {
  // Hand made glass: every pane a little different, fullest low in the middle.
  vec2 c = m / MOON;
  float each = hash21(floor(c * 5.3 + id * 7.));
  float streak = noise2(m * vec2(34., 11.) + id);
  return (.42 + .85 * exp(-dot(c - vec2(.35 * sin(id * 2.7), .18), c - vec2(.35 * sin(id * 2.7), .18)) * 3.0)) * (.80 + .26 * each) * (.86 + .24 * streak);
}

// The window of group g nearest to p: its bay in x and y, and its day.
vec3 nearest(vec2 p, int g) {
  float cx = float(g & 1), ry = float(g >> 1);
  float c = clamp(cx + 2. * round((p.x / CW + 2. - cx) * .5), cx, cx > .5 ? 3. : 4.);
  float row = 5. - (p.y - 1.4) / FH;
  float r = clamp(ry + 2. * round((row - ry) * .5), ry, ry > .5 ? 5. : 4.);
  int i = int(r * 5. + c);
  return vec3(vec2((c - 2.) * CW, (5. - r) * FH) + JIT[i], float(i));
}

vec4 radiance(vec3 o, vec3 d, inout vec4 albedo, inout vec4 normal) {
  vec4 sum = vec4(0);
  vec3 left = vec3(1);
  for (int b = 0; b < 2; b++) {
    sampleDim = uint(2 + b * 8);
    float t;
    int id = walk(o, d, 60., b == 0 ? 280 : 46, t);
    vec3 p = o + d * t;
    if (id == 0) {
      if (b == 0) {
        albedo += vec4(1); normal += vec4(0, 0, 1, 40.);
#ifndef LAMPS
        vec3 at = o + d * (o.z / -d.z);
        sum.rgb += backdrop(at.xy);
#endif
      }
#ifndef LAMPS
      else sum.rgb += left * dome(d) * mix(.52, 1.12, smoothstep(-1., 17., o.y));
#endif
      break;
    }
    field(p);
    vec2 q = bay; int day_ = day; int group = (int(5. - floor_) % 2) * 2 + (day_ % 5) % 2;
    vec3 n = normalAt(p, b == 0 ? .0045 : .01);
    if (dot(n, d) > -.01) n = normalize(n - d * (dot(n, d) + .01));
    if (id == PANE_ || id == GLASS_) {
      bool pane_ = id == PANE_;
      vec4 pick = vec4(equal(ivec4(group), ivec4(0, 1, 2, 3)));
      vec3 body = vec3(1);
      vec2 m = q - vec2(0., SPRING);
      float w = float(day_);
#ifdef LAMPS
      float e = pane_ ? roomLight(vec3(q, p.z), d, hash21(vec2(w, 3.))) : glassLight(m, w);
      sum += (b == 0 ? 1. : .7 * luma(left)) * e * pick;
#else
      // Dark glass: the sky across the street, and a little colour of its own.
      vec3 lean = normalize(vec3(.045 * (hash21(vec2(w, 1.)) - .5) + .012 * sin(q.y * 9. + w), .05 * (hash21(vec2(w, 2.)) - .4) + .010 * sin(q.x * 11. + w * 2.), 1.));
      vec3 r = reflect(d, lean);
      float f = pane_ ? .085 : .075;
      vec3 c = inPane(r, w * 1.7) * f;
      if (pane_) c += vec3(.0045, .0042, .0045) * (.6 + .8 * smoothstep(1.5, .6, q.y));
      else {
        float each = hash21(floor(m / MOON * 5.3 + w * 7.));
        vec3 tone = each < .30 ? vec3(.55, .25, .05) : each < .55 ? vec3(.05, .30, .32) : each < .78 ? vec3(.55, .10, .05) : vec3(.10, .34, .16);
        c = c * .7 + tone * .020;
      }
      sum.rgb += left * c;
#endif
      if (b == 0) { albedo += vec4(1); normal += vec4(n, t); }
      break;
    }
    vec3 body = colorOf(id, p, n);
    if (b == 0) { albedo += vec4(body, 1); normal += vec4(n, t); }
#ifdef LAMPS
    else left *= luma(body);
#else
    else left *= body;
#endif
    vec3 from = p + n * .006;
    vec3 to; float far, c;
#ifdef LAMPS
    // One of the four nearest windows, the near one more often.
    vec2 pickOne = rand2(), r = rand2();
    int g = group; float share = .46;
    if (pickOne.x > .46) { g = (group + 1 + int(min((pickOne.x - .46) / .18, 2.))) % 4; share = .18; }
    vec3 win = nearest(p.xy, g);
    float power;
    if (pickOne.y < .5) {
      // The light in the opening itself: it reaches the reveals and the sill.
      vec3 at; float e;
      if (r.x < .70) { at = vec3(vec2(-.405, .55) + vec2(.81, .98) * vec2(r.x / .70, r.y), -REC + .012); e = .794 / .70 * .85; }
      else { float a = PI * (r.x - .70) / .30, s = sqrt(r.y) * MOON; at = vec3(cos(a) * s, SPRING + sin(a) * s, -.105); e = .393 / .30 * .42; }
      to = vec3(win.xy, 0.) + at - from;
      float l = dot(to, to); far = sqrt(l); to /= far; c = dot(n, to);
      power = e * max(-to.z, 0.) / (l + .006) / PI * 2.;
    } else {
      // The glow of a lit room in the evening air just before it.
      vec2 k = r * 2. - 1.;
      vec3 at = vec3(k.x * .36, 1.12 + k.y * .62, .30 + .16 * fract(r.x * 7.31 + r.y * 3.17));
      to = vec3(win.xy, 0.) + at - from;
      float l = dot(to, to); far = sqrt(l); to /= far; c = dot(n, to);
      power = .80 / (l + .36) * exp(-l * .46) * 2.;
    }
    if (c > 0. && power * c > 1e-5) {
      float s;
      if (walk(from + to * .004, to, far - .03, 40, s) == 0) {
        vec4 pick = vec4(equal(ivec4(g), ivec4(0, 1, 2, 3)));
        sum += luma(left) * power * c / share * pick;
      }
    }
#else
    to = coneDir(WEST, .30, rand2()); c = dot(n, to);
    if (c > 0.) {
      float s;
      if (walk(from + to * .004, to, 9., 60, s) == 0) sum.rgb += left * vec3(1., .46, .20) * .95 * smoothstep(2., 17., p.y) * smoothstep(9., -6., p.x) * c;
    }
    if (b == 1) sum.rgb += left * vec3(.015, .021, .031);
#endif
    d = cosineDir(n, rand2());
    o = from;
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
  c = min(c, vec4(6.));
  outLight = c;
  if (any(isnan(albedo)) || any(isnan(normal)) || any(isinf(normal))) { albedo = vec4(.02, .02, .02, 1.); normal = vec4(0, 0, 1, 1); }
  outAlbedo = albedo;
  outNormal = normal;
  outSquare = c * c;
}
