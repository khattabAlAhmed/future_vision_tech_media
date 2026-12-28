// A tower house of old Sana'a, straight on, a little after sunset. Its shapes
// and what they are made of; trace-house.glsl holds the light and the camera.
#define WALL 1
#define PLASTER_ 2
#define WOOD 3
#define PANE_ 4
#define GLASS_ 5
#define LEAF 6
#define STONE 7
#define SILL_ 8
#define JAR 9
#define HERB 10

const vec2 JIT[30] = JITTER;
const vec2 LEAFS[30] = LEAVES;
const float SPRING = 1.74;      // where the half moon starts
const float MOON = .50;         // its radius

int what;                       // the last nearest surface
vec2 bay;                       // the same point inside its bay
float floor_;                   // floors from below, 0 to 5
int day;                        // 0 to 29, from the top left

// Nothing here was drawn with a ruler.
vec2 byHand(vec2 p) {
  p.x += .017 * sin(p.y * 1.13 + 2.) + .009 * sin(p.y * 3.7 + p.x * 1.3);
  p.y += .020 * sin(p.x * .71 + 1.) + .010 * sin(p.x * 2.3 + p.y * .7);
  return p;
}
void toBay(vec2 p) {
  floor_ = clamp(floor(p.y / FH), 0., 5.);
  float c = clamp(round(p.x / CW), -2., 2.);
  day = int((5. - floor_) * 5. + c + 2.);
  bay = vec2(p.x - c * CW, p.y - floor_ * FH) - JIT[day];
}
float arch2(vec2 q, float r) { return q.y > SPRING ? length(q - vec2(0., SPRING)) - r : abs(q.x) - r; }
float almond2(vec2 k, float l, float w) {
  float R = (l * l + w * w) / (2. * w);
  return length(vec2(abs(k.x) + R - w, k.y)) - R;
}
// k turned so that its y runs along the direction a.
vec2 along(vec2 k, float a) { float s = sin(a), c = cos(a); return vec2(dot(k, vec2(s, -c)), dot(k, vec2(c, s))); }

// The openings of the half moon, another pattern on every floor. Negative
// inside a pane. m is measured in radii from the middle of the half moon's foot.
float moon2(vec2 m, float f) {
  float r = length(m), a = atan(m.y, m.x), d = 9.;
  if (f == 5.) {                                   // a fan of long almonds and a half flower
    float w = PI / 7., i = clamp(floor(a / w), 0., 6.);
    d = almond2(along(m, (i + .5) * w) - vec2(0., .63), .33, .145);
    d = min(d, max(r - .20, .05 - m.y));
  } else if (f == 4.) {                            // two rows of scales
    float w = PI / 9., i = clamp(floor(a / w), 0., 8.);
    d = almond2(along(m, (i + .5) * w) - vec2(0., .78), .19, .115);
    w = PI / 5.; i = clamp(floor(a / w), 0., 4.);
    d = min(d, almond2(along(m, (i + .5) * w) - vec2(0., .36), .24, .110));
  } else if (f == 3.) {                            // a lattice of almonds
    const float k = .29;
    vec2 g = m - vec2(0., .05);
    vec2 h = vec2(g.x - (floor(g.x / k) + .5) * k, g.y - round(g.y / k) * k - .0);
    vec2 v = vec2(g.x - round(g.x / k) * k, g.y - (floor(g.y / k) + .5) * k);
    d = min(almond2(h.yx, k * .46, k * .20), almond2(v, k * .46, k * .20));
    d = max(d, r - .92);
    d = max(d, .045 - m.y);
  } else if (f == 2.) {                            // a branch
    d = almond2(m - vec2(0., .50), .42, .155);
    m.x = abs(m.x);
    d = min(d, almond2(along(m - vec2(.10, .06), .92) - vec2(0., .47), .35, .125));
    d = min(d, almond2(along(m - vec2(.16, .03), .30) - vec2(0., .42), .32, .110));
    d = min(d, almond2(along(m - vec2(.10, .10), 1.24) - vec2(0., .62), .22, .070));
  } else if (f == 1.) {                            // a ring round a wheel
    float w = PI / 11., i = clamp(floor(a / w), 0., 10.);
    d = length(along(m, (i + .5) * w) - vec2(0., .80)) - .088;
    w = PI / 6.; i = clamp(floor(a / w), 0., 5.);
    d = min(d, almond2(along(m, (i + .5) * w) - vec2(0., .41), .25, .098));
  } else {                                         // three broad petals
    float w = PI / 3., i = clamp(floor(a / w), 0., 2.);
    d = almond2(along(m, (i + .5) * w) - vec2(0., .56), .36, .215);
    i = clamp(round(a / w), 1., 2.);
    d = min(d, almond2(along(m, i * w) - vec2(0., .74), .16, .070));
    d = min(d, almond2(along(vec2(abs(m.x), m.y), .10) - vec2(0., .80), .12, .045));
  }
  return max(d, .035 - m.y);
}

