// The things on the ledge, shared by the stage and the shots of the advert:
// the glass of tea, the brass pot, the stone and the cardamom. One unit is
// 10 cm. The stone's top is y = 0 and the glass stands at the origin.
#include "rooftop-sky.glsl"

uniform sampler2D stone, curves, city;

#define AIR 0
#define INGLASS 1
#define INTEA 2
float solidD, glassD, teaD;   // how far the solids, the glass and the tea are
int solidId, inside;          // the nearest solid, and what the ray is in now
// Inside the tea: how much of it is foam here, how thick it is, how far a step may go, how high above its floor.
float foam, teaThick, teaStep, teaUp;
void clearTea() { foam = 0.; teaThick = 1.; teaStep = 1e4; teaUp = 1.; }
vec3 lampPos;
void put(float d, int id) { if (d < solidD) { solidD = d; solidId = id; } }

// --------------------------------------------------------------- the glass
#ifndef TEA_LEVEL
#define TEA_LEVEL .835
#endif
#define GLASS_TOP .95

float smoothMax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return max(a, b) + h * h * k * .25;
}
float smoothMin(float a, float b, float k) { return -smoothMax(-a, -b, k); }

// The outline: a rounded foot, a slight waist at the middle, an open rim.
float glassOut(float y) {
  float up = clamp((y - .40) / .55, 0., 1.);
  return .248 + .082 * up * up * (1.6 - .6 * up) + .026 * smoothstep(.40, .13, y);
}
float glassIn(float y) { return glassOut(y) - .026 - .016 * smoothstep(.50, .12, y); }

// Fills glassD and teaD for a glass standing at the origin.
void glassOfTea(vec3 p) {
  float r = length(p.xz), y = p.y;
  float side = (r - glassOut(y)) * .965;
  // The foot is a flat pad with a soft edge and a hollow under it.
  float foot = smoothMax(side, -(y - .012 + .030 * (1. - smoothstep(0., .19, r))), .055);
  float inside = (r - glassIn(y)) * .965;
  float bowl = smoothMax(inside, .165 - y, .10);
  float body = smoothMax(smoothMax(foot, y - GLASS_TOP, .016), -bowl, .020);
  glassD = min(glassD, body);
  // The tea climbs the wall a little: a real meniscus.
  float wall = max(-inside, 0.);
  float level = TEA_LEVEL + .020 * exp(-wall / .016);
  float tea = max(bowl, (y - level) * .80);
  if (abs(y - level) < .07 && r < .34) {
    // Fine foam gathers along the wall: one bead to a slot, some slots empty.
    for (int k = 0; k < 2; k++) {
      float n = k == 0 ? 46. : 31., slot = atan(p.z, p.x) / 6.2831853 * n, c = floor(slot);
      float h = hash21(vec2(c, 3.1 + float(k))), h2 = hash21(vec2(c, 9.7 + float(k)));
      if (h < (k == 0 ? .34 : .58)) continue;
      float a = (c + .5 + (h2 - .5) * .3) / n * 6.2831853, R = (k == 0 ? .0125 : .0165) * (.55 + .55 * h2);
      float at = glassIn(TEA_LEVEL) - (k == 0 ? .014 : .042 + .02 * h);
      tea = smoothMin(tea, length(p - vec3(cos(a) * at, TEA_LEVEL + (k == 0 ? .008 : .001), sin(a) * at)) - R, .004);
    }
  }
  teaD = min(teaD, tea);
  // Where it meets the glass a thin ring of paler foam, wider here and narrower there.
  float ring = .020 + .030 * noise2(p.xz * 13. + 4.) + .010 * noise2(p.xz * 61.), under = level - y;
  foam = smoothstep(ring + .007, ring - .007, wall) * smoothstep(.034, .012, under);
  teaThick = 1. + 8. * foam;
  teaStep = under < .05 && wall < .075 ? .007 : max(max(under - .045, wall - .07), .007);
  teaUp = smoothstep(.17, .52, y);
}

