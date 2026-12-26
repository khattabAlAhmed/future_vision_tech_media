// part: three things of a car service center on the sample app's own pale
// coral tile. VARIANT 1 an oil can, 2 an off road tire, 3 a battery. Always
// drawn in the light theme.

#if VARIANT == 1
const vec3 BOX_MIN = vec3(-1.20, 0., -.80);
const vec3 BOX_MAX = vec3(1.20, 2.10, .80);
#elif VARIANT == 2
const vec3 BOX_MIN = vec3(-1.12, 0., -1.02);
const vec3 BOX_MAX = vec3(1.12, 2.10, 1.02);
#else
const vec3 BOX_MIN = vec3(-1.30, 0., -1.10);
const vec3 BOX_MAX = vec3(1.30, 1.95, 1.10);
#endif
#define OIL .86
#define BATTERY .90
#define POOL vec4(.15, 0, .1, 3.1)
#define KEY_FROM vec3(.80, 1.05, .55)
#define KEY_SOFT .13

#undef GROUND
#undef POOL_SHADE
#undef AO_SHADE
#define GROUND hex(0xFFE1D6)
#define POOL_SHADE .42
#define AO_SHADE .30
#undef KEY_COLOR
#define KEY_COLOR (vec3(1., .965, .92) * 1.05)

vec3 tileRoom(vec3 d) { return mix(vec3(.55, .47, .43), vec3(.93, .93, .92), .5 + .5 * d.y); }
#define ambient tileRoom
vec3 tileLamps(vec3 d) {
  vec3 c = vec3(1., .98, .95) * 2.6 * lamp(d, onScreen(vec3(.95, .55, .50)), vec2(.24, .70), .14);
  c += vec3(1., .96, .90) * 1.8 * lamp(d, onScreen(vec3(-1., .30, .15)), vec2(.10, .95), .10);
  c += vec3(1., .98, .95) * 1.5 * lamp(d, onScreen(vec3(-.10, 1., .05)), vec2(1.3, .26), .22);
  return c;
}
#define lamps tileLamps

#define GOLD 1
#define DROP 2
#define RUBBER 3
#define WHEEL 4
#define DARK_ 5
#define CASE 6
#define LID 7
#define RED_ 8
#define BLUE_ 9
#define STRAP 10

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float cone_(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return (length(pa - ba * h) - mix(ra, rb, h)) * .97;
}