// Zigzag, diamonds and nets between two floors: negative where the plaster
// stands out. y is up from the middle of the band.
float zig(float x) { return abs(fract(x) - .5) * 4. - 1.; }
float frieze2(vec2 p, float k) {
  float s = .44, z = zig(p.x / s) * .105;
  float d;
  if (k == 1. || k == 4.) d = abs(p.y - z) * .72 - .024;
  else if (k == 2.) d = min(abs(abs(p.y) + abs(zig(p.x / s)) * .115 - .118) * .70 - .022, abs(p.y) + abs(abs(zig(p.x / s)) * .115 - .0) - .030);
  else if (k == 3.) d = min(abs(p.y - z), abs(p.y + z)) * .72 - .019;
  else if (k == 5.) d = max(p.y - .085 + abs(zig(p.x / .30)) * .17, -p.y - .105);
  else d = abs(abs(p.y) + abs(zig(p.x / .62)) * .125 - .128) * .68 - .024;
  return max(d, abs(p.y) - .135);
}

// Bricks laid proud of the wall on the piers between the windows: a tall
// lozenge in steps of one brick. x from the middle of the pier.
float raisedBrick(vec2 u) {
  vec2 c = vec2(floor(u.x / .125 + .5), floor(u.y / .094 + .5));
  float k = abs(c.x) * 2. + abs(c.y);
  return k == 9. || k == 10. || k <= 2. ? 1. : 0.;
}
float pier(float x) { return x - (clamp(floor(x / CW), -2., 1.) + .5) * CW; }

float leafD(vec3 q, float side, float deg) {
  // Hinged at the edge of the opening. 0 degrees is closed, 180 flat on the wall.
  float a = radians(deg);
  vec2 k = vec2((q.x - side * .475) * -side, q.z - .045), dir = vec2(cos(a), sin(a));
  vec3 l = vec3(dot(k, dir) - .215, q.y - 1.04, dot(k, vec2(-dir.y, dir.x)));
  float in_ = max(abs(l.x) - .150, abs(abs(l.y) - .245) - .185);
  return max(box(l, vec3(.212, .515, .020), .006), -max(in_, .010 - abs(l.z)));
}

// Two of the bands are taller than the others.
float bandOf(float k) { return k == 5. || k == 2. ? 1.34 : 1.; }