// ----------------------------------------------------------------- the pot
// In its own space: the spout points along +x, the foot stands at y = 0.
#define POT_BRASS 1
#define POT_KNOB 2
float along_;  // how far along the spout, for its material
float pot(vec3 p) {
  float r = length(p.xz);
  // Belly, shoulder and neck in one line.
  vec3 q = vec3(p.x, (p.y - .455) * 1.06, p.z);
  float d = length(q) - .425;
  d = smoothMin(d, extrude(r - (.205 + .05 * smoothstep(.93, 1.04, p.y)), p.y - .84, .20, .012), .17);
  // The foot ring, and two turned lines on the neck.
  d = smoothMin(d, extrude(r - .262, p.y - .034, .034, .018), .045);
  d = min(d, length(vec2(r - .264, p.y - 1.035)) - .021);
  d = min(d, length(vec2(r - .214, p.y - .885)) - .011);
  // The lid: a low dome, a step, a small dome, a knob.
  float lid = max(length(vec3(p.x, (p.y - 1.00) * 1.12, p.z)) - .238, 1.045 - p.y);
  lid = smoothMin(lid, length(vec2(r, p.y - 1.245)) - .058, .035);
  d = min(d, lid);
  d = min(d, length(vec2(r - .175, p.y - 1.160)) - .0085);
  d = smoothMin(d, max(r - .020, abs(p.y - 1.31) - .05), .02);
  d = min(d, length(vec3(p.x, (p.y - 1.385) * .84, p.z)) - .046);
  d = smoothMin(d, length(p - vec3(0, 1.448, 0)) - .013, .022);
  // Spout and handle lie in the plane z = 0; their curves come as a picture.
  if (abs(p.z) < .30) {
    vec2 uv = vec2((p.x + 1.) / 2.5, (p.y + .2) / 1.8);
    vec2 off = max(abs(uv - .5) - .496, 0.) * vec2(2.5, 1.8);
    vec4 c = textureLod(curves, clamp(uv, .004, .996), 0.);
    float away = length(off);
    // Round at the root, narrow in the throat, a little lip at the end.
    float t = c.y, rs = mix(.122, .040, smoothstep(0., .62, t)) + .012 * smoothstep(.93, 1., t);
    float s = length(vec2(c.x + away, p.z * mix(.80, 1., smoothstep(.0, .5, t)))) - rs;
    s = max(s, -(length(vec2(c.x + away, p.z)) - rs + .012) - smoothstep(.97, .90, t) * .2);
    d = smoothMin(d, s, .045);
    float th = c.w, rh = .030 + .012 * sin(3.14159 * clamp(th * 1.05, 0., 1.));
    float h = length(vec2(c.z + away, p.z)) - rh;
    h = min(h, length(vec3(p.x + .690, p.y - .70, p.z)) - .053);
    d = smoothMin(d, h, .030);
  } else d = min(d, max(abs(p.z) - .16, .10));
  return d * .86;
}

// --------------------------------------------------------------- the stone
#ifndef PITS
#define PITS .7
#endif
// How rough its skin is.
#ifndef SKIN
#define SKIN 1.
#endif
vec4 stoneAt(vec3 p, float lod) {
  vec4 s = textureLod(stone, (p.xz + p.y * vec2(.31, .95)) * .25, lod);
  // Pits come in patches, not everywhere alike.
  s.z *= PITS * smoothstep(-.12, -.02, p.y) * smoothstep(-.6, .9, textureLod(stone, (p.xz + p.y * vec2(.31, .95)) * .043 + .61, 3.).x);
  return s;
}
#ifndef LEDGE_FRONT
#define LEDGE_FRONT 1.10
#endif
#ifndef LEDGE_BACK
#define LEDGE_BACK -1.72
#endif
#ifndef JOINT_A
#define JOINT_A -2.36
#define JOINT_B 1.71
#endif
float ledge(vec3 p) {
  float mid = .5 * (LEDGE_FRONT + LEDGE_BACK), deep = .5 * (LEDGE_FRONT - LEDGE_BACK);
  vec3 q = p - vec3(0, -.75, mid);
  float d = box(q, vec3(30., .75, deep), .055);
  if (d > .16) return d - .06;
  vec4 s = stoneAt(p, 0.), big = textureLod(stone, (p.xz + p.y * vec2(.2, .9)) * .055 + .37, 2.);
  // Worn edges: the closer to an edge, the more of it is gone.
  float edge = min(abs(p.z - LEDGE_FRONT), abs(p.z - LEDGE_BACK)) + max(-p.y, 0.);
  vec4 bite = textureLod(stone, vec2(p.x * .075 + .13, (p.z - 1.3 * p.y) * .070 + .5), 1.);
  float worn = exp(-edge * 5.5) * (.034 + .050 * clamp(big.x + .6 * s.x, 0., 2.2) + .060 * clamp(bite.x + .35 * bite.y, 0., 2.));
  // Two joints between the blocks, filled and rubbed out by time.
  float bend = .035 * textureLod(stone, vec2(p.z * .11, .37 + p.y * .10), 2.).x + .009 * textureLod(stone, vec2(p.z * .42, .71 + p.y * .4), 2.).x;
  float j = min(abs(p.x - JOINT_A + bend), abs(p.x - JOINT_B + bend));
  float joint = .052 * smoothstep(.080, .010, j) + .020 * exp(-j * 9.);
  return (d + worn + joint - SKIN * (.0085 * s.x + .0016 * s.y) - .004 * big.x + .040 * s.z) * (j < .11 ? .45 : .72);
}

// ------------------------------------------------------------ the cardamom
// Green pods and a few black seeds, dropped by a hand.
#define PODS 6
const vec4 podAt[PODS] = vec4[PODS](  // x, z, turn, length
  vec4(.62, .20, .5, .088), vec4(.80, .37, -.5, .080), vec4(.50, .43, 1.5, .076),
  vec4(-.44, .50, .2, .084), vec4(1.10, .12, 1.0, .078), vec4(.93, .60, 2.3, .070));
