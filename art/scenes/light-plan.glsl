// A film set as a model on the table, seen from straight above: a round of dark
// stone, a brass rail with nine notches, a glass of tea and a brass pot in the
// middle, a small film camera at the bottom. 1 unit is a ninth of the picture;
// z points at the viewer and z = 0 is the stone's face.
const vec3 BOX_MIN = O + vec3(-4.42, -4.42, -.62);
const vec3 BOX_MAX = O + vec3(4.42, 4.42, 1.62);
#undef KEY_FROM
#define KEY_FROM vec3(.80, .92, 1.25)
#undef KEY_SOFT
#define KEY_SOFT .16

#define STONE 0
#define GOLD 1
#define SLAB 2
#define TEA 3
#define GLASS_ 4
#define POT 5
#define CAM 6
#define DARK_ 7
#define LENS 8
#define POD 9
#define RUBBER 10

#define RAIL 3.40
#define DISC 4.28
const float SLAB_R = 1.80;
const float SLAB_Z = .15;
const vec2 GLASS_AT = vec2(0.);
const vec2 POT_AT = vec2(-1.06, .12);
const vec2 CAM_AT = vec2(0., -3.42);

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float cone_(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return (length(pa - ba * h) - mix(ra, rb, h)) * .95;
}
// How far (in degrees, along the ring) the nearest of the nine stops is.
float stopAt(vec2 p, out float stop_) {
  float a = abs(degrees(atan(p.x, p.y)));
  stop_ = a > 125. ? 145. : min(round(a / 35.), 3.) * 35.;
  return a - stop_;
}

