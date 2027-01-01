// Random numbers, brand colours and small maths. Every scene can use these.

#define PI 3.14159265

// ---------------------------------------------------------------------------
// Samples. An Owen scrambled Sobol sequence (Burley 2020): each pixel gets its
// own shuffle of a sequence that fills the square evenly, so the picture is
// clean with far fewer rays than plain random numbers. The seed is fixed: the
// same source always gives the same picture. Use 64, 128 or 256 samples.

uint pixelSeed;
uint sampleIndex;
uint sampleDim;

uint mixBits(uint x) {
  x ^= x >> 16u; x *= 0x7feb352du;
  x ^= x >> 15u; x *= 0x846ca68bu;
  return x ^ (x >> 16u);
}
uint reverseBits(uint x) {
  x = (x >> 16u) | (x << 16u);
  x = ((x & 0x00ff00ffu) << 8u) | ((x & 0xff00ff00u) >> 8u);
  x = ((x & 0x0f0f0f0fu) << 4u) | ((x & 0xf0f0f0f0u) >> 4u);
  x = ((x & 0x33333333u) << 2u) | ((x & 0xccccccccu) >> 2u);
  return ((x & 0x55555555u) << 1u) | ((x & 0xaaaaaaaau) >> 1u);
}
uint owenReversed(uint x, uint seed) {
  x += seed;
  x ^= x * 0x6c50b47cu;
  x ^= x * 0xb82f1e52u;
  x ^= x * 0xc7afe638u;
  return x ^ (x * 0x8d22f6e6u);
}
// Two numbers from 0 to 1. Each call is the next pair of dimensions.
vec2 rand2() {
  uint seed = mixBits(pixelSeed + sampleDim * 0x9e3779b9u);
  sampleDim++;
  uint i = reverseBits(owenReversed(reverseBits(sampleIndex), seed)) & 255u;
  uint x = reverseBits(i);
  uint y = 0u;
  uint v = 0x80000000u;
  for (int k = 0; k < 8; k++) {
    y ^= ((i >> uint(k)) & 1u) * v;
    v ^= v >> 1u;
  }
  x = reverseBits(owenReversed(reverseBits(x), mixBits(seed ^ 0xa511e9b3u)));
  y = reverseBits(owenReversed(reverseBits(y), mixBits(seed ^ 0x63d83595u)));
  return vec2(x >> 8u, y >> 8u) / 16777216.;
}

// ---------------------------------------------------------------------------
// Colour. hex(0x1F5C5A) is a design.md colour in linear light.

vec3 hex(int c) {
  return pow(vec3((c >> 16) & 255, (c >> 8) & 255, c & 255) / 255., vec3(2.2));
}
#define INK_950 hex(0x0E1F21)
#define INK_900 hex(0x16302F)
#define INK_800 hex(0x24403F)
#define TEAL hex(0x1F5C5A)
#define TURQUOISE hex(0x5EC6D0)
#define AMBER hex(0xF2A541)
#define CORAL hex(0xFF7A59)
#define PAPER hex(0xF5F3EF)
#define PAPER_200 hex(0xDCD7CE)

float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
float maxOf(vec3 c) { return max(c.r, max(c.g, c.b)); }

// ---------------------------------------------------------------------------
// Movement, for a scene that is drawn while it is made (`film` in pieces.mjs).

// How far `x` has come from a to b, 0 to 1.
float part(float x, float a, float b) { return clamp((x - a) / (b - a), 0., 1.); }
float soft(float x) { return x * x * (3. - 2. * x); }
// What is left of a fall: starts softly, arrives with speed, one small knock.
float fall(float x) {
  float u = min(x / .84, 1.), v = max(x - .84, 0.) / .16;
  return 1. - u * u * (1.7 - .7 * u) + .10 * v * (1. - v);
}
// Goes a little too far and comes back.
float spring(float x) { float u = x - 1.; return 1. + u * u * (2.1 * u + 1.1); }

// ---------------------------------------------------------------------------
// Directions. `r` is a pair of random numbers from rand2().

mat3 basis(vec3 n) {
  vec3 u = normalize(abs(n.y) < .99 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0)));
  return mat3(u, cross(n, u), n);
}
vec3 cosineDir(vec3 n, vec2 r) {
  float a = 2. * PI * r.x, s = sqrt(r.y);
  return normalize(basis(n) * vec3(cos(a) * s, sin(a) * s, sqrt(1. - r.y)));
}
// A direction inside a cone round `d`; `k` is the cone's tangent.
vec3 coneDir(vec3 d, float k, vec2 r) {
  float a = 2. * PI * r.x, s = sqrt(r.y) * k;
  return normalize(basis(d) * vec3(cos(a) * s, sin(a) * s, 1.));
}
// The half vector of a rough surface (GGX, visible normals, Heitz 2018).
// `v` points away from the surface; alpha is roughness squared.
vec3 ggxHalf(vec3 v, vec3 n, float alpha, vec2 r) {
  mat3 m = basis(n);
  vec3 ve = v * m;
  vec3 vh = normalize(vec3(alpha * ve.xy, ve.z));
  float l = dot(vh.xy, vh.xy);
  vec3 t1 = l > 1e-8 ? vec3(-vh.y, vh.x, 0) / sqrt(l) : vec3(1, 0, 0);
  vec3 t2 = cross(vh, t1);
  float rad = sqrt(r.x), phi = 2. * PI * r.y;
  float a = rad * cos(phi), b = rad * sin(phi), s = .5 * (1. + vh.z);
  b = (1. - s) * sqrt(1. - a * a) + s * b;
  vec3 nh = a * t1 + b * t2 + sqrt(max(0., 1. - a * a - b * b)) * vh;
  return m * normalize(vec3(alpha * nh.xy, max(1e-4, nh.z)));
}
float smithG1(float c, float alpha) {
  float a2 = alpha * alpha;
  return 2. * c / (c + sqrt(a2 + (1. - a2) * c * c));
}
float fresnel(float c, float f0) { return f0 + (1. - f0) * pow(1. - clamp(c, 0., 1.), 5.); }

// ---------------------------------------------------------------------------
// Cheap surface texture, for wear and plaster. Keep it faint.

float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