float podLobes;
float pods(vec3 p) {
  float d = 1e4;
  for (int i = 0; i < PODS; i++) {
    vec4 a = podAt[i];
    vec3 q = p - vec3(a.x, .034, a.y);
    float near = length(q) - a.w - .02;
    if (near > .08) { d = min(d, near); continue; }
    q.xz = rot(a.z) * q.xz;
    float t = clamp(q.x / a.w, -1., 1.);
    float r = .0385 * pow(max(1. - t * t, 0.), .62) * (1. - .16 * t) + .003;
    float lobe = 1. - .10 * (.5 + .5 * cos(3. * atan(q.z, q.y) + float(i)));
    lobe *= 1. - .03 * (.5 + .5 * cos(24. * atan(q.z, q.y)));
    d = min(d, (length(vec3(max(abs(q.x) - a.w, 0.), q.yz)) - r * lobe) * .72);
  }
  return d;
}
float seeds(vec3 p) {
  float d = 1e4;
  for (int i = 0; i < 9; i++) {
    float k = float(i);
    vec2 c = vec2(.70, .33) + vec2(cos(k * 2.4), sin(k * 2.4)) * (.07 + .052 * k) * vec2(1., .55);
    vec3 q = p - vec3(c.x, .012, c.y);
    q.xz = rot(k) * q.xz;
    d = min(d, length(q * vec3(.8, 1.1, 1.)) - .0115 - .004 * hash21(c));
  }
  return d * .8;
}

// ----------------------------------------------------------- what they are
#define STONE 0
#define POD 3
#define SEED 4

// Hammer marks: every blow left a small round shallow dish, and the next blow
// softened the ridge between them. Returns the lean of the surface at p.
vec3 hammer(vec3 p, float size) {
  vec3 q = p / size, cell = floor(q), to = vec3(0);
  float sum = 1e-6;
  for (int i = 0; i < 27; i++) {
    vec3 c = cell + vec3(i % 3, (i / 3) % 3, i / 9) - 1.;
    vec3 h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
    vec3 o = c + .5 + (h - .5) * .62 - q;
    float w = exp(-9. * dot(o, o));
    to += o * w * (.75 + .5 * h.x); sum += w;
  }
  return to / sum;
}

vec3 stoneColor(vec3 p) {
  vec4 s = stoneAt(p, 0.), big = textureLod(stone, (p.xz + p.y * vec2(.2, .9)) * .05 + .11, 1.);
  vec3 c = mix(vec3(.300, .245, .190), vec3(.420, .365, .300), clamp(.5 + .22 * s.w + .16 * big.w, 0., 1.));
  c = mix(c, vec3(.20, .155, .115), clamp(.35 * big.x - .1, 0., .55));
  c *= 1. - .55 * clamp(s.z * 1.6, 0., 1.);
  c *= 1. + .06 * s.y;
  return c;
}

// The lean of the hammered brass. `m` takes the world into the pot's space.
vec3 brassLean(mat3 m, vec3 at, vec3 p, vec3 n) {
  vec3 q = m * (p - at);
  float belly = abs(length(vec3(q.x, (q.y - .455) * 1.06, q.z)) - .425);
  float lid = abs(length(vec3(q.x, (q.y - 1.00) * 1.12, q.z)) - .238);
  float on = smoothstep(.030, .008, belly) + .7 * smoothstep(.012, .003, lid) * step(1.06, q.y);
  if (on <= 0.) return n;
  vec3 to = transpose(m) * hammer(q, .047);
  return n + on * .78 * (to - n * dot(to, n));
}
// `q` is p in the pot's space.
Mat setMaterial(int id, vec3 q, vec3 p) {
  if (id == STONE) return solid(stoneColor(p), .62, .035);
  if (id == POD) {
    float g = noise2(p.xz * 90.) * .5 + noise2(p.xy * 23.) * .5;
    return solid(mix(vec3(.26, .29, .10), vec3(.47, .45, .21), g), .55, .035);
  }
  if (id == SEED) return solid(vec3(.045, .028, .018), .5, .04);
  // Old brass: bright where hands polish it, dull in the hollows.
  float dull = noise2(vec2(atan(q.z, q.x) * 3., q.y * 7.)) * .6 + noise2(q.xy * 31. + q.z * 17.) * .4;
  float low = smoothstep(.16, .02, q.y) + smoothstep(.05, .0, abs(q.y - .90)) + smoothstep(.03, .0, abs(q.y - 1.06));
  float old = clamp(.35 * dull + .5 * low, 0., 1.);
  return metal(mix(vec3(.93, .66, .29), vec3(.50, .31, .12), old), mix(.17, .33, old));
}