void shapes(vec3 p) {
  vec3 q = p - O;
  float r = length(q.xy);
  // The stone: a polished edge in two slopes, on a thin brass foot.
  float disc = roundMax(roundMax(r - DISC, q.z, .02), (r - DISC + .22 + q.z) * .7071, .05) * .78;
  float groove = max(abs(r - RAIL) - .185, -.10 - q.z);
  disc = max(disc, -groove);
  add(max(disc, -q.z - .5), STONE);
  add(length(vec2(r - 4.315, q.z + .36)) - .085, GOLD);
  // The rail: a crowned bar in its groove, cut at the nine stops.
  if (!skip(max(abs(r - RAIL) - .20, abs(q.z) - .22))) {
    float s, a = radians(stopAt(q.xy, s)) * r;
    // Two round bars side by side on a flat foot, like a real dolly track.
    float bar = length(vec2(abs(r - RAIL) - .078, q.z - .055)) - .058;
    bar = min(bar, roundMax(abs(r - RAIL) - .150, q.z - .010, .012));
    float cut = max(abs(a) - .034, .012 - q.z);
    add(max(bar, -cut) * .9, GOLD);
    add(max(abs(a) - .030, max(abs(r - RAIL) - .13, abs(q.z - .01) - .012)), DARK_);
    // Two stops keep the lamp away from the camera.
    float e = abs(degrees(atan(q.x, q.y)));
    vec3 k = vec3((radians(e - 157.) * r), r - RAIL, q.z - .10);
    add(box(k, vec3(.055, .20, .11), .035), GOLD);
  }
  // A brass pin in the stone outside each stop.
  {
    float s; stopAt(q.xy, s);
    float a = radians(s);
    vec2 c = vec2(sin(a) * sign(q.x), cos(a)) * 3.76;
    float big_ = s < 1. ? .068 : .048;
    add(roundMax(length(q.xy - c) - big_, q.z - .018, .018), GOLD);
  }
  // The step in the middle.
  add(roundMax(r - SLAB_R, max(q.z - SLAB_Z, (r - SLAB_R + .07 + q.z - SLAB_Z) * .7071), .025) * .8, SLAB);
  add(length(vec2(r - SLAB_R - .015, q.z - .012)) - .026, GOLD);

  // The glass, a little waisted, with tea to just under the rim.
  vec3 g = vec3(q.xy - GLASS_AT, q.z - SLAB_Z);
  float gr = length(g.xy);
  if (!skip(max(gr - .55, abs(g.z - .5) - .6))) {
    float w = .415 - .055 * exp(-(g.z - .52) * (g.z - .52) / .0484) + .035 * smoothstep(.70, 1., g.z);
    float wall = max(abs(gr - w + .028) - .028, abs(g.z - .49) - .47);
    wall = min(wall, length(vec2(gr - w + .026, g.z - .96)) - .036);
    float foot = roundMax(gr - .40, abs(g.z - .07) - .07, .03);
    addGlass(min(wall, foot) * .85, GLASS_);
    float tea = max(gr - w + .058, max(g.z - .84 - .035 * smoothstep(w - .15, w - .06, gr), .15 - g.z));
    add(tea * .9, TEA);
  }

  // The pot: a hammered belly, a collar, a lid with a knob, spout and handle.
  vec3 b = vec3(q.xy - POT_AT, q.z - SLAB_Z);
  if (!skip(max(length(b.xy) - 1.25, b.z - 1.40))) {
    b.xy *= rot(radians(-52.));   // x runs to the spout
    float br = length(b.xy);
    float body = (length(vec2(br, (b.z - .42) * 1.15)) - .56) * .85;
    body = max(body, -b.z);
    body = smin(body, roundMax(br - .30, abs(b.z - .92) - .10, .02), .14);
    add(body, POT);
    add(length(vec2(br - .325, b.z - 1.02)) - .040, GOLD);
    add(max(length(vec3(b.xy, (b.z - .92) * 1.05)) - .295, 1.0 - b.z), GOLD);
    add(length(vec2(br - .115, b.z - 1.20)) - .020, GOLD);
    add(length(b - vec3(0, 0, 1.30)) - .088, GOLD);
    // The spout swings out and narrows to a lip.
    vec3 s = b; s.y += .10 * sin(clamp((b.x - .4) / .75, 0., 1.) * 3.0);
    float spout = smin(cone_(s, vec3(.42, 0, .38), vec3(.76, 0, .66), .125, .080), cone_(s, vec3(.76, 0, .66), vec3(1.10, 0, 1.02), .080, .050), .06);
    add(spout * .85, GOLD);
    // The handle: a bow with a dark grip.
    vec2 h = vec2(b.x + .56, b.z - .62);
    float bow = length(vec2((length(h * vec2(1., .82)) - .36) , b.y)) - .042;
    bow = max(bow, b.x + .40);
    add(bow * .85, GOLD);
    add(length(vec3(max(abs(b.x + .92) - .02, 0.), b.y, max(abs(b.z - .62) - .20, 0.))) - .066, RUBBER);
  }

  // Three pods of cardamom on the step.
  for (int i = 0; i < 3; i++) {
    vec3 c = q - vec3(i == 0 ? vec2(.84, -.92) : i == 1 ? vec2(1.10, -.70) : vec2(.66, -1.18), SLAB_Z + .040);
    c.xy *= rot(i == 0 ? .5 : i == 1 ? 1.9 : 2.7);
    float along = clamp(c.x, -.085, .085), turn = atan(c.z, c.y);
    add((length(c - vec3(along, 0, 0)) - .056 * sqrt(max(1. - along * along / .0098, .05)) - .004 * cos(turn * 6.)) * .75, POD);
  }

  // The camera on its three legs, looking up at the glass.
  vec3 c = vec3(q.xy - CAM_AT, q.z);
  if (!skip(max(rect2(c.xy - vec2(0, .02), vec2(1.02, 1.0)), c.z - 1.55))) {
    float m = abs(c.x);
    // Legs.
    vec3 l = vec3(m, c.yz);
    float leg = min(capsule(l, vec3(.10, .02, .42), vec3(.82, .50, .03), .036), capsule(c, vec3(0, -.10, .42), vec3(0, -.80, .03), .036));
    add(leg, GOLD);
    add(min(length(l - vec3(.82, .50, .03)), length(c - vec3(0, -.80, .03))) - .062, RUBBER);
    // Body.
    add(box(c - vec3(0, -.14, .72), vec3(.31, .40, .26), .07), CAM);
    float band = abs(box(c - vec3(0, -.14, .72), vec3(.325, .415, .20), .07)) - .012;
    add(max(band, abs(c.z - .90) - .018), GOLD);
    // The film magazine: two round boxes on one spine.
    vec3 g1 = vec3(c.x, c.y - .045, c.z - 1.10), g2 = vec3(c.x, c.y + .37, c.z - 1.08);
    float mag = min(extrude(length(g1.yz) - .245, c.x, .105, .035), extrude(length(g2.yz) - .215, c.x, .105, .035));
    add(mag, CAM);
    add(min(extrude(length(g1.yz) - .10, c.x, .135, .02), extrude(length(g2.yz) - .09, c.x, .135, .02)), GOLD);
    // Lens: a stepped barrel with two brass rings and a square hood.
    vec2 L = vec2(length(vec2(c.x, c.z - .72)), c.y);
    add(roundMax(L.x - .205, abs(L.y - .36) - .12, .02), DARK_);
    add(roundMax(L.x - .225, abs(L.y - .30) - .030, .014), GOLD);
    add(roundMax(L.x - .175, abs(L.y - .53) - .08, .02), DARK_);
    add(roundMax(L.x - .195, abs(L.y - .50) - .028, .014), GOLD);
    float t = clamp((c.y - .60) / .24, 0., 1.);
    float hood = max(rect2(vec2(c.x, c.z - .72), vec2(mix(.20, .345, t), mix(.18, .28, t))) , abs(c.y - .73) - .125);
    hood = max(hood, -max(rect2(vec2(c.x, c.z - .72), vec2(mix(.17, .315, t), mix(.15, .25, t))), .62 - c.y));
    add(hood * .8 - .008, DARK_);
    add(length(vec3(c.x, c.y - .56, c.z - .72)) - .15, LENS);
    // The finder on the left, a crank on the right.
    add(capsule(c, vec3(-.42, -.44, .86), vec3(-.42, .10, .86), .066), DARK_);
    add(roundMax(length(vec2(c.x + .42, c.z - .86)) - .090, abs(c.y + .52) - .05, .025), RUBBER);
    add(roundMax(length(vec2(c.x + .42, c.z - .86)) - .080, abs(c.y - .10) - .025, .012), GOLD);
    add(capsule(c, vec3(.30, -.22, .74), vec3(.42, -.22, .74), .035), GOLD);
    add(capsule(c, vec3(.42, -.22, .74), vec3(.42, -.02, .84), .026), GOLD);
    add(length(c - vec3(.455, -.01, .86)) - .058, RUBBER);
  }
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return black();
#endif
  vec3 q = p - O;
  float r = length(q.xy);
  windowGain = .8; hazeGain = .62;
  if (id == GOLD) return brass(.15);
  if (id == POT) return brass(.17);
  if (id == TEA) {
    float k = r / .36;
    // Milky tea: paler where the milk still turns, amber where it thins out at the glass.
    float milk = noise2(q.xy * 5. + 2.4 * noise2(q.xy * 3.) + 2.);
    Mat m = enamel(mix(mix(vec3(.265, .098, .026), vec3(.355, .158, .056), milk), vec3(.22, .055, .006), smoothstep(.55, 1., k)), .05, .06);
    m.glow = mix(vec3(.050, .016, .003), vec3(.34, .105, .010), smoothstep(.70, .99, k));
    // A few bubbles rest against the rim.
    for (int i = 0; i < 6; i++) {
      float a = 3.6 + float(i) * .19 + .07 * sin(float(i) * 5.), b = .285 - .022 * mod(float(i), 2.);
      float d = length(q.xy - vec2(cos(a), sin(a)) * b) / (.020 + .007 * sin(float(i) * 3.1 + 1.));
      m.glow += vec3(.55, .30, .13) * smoothstep(1.25, .95, d) * smoothstep(.55, .95, d);
    }
    return m;
  }
  // The glass's rim: the window on the side of the light, the tea's own light
  // across from it.
  if (id == GLASS_) { room = ROOM_ENAMEL; Mat m = glass(vec3(.97, 1., .99));
    float a = dot(normalize(q.xy + 1e-4), normalize(vec2(-.62, .72))), top_ = smoothstep(.35, .95, n.z) * step(.80, q.z);
    m.glow = vec3(.040, .046, .044) + top_ * (vec3(.95, 1., .98) * (.06 + .85 * smoothstep(.70, .97, a)) + vec3(1., .52, .14) * .75 * smoothstep(.45, .98, -a));
    return m; }
  if (id == CAM) return enamel(TEAL * vec3(.80, 1., 1.), .20, .05);
  if (id == DARK_) return enamel(hex(0x1A2B2C), .24, .05);
  if (id == RUBBER) return enamel(hex(0x0C1516), .38, .04);
  if (id == LENS) return enamel(vec3(.02, .05, .07), .03, .10);
  if (id == POD) return enamel(hex(0x93A266) * (.75 + .4 * noise2(q.xy * 30.)), .55, .02);
  if (id == SLAB) {
    float v = noise2(q.xy * 2.3 + 3. * noise2(q.xy * 1.1)), f = noise2(q.xy * 26.) * .5 + noise2(q.xy * 61.) * .5;
    hazeGain = .30;
    Mat m = enamel(mix(vec3(.235, .198, .150), vec3(.325, .280, .215), v) * (.86 + .28 * f), .42, .030);
    // Amber light that came through the tea, inside the glass's own shadow.
    vec2 c = (q.xy - vec2(.40, -.46)) * rot(.86);
    m.glow = vec3(.62, .22, .03) * .55 * exp(-dot(c / vec2(.26, .13), c / vec2(.26, .13)));
    return m;
  }
  // Dark stone with fine pale veins, honed on top, polished on its edge.
  // The veins run one way, as they do in a sawn block: long, broken, never closed.
  vec2 u = q.xy * rot(.62);
  u += .30 * vec2(noise2(u * 1.1), noise2(u * 1.1 + 40.)) + .07 * vec2(noise2(u * 5.), noise2(u * 5. + 9.));
  float vein = 0.;
  for (int i = 0; i < 3; i++) {
    float g = float(i), run = u.y * (.55 + .35 * g) + .10 * sin(u.x * (1.1 + .6 * g) + g * 2.) + g * .37;
    float d = abs(fract(run) - .5) / (.55 + .35 * g);
    float here = smoothstep(.42, .78, noise2(vec2(u.x * .9 + g * 17., floor(run) * 7.3 + g)));
    vein += here * (.62 * exp(-d / .010) + .16 * exp(-d / .070)) / (1. + .7 * g);
  }
  float f = noise2(q.xy * 34.) * .6 + noise2(q.xy * 83.) * .4, cloud = noise2(u * vec2(.8, 2.2) + 11.) * .6 + noise2(u * vec2(2., 5.)) * .4;
  vec3 c = mix(hex(0x1D2424), hex(0x39403D), cloud) * (.78 + .48 * f);
  c = mix(c, hex(0xA9AC9C), min(1., vein) * .55);
  float edge = smoothstep(DISC - .24, DISC - .20, r);
  // Fine marks every five degrees, just outside the rail.
  float a = degrees(atan(q.x, q.y)), five = abs(fract(a / 5. + .5) - .5) * 5.;
  float mark = (1. - smoothstep(.010, .018, radians(five) * r)) * step(3.645, r) * step(r, 3.70 + .05 * step(abs(fract(a / 15. + .5) - .5) * 15., 1.)) * step(abs(a), 146.);
  c = mix(c, hex(0xB99A5E) * .8, mark * .8);
  hazeGain = mix(.36, .95, edge);
  windowGain = mix(.35, .95, edge);
  return enamel(c, mix(.34, .12, edge), mix(.035, .06, edge));
}

#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  vec3 q = p - O;
  if (id == POT) {
    // Hammer marks: small flat dents in rings round the belly.
    vec2 b = q.xy - POT_AT;
    float r = length(b), row = floor(r / .105), k = 6. * row + 5.;
    float a = atan(b.y, b.x) / (2. * PI) * k + .5 * mod(row, 2.);
    vec2 cell = vec2((fract(a) - .5) * 2. * PI * r / k, (fract(r / .105) - .5) * .105);
    vec2 dir = b / max(r, 1e-3), side = vec2(-dir.y, dir.x);
    vec2 t = cell / .060;
    float in_ = smoothstep(1.15, .7, length(t));
    n.xy += (dir * t.y + side * t.x) * -.20 * in_ * smoothstep(.30, .36, r);
  }
  if (id == STONE && n.z > .9) n.xy += .010 * vec2(wave(q.xy * 1.6), wave(q.xy * 1.6 + 31.));
  if (id == TEA) n.xy += .012 * vec2(wave(q.xy * 9.), wave(q.xy * 9. + 5.));
  return n;
}

// A very long lens: things lean outward by a hair.
void camera() { look(O + vec3(0., 0., 42.), O, 42. / 9.); }
