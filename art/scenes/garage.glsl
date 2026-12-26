// garage: a small service garage and the old four wheel drive pickup that has
// just rolled out of it, a precious model on a table. VARIANT 1 is lit, 2 is
// the same place at night with no power. The mast on the roof is where the
// internet arrives.

#if VARIANT == 2
#define NIGHT
#endif

const vec3 BOX_MIN = vec3(-1.76, 0., -1.80);
const vec3 BOX_MAX = vec3(2.12, 2.66, 2.86);

#define POOL vec4(.25, 0., .35, 3.9)
#ifdef NIGHT
// The moon stands behind the roof: it draws the tops and the edges.
#define KEY_FROM vec3(.62, 1.05, -.70)
#define RIM_FROM vec3(.95, .35, .30)
#else
#define KEY_FROM vec3(.62, .95, .62)
#define RIM_FROM vec3(-1., .42, .10)
#endif
#define KEY_SOFT .12
#define DEPTH 10

// ---------------------------------------------------------------- the room
#undef KEY_COLOR
#undef RIM_COLOR
#undef POOL_LIGHT
#undef POOL_SHADE
#undef AO_SHADE
#ifdef LIGHT
#define POOL_SHADE .42
#define AO_SHADE .40
#else
#define POOL_SHADE 1.
#define AO_SHADE .85
#endif
#ifdef NIGHT
#define KEY_COLOR (vec3(.46, .74, 1.) * .56)
#define RIM_COLOR (vec3(.50, .78, 1.) * .10)
#define POOL_LIGHT (hex(0x2A5C6C) * .22)
#elif defined(LIGHT)
#define KEY_COLOR (vec3(1., .965, .91) * 1.02)
#define RIM_COLOR (vec3(1., .86, .70) * .40)
#define POOL_LIGHT vec3(0)
#else
#define KEY_COLOR (vec3(1., .955, .89) * 1.48)
#define RIM_COLOR (vec3(1., .74, .50) * .80)
#define POOL_LIGHT (hex(0x2A5C5C) * .34)
#endif

vec3 yardLight(vec3 d) {
  float up = .5 + .5 * d.y;
#ifdef NIGHT
  return mix(vec3(.003, .006, .008), vec3(.010, .020, .027), up);
#elif defined(LIGHT)
  return mix(vec3(.50, .49, .47), vec3(.86, .90, .91), up);
#else
  return mix(vec3(.030, .042, .044), vec3(.120, .185, .195), up);
#endif
}
#define ambient yardLight
vec3 yardLamps(vec3 d) {
#ifdef NIGHT
  vec3 c = vec3(.55, .82, 1.) * .85 * lamp(d, onScreen(vec3(.60, .75, .70)), vec2(.50, .30), .30);
  c += vec3(.55, .82, 1.) * .80 * lamp(d, onScreen(vec3(-.25, 1., -.35)), vec2(1.6, .10), .12);
  c += vec3(.55, .82, 1.) * .55 * lamp(d, onScreen(vec3(-1., .20, .20)), vec2(.10, .9), .14);
  return c;
#else
#ifdef LIGHT
  float k = .62;
#else
  float k = 1.;
#endif
  vec3 c = vec3(1., .97, .93) * 3.6 * lamp(d, onScreen(vec3(.80, .62, .55)), vec2(.42, .34), .28);
  c += vec3(1., .80, .56) * 2.0 * lamp(d, onScreen(vec3(-1., .26, .22)), vec2(.13, .9), .16);
  c += vec3(.86, .97, 1.) * 1.7 * lamp(d, onScreen(vec3(-.20, 1., -.30)), vec2(1.7, .11), .14);
  c += vec3(1., .97, .93) * 1.2 * lamp(d, onScreen(vec3(0., 1.1, .85)), vec2(1.4, .12), .16);
  return c * k;
#endif
}
#define lamps yardLamps

