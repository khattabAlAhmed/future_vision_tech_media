// What the pictures of the sweets shop share: the camera, the lamps, what
// trace-table.glsl asks a scene for, and the goods themselves.
bool firstLook = true;     // the camera itself looks, not a reflection
bool wet = false;          // the ray has been in the syrup

// ------------------------------------------------------------- the questions
float solidD, glassD, liqD;
int solidId, glassId;
void add(float d, int id) { if (d < solidD) { solidD = d; solidId = id; } }
void addGlass(float d, int id) { if (d < glassD) { glassD = d; glassId = id; } }
void addLiquid(float d) { liqD = min(liqD, d); }
bool skip(float bound) {
  if (bound < .06) return false;
  solidD = min(solidD, bound);
  return true;
}
bool skipGlass(float bound) {
  if (bound < .06) return false;
  glassD = min(glassD, bound);
  return true;
}

// A lamp is a soft panel (`u`, `v` its half sides, it shines along `n`), or a
// ball when `ball` is over 0 (its radius).
struct Lamp { vec3 at; vec3 u; vec3 v; vec3 color; float ball; };
Lamp panel(vec3 at, vec3 to, float w, float h, vec3 color) {
  vec3 n = normalize(to - at), u = normalize(cross(n, abs(n.y) > .98 ? vec3(0, 0, 1) : vec3(0, 1, 0)));
  return Lamp(at, u * w, cross(u, n) * h, color, 0.);
}
Lamp ball(vec3 at, float r, vec3 color) { return Lamp(at, vec3(1, 0, 0), vec3(0, 1, 0), color, r); }

vec3 camPos, camF, camR, camU;
float camLens = 2.7, camOpen = 0., camFocus = 5.;
vec2 camShift = vec2(0);
void look(vec3 from, vec3 at, float lens) {
  camPos = from; camLens = lens; camF = normalize(at - from);
  camR = normalize(cross(camF, abs(camF.y) > .999 ? vec3(0, 0, -1) : vec3(0, 1, 0)));
  camU = cross(camR, camF);
  camFocus = length(at - from);
}
void sharpAt(vec3 p, float open_) { camFocus = dot(p - camPos, camF); camOpen = open_; }

