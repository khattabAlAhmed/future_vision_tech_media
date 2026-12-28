// Eight pieces of coloured glass, each an almond standing upright,
// cast thick and domed, in one row in the order of `glassNames`. The light
// comes in at the upper left and leaves, gathered, at the lower right.
#define ORTHO 2.4
const vec3 BOX_MIN = O + vec3(-4.80, -1.20, -.05);
const vec3 BOX_MAX = O + vec3(4.80, 1.20, .62);
#define GEM 0
#define DARK_ 1
#undef GLASS_DEPTH
#define GLASS_DEPTH 2.5
#undef HIT_GROW
#define HIT_GROW .000001
#undef DEPTH
#define DEPTH 14

const float L = 1.115;   // half length
const float W = .465;    // half width: 2.4 to 1

float cellOf(float x) { return clamp(floor(x / 1.2 + 4.), 0., 7.); }
float almond2(vec2 k, float l, float w) {
  float R = (l * l + w * w) / (2. * w);
  return length(vec2(abs(k.x) + R - w, k.y)) - R;
}
float h1(float n) { return fract(sin(n * 91.7) * 4371.3); }

void shapes(vec3 p) {
  vec3 q = p - O;
  float i = cellOf(q.x);
  vec2 k = vec2(q.x - (i - 3.5) * 1.2, q.y);
  float d = almond2(k, L, W);
  // Cast in sand and polished: a dome over the whole face, a soft belly at the back.
  float R = (L * L + W * W) / (2. * W);
  float wide = max(sqrt(max(R * R - k.y * k.y, 0.)) - (R - W), 1e-3), u = min(abs(k.x) / wide, 1.);
  float wob = .012 * (noise2(k * 3.2 + i * 11.) - .5);
  float top_ = .10 + .40 * pow(wide / W, .75) * sqrt(1. - u * u * .96) + wob;
  float gem = roundMax(d, (q.z - top_) * .62, .03);
  gem = max(gem, .012 - q.z);
#ifdef BLACK
  add(gem * .8, DARK_);
#else
  // One or two bubbles that stayed in the glass.
  vec3 b1 = vec3(k - vec2(.10 - .20 * h1(i + 3.), .28 - .5 * h1(i + 1.)), q.z - .24), b2 = vec3(k - vec2(-.12 + .16 * h1(i + 5.), -.42 + .30 * h1(i + 8.)), q.z - .20);
  float bub = length(b1 * vec3(1., .82, 1.)) - (.026 + .014 * h1(i + 2.));
  if (h1(i + 4.) > .35) bub = min(bub, length(b2) - .017);
  addGlass(max(gem * .9, -bub), GEM);
#endif
}

vec3 tone(float i) {
  return i < .5 ? hex(0xB3223A) : i < 1.5 ? hex(0xF0644C) : i < 2.5 ? hex(0xF2A541) : i < 3.5 ? hex(0x2F8A5B)
       : i < 4.5 ? hex(0x1FA7B5) : i < 5.5 ? hex(0x23478F) : i < 6.5 ? hex(0x6C3A86) : hex(0x17383A);
}

// What the glass stands in: a soft window at the upper left in front of it, and
// behind it a pale sheet, brighter where the light comes from.
vec3 body = vec3(1.);   // the colour of the piece the ray is in
vec3 table(vec3 d) {
  if (d.z < 0.) {
    float t = dot(d, normalize(vec3(-.62, .62, -.42)));
    return body * vec3(1., .985, .96) * (.42 + 1.55 * smoothstep(.30, .86, t) + .9 * smoothstep(.86, 1., t));
  }
  return mix(vec3(.10, .11, .115), vec3(.34, .36, .37), .5 + .5 * d.y);
}
vec3 sash(vec3 d) {
  if (d.z < 0.) return vec3(0.);
  vec3 w = normalize(vec3(-.52, .62, .72));
  float z = dot(d, w);
  if (z <= 0.) return vec3(0.);
  mat3 m = basis(w);
  vec2 q = vec2(dot(d, m[0]), dot(d, m[1])) / z;
  float a = max(abs(q.x) - .34, abs(q.y) - .52), bars = min(abs(q.x), abs(q.y - .08));
  return vec3(1., .985, .96) * 8. * smoothstep(.05, -.03, a) * smoothstep(.020, .045, bars);
}
#define THROUGH table
#define ambient table
#define lamps sash

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return black();
#else
  vec3 q = p - O;
  float i = cellOf(q.x);
  vec2 k = vec2(q.x - (i - 3.5) * 1.2, q.y);
  vec3 c = tone(i);
  // Deep glass: what is left of the light after about one unit.
  body = pow(c, vec3(.24));
  // Streaks that run through the glass where two pours met.
  float flow = noise2(vec2(k.x * 5.5 + 1.6 * noise2(k * 2.1 + i * 9.), k.y * 1.15 + i * 5.)) * .7 + noise2(vec2(k.x * 13. + 2. * noise2(k * 3. + i), k.y * 2.6 + i * 3.)) * .3;
  Mat m = glass(max(pow(c, vec3(.62 + .80 * flow)), vec3(.0045)));
  // The caustic: light gathered along the lower right edge.
  float d = almond2(k, L, W);
  float turn = dot(normalize(k * vec2(1.6, .75) + 1e-4), normalize(vec2(.62, -.62)));
  float e = (-d - .062) / .030, hot = exp(-e * e) * smoothstep(.10, .85, turn);
  float wide = exp(-max(-d - .05, 0.) / .11) * smoothstep(.0, .05, -d) * smoothstep(-.1, .9, turn);
  vec3 rich = pow(c / maxOf(c), vec3(1.15)) * mix(maxOf(c), 1., .22);
  m.glow = mix(rich, vec3(1., .97, .90), .10 + .42 * hot * smoothstep(.80, 1., turn)) * hot * 1.05 + rich * wide * .30;
  return m;
#endif
}

void camera() { look(O + vec3(0., 0., 20.), O, 20. / 2.4); }