// The hanging lamp lights the room; the doorway carries its light outside.
const vec3 BULB = vec3(.46, .935, -.46);
#ifndef NIGHT
#define LAMP
const vec3 WARM = vec3(1., .66, .34);
#ifdef LIGHT
#define ROOM_POWER 1.9
#define DOOR_POWER 2.6
#else
#define ROOM_POWER 2.5
#define DOOR_POWER 10.
#endif
vec3 lampAt(vec3 p, vec2 r, out vec3 to) {
  if (p.z < -.03 && abs(p.x) < 1.56 && p.y < 1.60) {
    to = BULB + .03 * vec3(r.x - .5, 0., r.y - .5);
    vec3 d = to - p;
    float far = dot(d, d), down = smoothstep(-.35, .35, d.y / sqrt(far));
    return WARM * ROOM_POWER * mix(.22, 1., down) / max(far, .06);
  }
  to = vec3(mix(-.98, .98, r.x), mix(.03, 1.14, r.y), -.05);
  vec3 d = p - to;
  float far = dot(d, d);
  return WARM * DOOR_POWER * max(d.z, 0.) / (sqrt(far) * max(far, .05));
}
float poolAt(vec3 p);
vec3 lampOnFloor(vec3 l, vec3 p) {
  float k = min(1., 2.2 * poolAt(p));
#ifdef LIGHT
  return -GROUND * .42 * (1. - exp(-(maxOf(l) - l) * vec3(1., 1.3, 1.5))) * k;
#else
  return l * vec3(.24, .185, .125) * k;
#endif
}
#endif

// ---------------------------------------------------------------- parts
#define WALL 1
#define ROOF 2
#define FRAME 3
#define SLAT 4
#define BRASS_ 5
#define BOARD 6
#define SHADE_ 7
#define BULB_ 8
#define TIP 9
#define TIRE 10
#define RIM_ 11
#define BODY 12
#define CREAM 13
#define DARK_ 14
#define SEAT 15
#define HEAD 16
#define AMBER_ 17
#define GLASS_ 18
#define GRILLE 19
#define FOOT 20
#define CAN 21
#define SIGN 22
#define TANK 23
#define PANE 24

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

// A tire lying or standing: `r` from its axle, `x` along it.
float tire(vec2 around, float x, float R, float w) {
  float r = length(around), a = atan(around.y, around.x);
  float lug = cos(a * 18. + (x > 0. ? PI : 0.)) * .5 + .5;
  float cut = smoothstep(.35, .62, lug) * smoothstep(.006, .016, abs(x));
  float d = extrude(r - R + .011 * cut * smoothstep(w, w * .75, abs(x)), x, w, w * .42);
  return max(d, R * .56 - r) * .85;
}