void shapes(vec3 p) {
#if VARIANT == 1
  vec3 q = (p - vec3(-.045, -.01, 0.)) / OIL;
  float r = length(q.xz);
  // A round belly on a low foot, drawn up into a neck.
  vec2 e = vec2(r, q.y - .30) / vec2(.70, .60);
  float belly = (length(e) - 1.) * .60;
  belly = smin(max(belly, .30 - q.y), extrude(r - .150, q.y - .80, .16, .02), .16);
  add(belly * .85, GOLD);
  add(extrude(r - .700, q.y - .165, .150, .035), GOLD);
  add(torus((q - vec3(0, .318, 0)).xzy, .702, .026), GOLD);
  add(torus((q - vec3(0, .030, 0)).xzy, .700, .032), GOLD);
  // The ribbed collar.
  float a = atan(q.z, q.x);
  add(extrude(r - .190 - .010 * cos(a * 18.), q.y - .990, .070, .018) * .85, GOLD);
  add(extrude(r - .130, q.y - 1.085, .050, .020), GOLD);
  // The spout.
  float spout = smin(cone_(q, vec3(0, 1.05, 0), vec3(.10, 1.25, 0), .092, .082), cone_(q, vec3(.10, 1.25, 0), vec3(.94, 1.96, 0), .080, .034), .06);
  spout = smin(spout, cone_(q, vec3(.94, 1.96, 0), vec3(1.07, 1.965, 0), .034, .030), .03);
  add(spout, GOLD);
  add(length(vec3(q.x - 1.065, q.y - 1.965, q.z)) - .042, GOLD);
  vec3 d = q - vec3(1.085, 1.790, 0.);
  float drop = length(d) - .088;
  drop = smin(drop, cone_(d, vec3(0), vec3(0, .165, 0), .062, .006), .04);
  add(drop, DROP);
  // The ring you hold it by.
  add(torus(q - vec3(-.87, .60, 0.), .200, .048), GOLD);
  add(capsule(q, vec3(-.72, .44, 0), vec3(-.60, .36, 0), .046), GOLD);
  add(capsule(q, vec3(-.70, .72, 0), vec3(-.46, .74, 0), .040), GOLD);
  solidD *= OIL;
#elif VARIANT == 2
  vec3 q = p - vec3(0., .985, 0.);
  q.xz *= rot(.62);
  // z is the axle.
  float r = length(q.xy), a = atan(q.y, q.x), z = abs(q.z);
  float n = 20., half_ = PI / n;
  float side = q.z > 0. ? 0. : half_;
  // Shoulder blocks, and two staggered rows between them.
  float s = a + side;
  s = (s - 2. * half_ * floor(s / (2. * half_) + .5)) * r;
  float c = a + side + half_ + .10 * z;
  c = (c - 2. * half_ * floor(c / (2. * half_) + .5)) * r;
  float w = .37;
  float carcass = extrude(r - .915, q.z, w - .02, .15);
  float outer = extrude(r - .995, q.z, w, .070);
  float shoulder = max(abs(s) - .108, .205 - z);
  float middle = max(abs(c) - .112, max(z - .180, .022 - z));
  float lugs = max(outer, min(shoulder, middle) - .0) ;
  float tyre = min(carcass, lugs * .8);
  tyre = max(tyre, .60 - r);
  add(tyre * .9, RUBBER);
  add(torus(vec3(q.xy, z - (w - .035)), .79, .014), RUBBER);
  // The wheel: a rolled edge, a dished face with eight windows, a brass hub.
  add(max(extrude(r - .615, q.z - .02, .30, .02), .535 - r), WHEEL);
  add(torus(vec3(q.xy, z - .325), .585, .036), WHEEL);
  float dish = .155 + .10 * smoothstep(.20, .46, r) - .12 * smoothstep(.46, .56, r);
  float g = PI / 8., b = a - 2. * g * floor(a / (2. * g) + .5);
  vec2 m = r * vec2(cos(b), sin(b));
  float hole = rect2(m - vec2(.425, 0.), vec2(.045, .060)) - .025;
  add(max(max(abs(q.z - dish) - .022, r - .56) * .75, -hole), WHEEL);
  add(cylinder(r, q.z - .05, .54, .02, .0), DARK_);
  g = PI / 5.; b = a - 2. * g * floor(a / (2. * g) + .5);
  m = r * vec2(cos(b), sin(b));
  add(extrude(hexagon2(m - vec2(.215, 0.), .032), q.z - .19, .035, .010), GOLD);
  add(cylinder(r, q.z - .22, .125, .10, .028), GOLD);
  add(cylinder(r, q.z - .33, .080, .030, .018), GOLD);
#else
  vec3 q = p / BATTERY;
  q.xz *= rot(.50);
  vec3 b = q - vec3(0, .55, 0);
  float rib = clamp(round(b.x / .16), -5., 5.) * .16;
  float body = box(b, vec3(.98, .56, .56), .045);
  body = min(body, box(vec3(b.x - rib, b.y + .06, abs(b.z) - .56), vec3(.036, .40, .034), .020));
  add(body, CASE);
  add(box(q - vec3(0, 1.155, 0), vec3(1.03, .105, .61), .040), LID);
  add(box(q - vec3(0, 1.285, .02), vec3(.62, .045, .30), .030), LID);
  // Six caps.
  vec3 c = q - vec3(clamp(round((q.x) / .19), -2., 2.) * .19, 1.335, .02);
  add(cylinder(length(c.xz), c.y, .062, .022, .010), CASE);
  // The posts and their coloured caps.
  vec3 t = vec3(abs(q.x) - .80, q.y - 1.26, q.z - .27);
  float r = length(t.xz);
  add(cylinder(r, t.y - .03, .150, .035, .014), GOLD);
  add(cylinder(r, t.y - .12, .105 , .080, .016), q.x < 0. ? RED_ : BLUE_);
  add(cylinder(r, t.y - .215, .062, .035, .012), GOLD);
  // The strap: a band that arches from end to end.
  vec3 s = q - vec3(0, 1.20, -.28);
  float arch = abs(length(vec2(s.x, max(s.y, 0.) * 1.45)) - .99) ;
  arch = s.y < 0. ? abs(abs(s.x) - .99) : arch * .72;
  add(max(max(arch - .018, abs(s.z) - .085), -s.y - .16) - .010, STRAP);
  add(box(vec3(abs(s.x) - 1.035, s.y + .08, s.z), vec3(.030, .075, .115), .014), GOLD);
  solidD *= BATTERY;
#endif
}

// Brass in a pale room turns to orange plastic unless black cards stand at its sides.
Mat gold(vec3 p, vec3 n) {
  vec3 r = reflect(normalize(p - camPos), n);
  float side = dot(r, camRight);
  float card = .85 * smoothstep(.50, .88, side);
  card = max(card, .80 * smoothstep(-.34, -.20, side) * smoothstep(.30, .10, side) * smoothstep(.55, .25, r.y));
  card = max(card, .70 * smoothstep(.02, -.35, r.y));
  return metal(mix(vec3(1.02, .70, .275), vec3(.185, .085, .020), card), .13);
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == GOLD) return gold(p, n);
  if (id == DROP) return Mat(KIND_SOLID, vec3(.88, .32, .015), .05, .07, vec3(.90, .30, .01) * .14);
  if (id == RUBBER) return solid(vec3(.026, .031, .034), .46, .04);
  if (id == WHEEL) return solid(TURQUOISE * .66, .22, .045);
  if (id == DARK_) return solid(vec3(.02, .03, .032), .5, .02);
  if (id == CASE) return solid(hex(0x1B3D3D) * .8, .26, .045);
  if (id == LID) return solid(hex(0xF7EDD8) * .88, .30, .04);
  if (id == RED_) return solid(hex(0xD8412A) * .85, .24, .045);
  if (id == BLUE_) return solid(TURQUOISE * .66, .24, .045);
  return solid(hex(0xEE8A16) * .85, .40, .02);
}
void camera() {
#if VARIANT == 1
  vec3 at = vec3(.02, .90, 0.);
#elif VARIANT == 2
  vec3 at = vec3(.02, .93, 0.);
#else
  vec3 at = vec3(.02, .78, 0.);
#endif
  look(at + vec3(0., 3.6, 13.5), at, length(vec2(3.6, 13.5)) / 2.62);
}