// ----------------------------------------------------------------- small maths
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float hash31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash31(i), hash31(i + vec3(1, 0, 0)), f.x), mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x), mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm2(vec2 p) { return noise2(p) * .55 + noise2(p * 2.1 + 7.3) * .28 + noise2(p * 4.3 + 1.7) * .17; }
vec2 turn(vec2 p, float a) { float s = sin(a), c = cos(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }

// The shop's colours, as paint.
#define POMEGRANATE vec3(.440, .0155, .042)
#define HONEY vec3(.870, .345, .045)
#define SEA vec3(.105, .545, .620)
#define CREAM vec3(.920, .830, .690)
#define COPPER vec3(.94, .53, .33)
#define GOLDEN vec3(.95, .70, .33)

// ------------------------------------------------------------------ the almond
// Its half length is 1 along x; it is .56 wide and .40 thick, blunt at +x and pointed at -x.
float almond(vec3 p) {
  float t = p.x;
  float w = 1. + .30 * t - .16 * t * t;
  w = max(w, .3);
  vec3 s = vec3(1., .36 * w, .54 * w), q = p / s;
  float k = length(q);
  float d = k < .2 ? -.2 : k * (k - 1.) / length(q / s);
  if (d < .10) {
    // Long shallow furrows of its skin, that meet at the point.
    float a = atan(q.z, q.y);
    float f = noise2(vec2(a * 5.5 + 20., p.x * 1.6)) * .6 + noise2(vec2(a * 13. + 60., p.x * 2.6 + 4.)) * .4;
    d += (f - .5) * .050 * (1. - .75 * abs(t));
  }
  return d * .80;
}
vec3 almondSkin(vec3 p, float seed) {
  float a = atan(p.z / .54, p.y / .36);
  float f = noise2(vec2(a * 6. + seed * 37., p.x * 1.8)) * .5 + noise2(vec2(a * 17. + seed * 11., p.x * 3.1)) * .5;
  vec3 c = mix(vec3(.225, .078, .022), vec3(.520, .235, .080), smoothstep(.22, .80, f));
  c = mix(c, vec3(.60, .36, .17), .35 * smoothstep(.62, .9, noise2(vec2(a * 31., p.x * 7. + seed * 9.))));
  return c * (.80 + .40 * fract(seed * 7.13));
}

// ------------------------------------------------------- the diamond of pastry
// A lozenge of thin leaves. Half diagonals 1 along x and .62 along z, height
// `H` from y = 0. `seed` makes every one its own.
#ifndef PIE_H
#define PIE_H .46
#endif
float pieSide;   // how far inside its outline, for the material
float pie(vec3 p, float seed) {
  vec2 a = abs(p.xz);
  const vec2 n = vec2(.5269, .8499);            // the normal of a side
  float side = dot(a, n) - .5269;
  float corner = length(p.xz * vec2(1., 1.1)) - .93;
  side = smax(side, corner, .10);
  pieSide = side;
  // Baked leaves lift at the rim and sink a little in the middle.
  float wave = noise2(p.xz * 2.7 + seed * 17.3) - .5 + .55 * (noise2(p.xz * 6.3 + seed * 7.7) - .5);
  float top = PIE_H + .075 * wave - .060 * smoothstep(-.30, .02, side) + .020 * smoothstep(-.10, -.02, side);
  float d = smax(side, p.y - top, .045);
  if (d < .09) {
    // The leaves, seen from the side: not one of them is straight.
    float along = p.x * 1.7 + p.z * 2.3 + seed * 9.;
    float y = p.y / PIE_H * 11. + .8 * (noise2(vec2(along * 1.2, p.y * 3.)) - .5) + .35 * (noise2(vec2(along * 7., p.y * 9.)) - .5);
    float leaf = abs(fract(y) - .5) * 2.;
    float edge = smoothstep(-.10, 0., side);
    d += edge * (.020 * leaf - .012 + .020 * (noise2(vec2(along * 5., floor(y) * 3.7)) - .5));
    // Blisters and flakes on the top.
    float up = smoothstep(.10, .0, abs(p.y - top));
    d -= up * (.016 * (noise2(p.xz * 11. + seed * 5.) - .5) + .007 * (noise2(p.xz * 34. + seed) - .5));
  }
  return max(d, -p.y) * .78;
}
// `wet` is how much syrup stands on it.
Mat pieSkin(vec3 p, vec3 n, float seed, float wet) {
  pie(p, seed);
  float bake = fbm2(p.xz * 3.4 + seed * 13.);
  float rim = smoothstep(-.16, .0, pieSide);
  vec3 top = mix(vec3(.820, .395, .070), vec3(.610, .175, .018), clamp(bake * 1.35 - .15 + .40 * rim, 0., 1.));
  top = mix(top, vec3(.27, .052, .006), smoothstep(.56, .84, bake + .20 * rim) * .85);
  float along = p.x * 1.7 + p.z * 2.3 + seed * 9.;
  float y = p.y / PIE_H * 11. + .8 * (noise2(vec2(along * 1.2, p.y * 3.)) - .5) + .35 * (noise2(vec2(along * 7., p.y * 9.)) - .5);
  float leaf = abs(fract(y) - .5) * 2.;
  vec3 side = mix(vec3(.830, .540, .200), vec3(.430, .165, .030), smoothstep(.25, .95, leaf));
  // Ground nuts between the leaves.
  float nut = smoothstep(.10, .16, p.y / PIE_H - .30) * smoothstep(.10, .16, .74 - p.y / PIE_H + .03 * sin(along * 5.));
  float grit = noise2(vec2(along * 13., p.y * 40.));
  side = mix(side, mix(vec3(.34, .30, .055), vec3(.60, .40, .15), grit), .72 * nut);
  float t = smoothstep(.35, .80, n.y);
  vec3 c = mix(side, top, t);
  return solid(c, mix(.42, mix(.36, .10, wet), t), mix(.03, .065, wet));
}

// Dust of green nuts: small grains on a flat top. `h` is the height over it.
float dust(vec2 p, float h, float cell, float amount, out float tone) {
  vec2 c = floor(p / cell); tone = hash21(c + 3.3);
  float big = hash21(c + 9.1), r = cell * (.13 + .32 * big * big), on = step(1. - amount, hash21(c + 5.7));
  vec2 o = (vec2(hash21(c), hash21(c + 1.9)) - .5) * (cell - 2. * r) * .9;
  vec3 q = vec3(p - (c + .5) * cell - o, h - r * .5);
  float gap = max(cell * .5 - max(abs(p.x - (c.x + .5) * cell), abs(p.y - (c.y + .5) * cell)), 0.) + cell * .12;
  float d = max(max(abs(q.x) * .8 + abs(q.y) * .6, abs(q.y) * .85 + abs(q.z) * .5), length(q) * .92) - r * .92;
  return on > .5 ? min(d * .8, gap) : gap;
}
vec3 pistachio(float tone) { return tone > .85 ? vec3(.30, .085, .055) : mix(vec3(.130, .190, .018), vec3(.420, .430, .085), tone / .85); }

#define FLOOR_ID 90
#define WALL_ID 91

// -------------------------------------------- things that fell and came to rest
// art/piles/ let them fall. `pile` holds their places, their turns, and a grid of
// who is near. The scene defines PILE_X0, PILE_Y0, PILE_CELL, PILE_NX, PILE_NY,
// PILE_ROWS and PILE_SHAPE(q, i), a thing of size 1, then calls pileOf().
#ifdef PILE_SHAPE
uniform sampler2D pile;
int pileId; vec3 pileAt;
vec3 unturn(vec4 q, vec3 v) { q.xyz = -q.xyz; vec3 t = 2. * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
float pileOf(vec3 p, vec2 on) {
  vec2 g = (on - vec2(PILE_X0, PILE_Y0)) / PILE_CELL, c = clamp(floor(g), vec2(0), vec2(PILE_NX, PILE_NY) - 1.);
  vec2 in_ = abs(g - c - .5);
  float out_ = max(max(in_.x, in_.y) - .5, 0.) * PILE_CELL;
  if (out_ > .05) return out_;
  float d = .11 + max(.5 - max(in_.x, in_.y), 0.) * PILE_CELL;
  int cell = int(c.y * float(PILE_NX) + c.x) * 5 + PILE_ROWS * 256;
  for (int k = 0; k < 5; k++) {
    int at = cell + k; vec4 names = texelFetch(pile, ivec2(at & 255, at >> 8), 0);
    for (int j = 0; j < 4; j++) {
      int i = int(names[j] + .5); if (names[j] < 0.) return d;
      vec4 a = texelFetch(pile, ivec2((i * 2) & 255, (i * 2) >> 8), 0);
      vec3 q = p - a.xyz; float near = length(q) - a.w * 1.02;
      if (near > d) continue;
      if (near > .10) { d = min(d, near); continue; }
      vec4 t = texelFetch(pile, ivec2((i * 2 + 1) & 255, (i * 2 + 1) >> 8), 0);
      q = unturn(normalize(t), q) / a.w;
      float e = PILE_SHAPE(q, i) * a.w;
      if (e < d) { d = e; pileId = i; pileAt = q; }
    }
  }
  return d;
}
#endif