float field(vec3 p) {
  what = WALL;
  if (p.z > .56) return p.z - .52;
  p.xy = byHand(p.xy);
  toBay(p.xy);
  vec2 q = bay;
  float z = p.z, hw = HALF_W - .008 * p.y + (p.x > 0. ? .030 * sin(p.y * .62 + 1.3) + .012 * sin(p.y * 1.7) : .026 * sin(p.y * .51 + 4.) + .013 * sin(p.y * 1.45 + 2.)), x = abs(p.x);
  float d = 9.;

  // The wall: courses of brick, some proud, all a little different.
  float hollow = .010 * sin(p.x * .9 + p.y * .43) + .008 * sin(p.y * 1.9 - p.x * .6);
  float up = hollow;
  bool low = p.y < .02;
  if (z < .10) {
    float course = p.y / .094, row = floor(course);
    vec2 b = vec2(p.x / .25 + .5 * mod(row, 2.), course);
    if (low) b = vec2(p.x / .62 + .37 * mod(floor(p.y / .33), 3.), p.y / .33);
    vec2 e = abs(fract(b) - .5);
    float joint = low ? max(smoothstep(.482, .5, e.x), smoothstep(.465, .5, e.y)) : max(smoothstep(.46, .5, e.x) * .7, smoothstep(.40, .5, e.y));
    up += low ? .010 - .008 * joint : .010 * (hash21(floor(b) + 67.) - .5) - .012 * joint;
    if (!low && x > hw - .42 && mod(floor(p.y / .47), 2.) < 1.) up += .012;  // the corners
  }
  float side = x - hw;
  float wall = max(z - up, side);

  // Plaster round the window, laid by hand.
  float hand = .008 * sin(q.x * 9. + q.y * 4. + float(day)) + .006 * sin(q.y * 13. + q.x * 5. + float(day) * 2.);
  float band_ = max(arch2(q, .54) - .145 + hand, .40 - q.y);
  float gyps = extrude(band_, z, .040, .014);
  if (floor_ == 5. || floor_ == 3.) { // a second arch
    float r = length(q - vec2(0., SPRING));
    float ring_ = max(abs(r - .80) - .030, SPRING - .10 - q.y);
    if (floor_ == 3.) ring_ = max(abs(r - .79 - .030 * zig(atan(q.x, q.y - SPRING) * 6.)) - .028, SPRING - .04 - q.y);
    gyps = min(gyps, extrude(ring_, z, .042, .012));
  }
  if (floor_ == 4. || floor_ == 1.) { // a frame of straight lines
    float fr = max(abs(rect2(q - vec2(0., 1.44), vec2(.93, 1.02))) - .028, .42 - q.y);
    gyps = min(gyps, extrude(fr, z, .040, .012));
  }

  // The band between two floors.
  float k = clamp(round(p.y / FH), 0., 6.), by = p.y - k * FH;
  if (abs(by) < .5) {
    float deep = bandOf(k);
    float edge = extrude(abs(abs(by) - .185 * deep) - .032, z, .062 + .05 * (deep - 1.), .016);
    gyps = min(gyps, edge);
    float pat = frieze2(vec2(p.x + k * .13, by) / deep, max(k, 1.)) * deep;
    gyps = min(gyps, extrude(pat, z, .034 + .03 * (deep - 1.), .012));
  }
  if (floor_ > .5) {
    float ly = p.y - floor_ * FH, line_ = abs(ly - .335 - .012 * step(1.1, bandOf(floor_))) - .020;
    if (floor_ == 5. || floor_ == 2.) line_ = min(line_, max(abs(ly - 1.70) - .020, .72 - abs(q.x)));
    gyps = min(gyps, extrude(line_, z, .030, .010));
    if (floor_ == 5. || floor_ == 2.) { // small diamonds under the line, between the windows
      float px = pier(p.x), net = abs(abs(zig(px / .33)) * .110 + abs(ly - 1.86) - .105) * .70 - .018;
      gyps = min(gyps, extrude(max(net, abs(px) - .495), z, .030, .010));
    }
  }
  gyps = max(gyps, side - .035);
  // The crown: a white parapet, its teeth rising in steps.
  float top = p.y - 6. * FH;
  if (top > -.1) {
    float n = .640, i = clamp(round(p.x / n), -10., 10.), cx = p.x - i * n, corner = step(6.2, abs(p.x));
    float own = (hash21(vec2(i + 40., 3.)) - .5) * .11 + .16 * corner - .07 * float(i == 4.) ;
    float teeth = rect2(vec2(cx, top - .36 - own * .5), vec2(.250 + .06 * corner, .13 + own * .5));
    teeth = min(teeth, rect2(vec2(cx - own * .2, top - .47 - own * .6), vec2(.160, .12 + own * .6)));
    teeth = min(teeth, rect2(vec2(cx, top - .57 - own), vec2(.075, .11 + own * .5)));
    teeth = min(teeth, max(top - .40, -top));
    teeth = max(teeth, .070 - length(vec2(cx - (cx > 0. ? .32 : -.32), (top - .22) * .8)) );
    teeth += .010 * sin(p.x * 7. + p.y * 3.) + .006 * sin(p.x * 17.);
    float par = extrude(max(teeth, side - .02), z + .13, .17, .030);
    gyps = min(gyps, par);
    wall = max(wall, top - .05);
  } else gyps = max(gyps, -9.);

  // The hole in the wall: the lower opening, the half moon.
  float low2 = rect2(q - vec2(0., 1.04), vec2(.46, .54));
  vec2 m = q - vec2(0., SPRING);
  float moonR = max(length(m) - MOON - .012, -m.y);
  float hole = min(low2, moonR);
  d = wall;
  if (gyps < d) { d = gyps; what = PLASTER_; }
  // The reveals are plastered too.
  if (-hole > d - .02 && z < .05) { if (hole > -.03) what = PLASTER_; }
  d = max(d, -hole);
  if (hole < .06 && z < .3) {
    // The wooden frame and what lies behind it.
    float in_ = rect2(q - vec2(0., 1.04), vec2(.405, .49));
    float back = max(low2, z + REC);
    float wood = max(max(low2 - .01, -in_), abs(z + REC - .02) - .035);
    if (back < d) { d = back; what = PANE_; }
    if (wood < d) { d = wood; what = WOOD; }
    // The half moon: carved plaster, and glass behind its cells.
    float net = moon2(m / MOON, floor_) * MOON;
    float carve = max(max(moonR, z + .050), -max(net + (z + .05) * .22, -1.));
    float gl = max(moonR, z + .115);
    if (gl < d) { d = gl; what = GLASS_; }
    if (carve < d) { d = carve; what = PLASTER_; }
  }
  // The sill.
  float slab = box(vec3(q.x, q.y - .445, z - .02), vec3(.63, .042, .125), .014);
  if (slab < d) { d = slab; what = SILL_; }
  if (day == 17 || day == 9) {
    vec3 u = vec3(q - vec2(day == 17 ? -.50 : .52, .487), z - .060);
    if (day == 17) {
      float pot = max(length(u.xz) - .062 - .22 * u.y, abs(u.y - .065) - .065);
      pot = min(pot, max(length(u.xz) - .098, abs(u.y - .125) - .012));
      if (pot * .9 < d) { d = pot * .9; what = JAR; }
      float leaves_ = length((u - vec3(.01, .235, .0)) * vec3(1., .92, 1.)) - .125 + .040 * sin(u.x * 61.) * sin(u.y * 53. + 1.) * sin(u.z * 57.) + .022 * sin(u.x * 27. + 2.) * sin(u.y * 31.);
      if (leaves_ * .42 < d) { d = leaves_ * .42; what = HERB; }
    } else {
      float r = .048 + .062 * smoothstep(.0, .10, u.y) * smoothstep(.255, .12, u.y) + .010 * smoothstep(.235, .27, u.y);
      float jar = max(length(u.xz) - r, abs(u.y - .135) - .135);
      jar = min(jar, max(length(vec2(length(vec2(abs(u.x) - .060, u.y - .195)) - .034, u.z)) - .010, .0));
      if (jar * .7 < d) { d = jar * .7; what = JAR; }
    }
  }
  // The shutters.
  vec2 lf = LEAFS[day];
  if (lf.x + lf.y > 0. && z > -.02) {
    vec3 u = vec3(q, z);
    if (lf.x > 0.) { float l = leafD(u, -1., lf.x); if (l < d) { d = l; what = LEAF; } }
    if (lf.y > 0.) { float l = leafD(u, 1., lf.y); if (l < d) { d = l; what = LEAF; } }
  }
  if (what == WALL && low) what = STONE;
  // The next bay may hold a shutter that this one does not know of.
  float next = CW * .5 - abs(q.x);
  if (next > 0.) d = min(d, next + .30);
  return d;
}