// ---------------------------------------------------------------- the garage
float wrench2(vec2 p, float l) {
  float d = segment2(p, vec2(0, -l), vec2(0, l)) - .022;
  vec2 q = p - vec2(0, l + .035);
  d = min(d, max(length(q) - .058, -rect2(q - vec2(0, .045), vec2(.024, .05))));
  q = p + vec2(0, l + .035);
  return min(d, abs(length(q) - .038) - .017);
}
void garage(vec3 p) {
  float walls = box(p - vec3(0, .81, -.80), vec3(1.60, .83, .80), .022);
  float room = box(p - vec3(0, .74, -.80), vec3(1.49, .78, .70), .01);
  float door = box(p - vec3(0, .60, 0), vec3(1.0, .70, .30), .012);
  // A window in the side wall.
  vec3 v = p - vec3(1.60, .93, -.86);
  float win = box(v, vec3(.30, .235, .300), .01);
  add(max(walls, -min(min(room, door), win)), WALL);
  add(box(v + vec3(.045, 0, 0), vec3(.008, .24, .31), .002), PANE);
  if (v.x > -.35) {
    float edge = abs(rect2(v.zy, vec2(.315, .250))) - .028;
    add(extrude(edge, v.x - .008, .034, .010), FRAME);
    add(min(box(v + vec3(.03, 0, 0), vec3(.014, .24, .014), .004), box(v + vec3(.03, 0, 0), vec3(.014, .014, .30), .004)), FRAME);
    add(box(v - vec3(.030, -.290, 0), vec3(.055, .016, .37), .010), FRAME);
  }
  // A dark foot all round.
  add(max(box(p - vec3(0, .055, -.80), vec3(1.625, .075, .825), .012), -box(p - vec3(0, .1, .0), vec3(1.0, .2, 2.), .0)), FOOT);
  // The door's frame stands proud of the wall.
  float f = abs(rect2(p.xy - vec2(0, .60), vec2(1.04, .74))) - .040;
  add(max(extrude(f, p.z - .010, .040, .012), -p.y), FRAME);
  // The roof: a thick cream edge round a sunk deck.
  vec3 q = p - vec3(0, 1.705, -.80);
  add(max(box(q, vec3(1.70, .095, .90), .028), -box(q - vec3(0, .10, 0), vec3(1.57, .055, .77), .012)), ROOF);
  add(box(p - vec3(0, 1.585, -.80), vec3(1.625, .022, .825), .008), BRASS_);

  // The shutter: its roll above the door, and the last slats hanging.
  vec3 s = p - vec3(0, 1.375, .075);
  float a = atan(s.z, s.y);
  float roll = cylinder(length(s.yz), s.x, .098 + .006 * cos(a * 14.), 1.03, .010) * .9;
  add(roll, SLAT);
  add(cylinder(length(s.yz), abs(s.x) - 1.055, .118, .024, .010), BRASS_);
  float rib = .010 * abs(sin((p.y - 1.195) * PI / .052));
  add((box(p - vec3(0, 1.280, .060), vec3(.972, .080, .018), .006) - rib) * .7, SLAT);
  add(box(p - vec3(0, 1.194, .060), vec3(.99, .018, .030), .008), BRASS_);
  add(torus(p - vec3(0, 1.165, .062), .040, .010), BRASS_);

  // A round sign on the right pier, and the line that comes down from the mast on the left.
  vec3 k0 = p - vec3(1.315, .985, .015);
  float sr = length(k0.xy);
  if (sr < .40) {
    add(cylinder(sr, k0.z, .188, .026, .012), SIGN);
    add(torus(k0 - vec3(0, 0, .024), .182, .014), BRASS_);
    vec2 w = k0.xy * rot(.78);
    add(extrude(wrench2(w * 1.15, .066) / 1.15, k0.z - .034, .012, .005) * .9, BRASS_);
  }
  add(capsule(p, vec3(-1.33, 1.57, .012), vec3(-1.33, .98, .012), .012), BRASS_);
  add(box(p - vec3(-1.33, .90, .030), vec3(.062, .085, .034), .012), DARK_);

  if (!skip(box(p - vec3(-.10, .85, -.72), vec3(1.42, .60, .80), 0.))) {
    // A shelf with tins, right of the lamp.
    vec3 sh = p - vec3(.80, .52, -1.40);
    add(box(sh, vec3(.40, .014, .10), .005), FRAME);
    vec3 cn = sh - vec3(clamp(round(sh.x / .17), -2., 2.) * .17, .090, 0.);
    add(cylinder(length(cn.xz), cn.y, .058, .074, .010), CAN);
    // The lamp that hangs in the door, and the board of tools behind it.
    vec3 l = p - BULB;
    float r = length(l.xz);
    float cone = max(abs(r - mix(.165, .035, smoothstep(.02, .13, l.y))) - .008, abs(l.y - .080) - .058) * .7;
    add(cone, SHADE_);
    add(length(l) - .052, BULB_);
    add(capsule(l, vec3(0, .10, 0), vec3(0, .60, 0), .007), DARK_);
    vec3 b = p - vec3(-.86, .74, -1.475);
    add(box(b, vec3(.52, .30, .020), .008), BOARD);
    float tools = min(wrench2(b.xy - vec2(-.38, 0.), .12), wrench2((b.xy - vec2(-.20, .02)) * 1.25, .12) / 1.25);
    // A hammer and a saw.
    vec2 h = b.xy - vec2(.0, 0.);
    tools = min(tools, min(rect2(h - vec2(0, .14), vec2(.075, .028)), rect2(h + vec2(0, .04), vec2(.014, .16))));
    h = b.xy - vec2(.28, .02);
    tools = min(tools, min(triangle2(h, vec2(-.13, .16), vec2(.10, .16), vec2(.02, -.18)), abs(length(h - vec2(-.02, .20)) - .04) - .014));
    add(extrude(tools, b.z - .038, .016, .006) * .9, BRASS_);
  }

  // A water tank on its two feet.
  vec3 w0 = p - vec3(.86, 1.895, -1.06);
  if (!skip(box(w0, vec3(.42, .20, .19), 0.))) {
    add(cylinder(length(w0.yz), w0.x, .155, .36, .055), TANK);
    add(cylinder(length(w0.yz), abs(w0.x) - .20, .162, .014, .005), BRASS_);
    add(box(vec3(abs(w0.x) - .20, w0.y + .145, w0.z), vec3(.030, .06, .13), .006), DARK_);
    add(cylinder(length(w0.xz), w0.y - .165, .045, .022, .008), BRASS_);
  }

  // The mast, three rings round its top, and the lamp at its tip.
  vec3 m = p - vec3(-.42, 1.66, -.74);
  if (!skip(cylinder(length(m.xz), m.y - .46, .27, .50, 0.))) {
    float r = length(m.xz);
    add(cylinder(r, m.y - .02, .095, .025, .010), BRASS_);
    add(max(r - mix(.030, .014, clamp(m.y / .84, 0., 1.)), abs(m.y - .42) - .42) * .95, BRASS_);
    float rings = torus((m - vec3(0, .72, 0)).xzy, .085, .011);
    rings = min(rings, torus((m - vec3(0, .61, 0)).xzy, .150, .011));
    rings = min(rings, torus((m - vec3(0, .50, 0)).xzy, .215, .011));
    vec3 k = m;
    k.xz = abs(k.xz * rot(.5));
    k.xz = k.x > k.z ? k.xz : k.zx;
    float arm = capsule(k, vec3(0, .72, 0), vec3(.085, .72, 0), .006);
    arm = min(arm, capsule(k, vec3(0, .61, 0), vec3(.150, .61, 0), .006));
    arm = min(arm, capsule(k, vec3(0, .50, 0), vec3(.215, .50, 0), .006));
    add(min(rings, arm), BRASS_);
    add(length(m - vec3(0, .885, 0)) - .050, TIP);
  }

  // Worn tires waiting by the door.
  vec3 t = p - vec3(1.86, 0., -.20);
  if (!skip(cylinder(length(t.xz), t.y - .22, .25, .23, 0.))) {
    float i = clamp(floor(t.y / .142), 0., 2.);
    vec3 u = t - vec3(.018 * (i - 1.), .142 * i + .068, .02 * cos(i * 3.));
    add(tire(u.xz, u.y, .215, .068), TIRE);
  }
}

// ---------------------------------------------------------------- the pickup
// Its own space: z forward, x to its left, wheels on y = 0.
const vec3 CAR = vec3(.17, 0., 1.40);
const float TURN = .60;
const float CAR_SIZE = 1.20;
const float AXLE_F = .70, AXLE_R = -.72, WHEEL_R = .235;
vec3 carSpace(vec3 p) {
  vec3 c = p - CAR;
  c.xz *= rot(-TURN);
  return c / CAR_SIZE;
}
// The square arch: a box with its upper corners cut.
float arch2(vec2 q) {
  float d = rect2(q - vec2(0, .02), vec2(.275, .27));
  return max(d, (abs(q.x) + q.y - .455) * .7071);
}
float cabin(vec3 c) {
  float x = abs(c.x);
  float d = smax(dot(c.zy - vec2(.385, .61), vec2(.9750, .2222)), -(c.z + .335), .02);
  d = smax(d, (x - .392 + .10 * (c.y - .61)) * .995, .07);
  return smax(d, max(c.y - .935, .58 - c.y), .03);
}
void wheel(vec3 c, float axle, float steer) {
  float s = c.x > 0. ? 1. : -1.;
  vec3 w = c - vec3(s * .350, WHEEL_R - .004, axle);
  w.xz *= rot(steer);
  w.x *= s;
  float r = length(w.yz);
  add(tire(w.yz, w.x, WHEEL_R, .088), TIRE);
  // The steel wheel, with six round windows.
  float a = atan(w.y, w.z), g = PI / 6.;
  a -= 2. * g * floor(a / (2. * g) + .5);
  float hole = length(r * vec2(cos(a), sin(a)) - vec2(.091, 0.)) - .0175;
  add(max(cylinder(r, w.x - .030, .138, .022, .006), -hole), RIM_);
  add(cylinder(r, w.x - .018, .130, .015, .0), DARK_);
  add(torus(w.yzx - vec3(0, 0, .062), .134, .013), RIM_);
  add(cylinder(r, w.x - .060, .050, .036, .012), BRASS_);
  add(cylinder(r, w.x - .098, .030, .012, .008), BRASS_);
}
void car(vec3 p) {
  vec3 c = carSpace(p);
  float x = abs(c.x);
  vec3 m = vec3(x, c.yz);
  solidD /= CAR_SIZE; glassD /= CAR_SIZE;
  vec3 c0 = c;
  // The flanks lean in above the band and tuck in below, so they catch the light.
  c.x *= 1. + .55 * max(c.y - .505, 0.) + .28 * max(.40 - c.y, 0.);
  x = abs(c.x);

  // Body: nose, bonnet, cab and doors in one skin.
  float body = box(c - vec3(0, .415, .70), vec3(.405, .150, .365), .035);
  vec3 h = c - vec3(0, .578 - .05 * (c.z - .70), .705);
  body = min(body, box(h, vec3(.330, .034, .350), .026));
  body = smin(body, box(h - vec3(0, .030, -.015), vec3(.165, .022, .300), .020), .025);
  body = min(body, box(c - vec3(0, .435, .015), vec3(.405, .180, .355), .030));
  // The bed: a tub with a rolled edge.
  vec3 b = c - vec3(0, .443, -.750);
  float bed = box(b, vec3(.408, .167, .385), .022);
  bed = max(bed, -box(b - vec3(0, .157, 0), vec3(.365, .19, .342), .015));
  bed = min(bed, length(max(abs(vec3(x - .398, b.y - .165, b.z)) - vec3(0., 0., .372), 0.)) - .020);
  body = min(body, bed);
  // Wheel arches: cut through, then a proud lip.
  float az = c.z > 0. ? AXLE_F : AXLE_R;
  float ar = arch2(vec2(c.z - az, c.y - WHEEL_R));
  body = max(body, -max(ar, .19 - x));
  body = min(body, max(extrude(abs(ar - .010) - .017, x - .408, .028, .010), .274 - c.y));
  add(body * .88, BODY);
  c = c0; x = abs(c.x);

  // The house of glass.
  float g = cabin(c);
  if (g < .12) {
    float shell = max(g, -(g + .030));
    float slant = dot(c.zy - vec2(.385, .61), vec2(.9750, .2222));
    float win = max(rect2(vec2(x, c.y - .765), vec2(.325, .115) - .03) - .03, .12 - c.z);
    float side_ = max(max(rect2(vec2(c.z - .02, c.y - .765), vec2(.285, .115) - .02) - .02, slant + .060), .22 - x);
    side_ = max(side_, .011 - abs(c.z - .200));
    float back = max(rect2(vec2(x, c.y - .775), vec2(.275, .100) - .03) - .03, c.z + .20);
    float hole = min(win, min(side_, back));
    add(max(max(shell, -hole), .60 - c.y) * .9, BODY);
    addGlass(max(max(abs(g + .017) - .004, .630 - c.y), c.y - .895) * .9, GLASS_);
  }
  add(box(c - vec3(0, .938, .000), vec3(.375, .026, .335), .024), CREAM);
  // Inside: a bench, a dash and the wheel.
  if (!skip(box(c - vec3(0, .68, -.02), vec3(.35, .13, .33), 0.))) {
    add(box(c - vec3(0, .66, -.235), vec3(.31, .135, .045), .035), SEAT);
    vec3 w = c - vec3(.16, .685, .13);
    w.yz *= rot(-.45);
    add(torus(w, .082, .011), DARK_);
    add(box(c - vec3(0, .62, .27), vec3(.34, .035, .06), .02), DARK_);
  }

  // The face: a cream panel, two round lamps, dark slots.
  add(box(c - vec3(0, .455, 1.066), vec3(.378, .098, .014), .010), CREAM);
  vec2 slot = vec2(x, c.y - .455 - clamp(round((c.y - .455) / .044), -1., 1.) * .044);
  add(extrude(rect2(slot, vec2(.142, .012)) - .003, c.z - 1.074, .010, .003), DARK_);
  vec3 l = m - vec3(.268, .455, 1.082);
  add(torus(l, .078, .015), BRASS_);
  add(max(length(l + vec3(0, 0, .080)) - .114, -l.z - .02), HEAD);
  add(length((m - vec3(.352, .575, .985)) * vec3(1., 1., .75)) - .024, AMBER_);
  // Brass bumpers, front and back, bent a little round the nose.
  float bend = .10 * x * x;
  add(box(vec3(x, c.y - .300, c.z - 1.125 + bend), vec3(.430, .046, .022), .016), BRASS_);
  add(box(vec3(x, c.y - .300, abs(c.z - 0.) - 1.165 + bend) + vec3(0, 0, c.z > 0. ? .1 : 0.), vec3(.400, .036, .018), .012), BRASS_);
  // A step, a handle, a mirror.
  add(capsule(m, vec3(.415, .235, -.34), vec3(.415, .235, .37), .019), BRASS_);
  add(box(m - vec3(.412, .545, -.205), vec3(.012, .009, .040), .007), BRASS_);
  add(capsule(m, vec3(.395, .640, .330), vec3(.470, .690, .345), .008), BRASS_);
  add(box(m - vec3(.485, .725, .345), vec3(.034, .056, .012), .010), BRASS_);

  // Two wipers, and a spare wheel standing in the bed.
  add(capsule(vec3(c.x - clamp(round(c.x / .26 - .5) + .5, -.5, .5) * .26, c.yz), vec3(-.08, .640, .392), vec3(.09, .70, .378), .005), DARK_);
  if (!skip(box(c - vec3(-.02, .665, -.485), vec3(.24, .24, .09), 0.))) {
    vec3 u = c - vec3(-.02, .650, -.485);
    add(tire(u.xy, u.z, .225, .075), TIRE);
    add(cylinder(length(u.xy), u.z + .01, .130, .030, .008), RIM_);
    add(cylinder(length(u.xy), u.z + .045, .045, .020, .008), BRASS_);
  }

  // Rails round the bed and a frame behind the cab.
  if (!skip(box(c - vec3(0, .76, -.75), vec3(.41, .20, .40), 0.))) {
    float rail = capsule(m, vec3(.385, .760, -.385), vec3(.385, .760, -1.112), .014);
    float pz = c.z + .748;
    pz -= clamp(round(pz / .36), -1., 1.) * .36;
    rail = min(rail, capsule(vec3(x, c.y, pz), vec3(.385, .60, 0), vec3(.385, .76, 0), .011));
    rail = min(rail, capsule(m, vec3(0, .760, -1.112), vec3(.385, .760, -1.112), .014));
    rail = min(rail, capsule(m, vec3(.345, .60, -.388), vec3(.345, .945, -.388), .013));
    rail = min(rail, capsule(m, vec3(0, .945, -.388), vec3(.345, .945, -.388), .013));
    add(rail, BRASS_);
  }

  // Under it all.
  add(box(c - vec3(0, .230, -.02), vec3(.22, .050, 1.04), .02), DARK_);
  wheel(c, az, c.z > 0. ? -.16 : 0.);
  solidD *= CAR_SIZE; glassD *= CAR_SIZE;
}