float fbm(vec2 p) { return .5 * noise2(p) + .27 * noise2(p * 2.1 + 7.) + .15 * noise2(p * 4.3 + 3.) + .08 * noise2(p * 9.1); }

// The colour of a surface. Call field() at p first: it leaves the bay.
vec3 colorOf(int id, vec3 w, vec3 n) {
  bool flank = abs(n.x) > .7 && abs(abs(w.x) - HALF_W) < .3 && w.z < -.06;
  vec2 p = byHand(w.xy);
  toBay(p);
  vec2 q = bay;
  if (flank) { p.x = w.z * .97; q = vec2(9.); }
  float big = fbm(p * .55 + 11.), mid_ = fbm(p * 2.3), fine = fbm(p * 14.);
  float streak = fbm(vec2(p.x * 5.5, p.y * .55));
  // Rain has washed plaster down from the sills and the bands.
  float under = smoothstep(.40, .33, q.y) * smoothstep(-.5, .35, q.y) * smoothstep(.72, .50, abs(q.x));
  vec3 chalk = vec3(.80, .755, .675) * (.70 + .30 * mid_ + .22 * fine);
  chalk *= mix(vec3(1.), vec3(.74, .66, .56), smoothstep(.42, .72, streak) * .75);
  if (id == JAR) return vec3(.300, .135, .070) * (.7 + .5 * fine);
  if (id == HERB) return mix(vec3(.018, .050, .016), vec3(.060, .125, .034), fine);
  if (id == PLASTER_ || id == SILL_) {
    // Lime wash of several years, no two floors white in the same way; here and there it came off.
    chalk *= mix(vec3(.80, .76, .70), vec3(1.06), hash21(vec2(floor(p.y / FH + .5) + 20., 5.)) * .55 + .45 * smoothstep(.3, .7, fbm(p * .9 + 31.)));
    float gone = smoothstep(.60, .67, fbm(p * 2.9 + 17.)) * step(w.z, .09);
    chalk = mix(chalk, vec3(.300, .215, .150) * (.7 + .5 * fine), gone * (p.y > 6. * FH ? .35 : .75));
    // Water ran down from the sill's two ends and from the crown.
    float run = p.y > 6. * FH ? smoothstep(.45, .72, fbm(vec2(p.x * 7., p.y * .4))) * .6 : 0.;
    chalk *= mix(vec3(1.), vec3(.52, .47, .41), run);
    if (id == SILL_) chalk *= vec3(.86, .84, .80);
    return chalk;
  }
  if (id == WOOD) return vec3(.115, .062, .034) * (.65 + .7 * fbm(vec2(q.x * 30., q.y * 5.)));
  if (id == LEAF) {
    float g = fbm(vec2(q.x * 40., q.y * 4.) + float(day));
    vec3 paint = mix(vec3(.040, .150, .150), vec3(.070, .200, .185), g);
    float rail = abs(q.y - 1.04);
    if (day % 3 == 1) paint = vec3(.150, .080, .042) * (.7 + .6 * g);
    paint *= 1. - .55 * smoothstep(.030, .010, abs(rail - .055)) - .45 * smoothstep(.030, .010, abs(rail - .435));
    return mix(paint, vec3(.20, .135, .085), smoothstep(.60, .72, fbm(vec2(q.x * 26., q.y * 9.) + 5.)));
  }
  if (id == STONE) {
    vec2 b = floor(vec2(p.x / .62 + .37 * mod(floor(p.y / .33), 3.), p.y / .33));
    return vec3(.150, .128, .108) * (.60 + .75 * hash21(b + 67.)) * (.7 + .5 * mid_);
  }
  float course = floor(p.y / .094);
  vec2 cell = vec2(floor(p.x / .25 + .5 * mod(course, 2.)), course);
  float each = hash21(cell + 9.), other = hash21(cell + 41.);
  vec3 c = mix(vec3(.285, .118, .052), vec3(.420, .205, .098), smoothstep(.25, .75, big));
  // Every floor was burnt in another kiln, and mended in patches.
  float kiln = hash21(vec2(floor(p.y / FH + .04) + 31., 8.)), patch_ = smoothstep(.53, .60, fbm(vec2(floor(p.x / .25), course * .6) * .085 + 3.));
  c *= mix(vec3(.80, .74, .72), vec3(1.16, 1.12, 1.05), kiln);
  c = mix(c, c.brg * vec3(1.6, .9, .55) * .25 + vec3(.235, .130, .078), patch_ * .62);
  c *= .74 + .48 * each;
  c = mix(c, vec3(.170, .080, .050) * (.8 + .5 * each), .75 * smoothstep(.90, .97, other));         // burnt too long
  vec2 e = abs(fract(vec2(p.x / .25 + .5 * mod(course, 2.), p.y / .094)) - .5);
  float joint = max(smoothstep(.45, .49, e.x) * .8, smoothstep(.36, .46, e.y));
  c = mix(c, vec3(.225, .150, .100), joint * .62);
  c *= .72 + .50 * mid_;
  c *= mix(1., .62, smoothstep(.50, .75, streak) * .8);
  // Water marks: dark tongues below the ends of every sill, pale lime beside them.
  float ends = min(abs(abs(q.x + .03 * sin(q.y * 7.)) - .55), 9.);
  float tongue = q.y < .42 && !flank ? smoothstep(.115, .02, ends) * smoothstep(-.42 - .35 * hash21(vec2(float(day), 4.)), .40, q.y) : 0.;
  if (q.y > .42 && !flank && floor_ < 5.) tongue = 0.;
  c *= mix(1., .40, tongue * (.55 + .6 * smoothstep(.35, .6, streak)));
  // Plaster smeared over the bricks beside its edge.
  float near = max(arch2(q, .54) - .145, .40 - q.y) + .10 * (mid_ - .5) + .05 * (fine - .5);
  if (flank) near = 9.;
  float smear = smoothstep(.040, -.01, near) * .8 + under * smoothstep(.45, .75, streak) * .55;
  float k = clamp(round(p.y / FH), 0., 6.);
  smear = max(smear, smoothstep(.050, .0, abs(p.y - k * FH) - .185 * bandOf(k) - .030 + .08 * (mid_ - .5)) * smoothstep(.30, .62, mid_) * .55);
  if (flank) smear = max(smear, smoothstep(.22, .20, abs(p.y - k * FH)) * .9);
  return mix(c, chalk * .8, clamp(smear, 0., 1.));
}