void shapes(vec3 p) {
  garage(p);
  if (!skip(box(carSpace(p) - vec3(0, .50, 0), vec3(.53, .50, 1.20), 0.) * CAR_SIZE)) car(p);
}

// ---------------------------------------------------------------- what it is made of
Mat enamel(vec3 c, float rough) {
  Mat m = solid(c, rough, .045);
#ifdef NIGHT
  m.glow = c * vec3(.004, .007, .009);
#endif
  return m;
}
Mat gold(vec3 p, vec3 n) {
#ifdef NIGHT
  Mat m = metal(vec3(.62, .52, .36), .22);
  m.glow = vec3(.004, .0045, .004);
  return m;
#else
#ifdef LIGHT
  // Black cards at the sides and low down, or brass in a white room is orange plastic.
  vec3 r = reflect(normalize(p - camPos), n);
  float side = dot(r, camRight);
  float card = .85 * smoothstep(.50, .88, side);
  card = max(card, .70 * smoothstep(-.34, -.20, side) * smoothstep(.30, .10, side) * smoothstep(.55, .25, r.y));
  card = max(card, .60 * smoothstep(.02, -.35, r.y));
  return metal(mix(vec3(1.02, .70, .275), vec3(.185, .085, .020), card), .15);
#else
  return warmBrass(hex(0xF1B360), .17, .10, p, n);
#endif
#endif
}
Mat material(int id, vec3 p, vec3 n) {
  if (id == BRASS_) return gold(p, n);
  if (id == GLASS_) return glass(vec3(.80, .93, .93));
  if (id == WALL) {
    // Warm plaster inside, coral enamel outside.
    if (p.z < -.09 && abs(p.x) < 1.51 && p.y < 1.53) return solid(vec3(.80, .60, .42), .6, .0);
    return enamel(CORAL * .80, .30);
  }
  if (id == ROOF) {
    if (n.y > .5 && p.y < 1.78) return solid(TEAL * .62, .55, .03);
    return enamel(hex(0xF7EDD8) * .86, .36);
  }
  if (id == FOOT) return enamel(hex(0x1B3D3D) * .9, .4);
  if (id == PANE) {
#ifdef NIGHT
    return solid(vec3(.02, .03, .034), .06, .05);
#else
    // Lit from inside, warmer toward the lamp.
    float f = smoothstep(.62, .0, length(p.zy - vec2(-.70, 1.02)));
    return Mat(KIND_SOLID, vec3(.55, .36, .20), .12, .04, mix(vec3(.62, .27, .08), vec3(1.05, .66, .30), f));
#endif
  }
  if (id == SIGN) return enamel(TEAL * 1.05, .30);
  if (id == TANK) return enamel(hex(0xF7EDD8) * .80, .34);
  if (id == CAN) {
    float k = clamp(round((p.x - .80) / .17), -2., 2.);
    if (abs(k) < .5) return enamel(CORAL * .8, .3);
    if (abs(k) < 1.5) return enamel(TURQUOISE * .62, .3);
    return gold(p, n);
  }
  if (id == FRAME || id == CREAM) return enamel(hex(0xF7EDD8) * .84, .30);
  if (id == SLAT) return enamel(hex(0xF7EDD8) * .74, .34);
  if (id == BOARD) return enamel(TEAL * .9, .4);
  if (id == SHADE_) return enamel(TURQUOISE * .62, .30);
  if (id == TIRE) return solid(vec3(.030, .034, .036), .52, .035);
  if (id == RIM_) return enamel(hex(0xF7EDD8) * .84, .30);
  if (id == DARK_) return solid(vec3(.022, .032, .034), .40, .04);
  if (id == SEAT) return solid(hex(0xC8743C) * .8, .5, .03);
#ifdef NIGHT
  if (id == BULB_ || id == HEAD) return solid(vec3(.30, .32, .31), .10, .08);
  if (id == TIP || id == AMBER_) return solid(hex(0xF29A2E) * .30, .16, .06);
#else
  if (id == BULB_) return glowing(vec3(1., .74, .40), 6.);
  if (id == HEAD) {
    // A ribbed lens with its lamp behind the middle.
    vec3 c = carSpace(p);
    vec2 q = vec2(abs(c.x) - .268, c.y - .455);
    float rib = .86 + .14 * cos(q.x * 260.);
    return Mat(KIND_SOLID, vec3(.34, .32, .28), .08, .08, mix(vec3(1., .50, .16) * .20, vec3(1., .80, .46) * 1.6, exp(-dot(q, q) * 640.)) * rib);
  }
  if (id == TIP) {
    float f = max(dot(n, -camForward), 0.);
    return Mat(KIND_SOLID, hex(0xF29A2E), .10, .06, mix(vec3(.62, .17, .015), vec3(1.10, .60, .15), f * f * f));
  }
  if (id == AMBER_) return Mat(KIND_SOLID, hex(0xF29A2E), .16, .05, hex(0xF27A1E) * .25);
#endif
  if (id == BODY) {
    vec3 c = carSpace(p);
    vec3 paint = TURQUOISE * .62;
    // Shut lines of the door and the bonnet, and a cream band along the flank.
    float x = abs(c.x);
    if (x > .36 && c.y < .625) {
      float door = abs(rect2(vec2(c.z - .012, c.y - .47), vec2(.305, .19) - .03) - .03);
      float line = c.z < -.31 && c.z > -.38 ? abs(c.z + .352) : door;
      if (line < .0045) return solid(paint * .16, .5, .02);
      if (abs(c.y - .505) < .013 && x < .417 && x > .385) return enamel(hex(0xF7EDD8) * .84, .28);
    }
    return enamel(paint, .20);
  }
  return enamel(TURQUOISE * .62, .2);
}

void camera() {
  vec3 at = vec3(.17, 1.085, .0);
  float yaw = radians(20.), pitch = radians(11.);
  look(at + 17. * vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)), at, 17. / 3.80);
}
