// seen-emblem: the qamariya, the half moon window of a Sana'a house. White
// gypsum carved by hand, thick coloured glass, the logo's V standing in the
// middle with its eye as the sun behind it, five small ones round the arch.
// The real sun is outside: it comes through the glass, shows in the dust, and
// lays the whole window down again on the floor in light.

const vec3 BOX_MIN = vec3(-2.02, .40, -.36);
const vec3 BOX_MAX = vec3(2.02, 2.95, .26);
#define POOL vec4(-.25, 1.05, .95, 4.3)
// The sun stands behind the wall; the room's own lamp rakes across the plaster
// from the upper left, as everywhere else.
#define KEY_FROM vec3(-.43, 1., -.74)
#define KEY_SOFT .017
#define RIM_FROM vec3(1., .72, .50)
#define WALL_Z 0.
#define WALL_POOL vec4(.10, 1.50, 0., 2.70)
#define SUN_WINDOW
#define SUN_Z -.13
#define SUN_POOL vec4(-.50, 1.35, 3.0, 1.7)
#define BEAM_THROUGH
#ifdef LIGHT
#define BEAM 1.4
#else
#define BEAM .42
#endif
#define BEAM_SOFT .045
#define BEAM_DUST
#define BEAM_MIN vec3(-3., 0., -.12)
#define BEAM_MAX vec3(1.8, 2.7, 2.5)

#ifdef LIGHT
#define ROOM_SHADE vec3(.13, .145, .17)
#define WALL_SHADOW vec3(.42, .46, .50)
#define SUN_ON_FLOOR 1.9
#undef RIM_COLOR
#define RIM_COLOR (vec3(1., .97, .92) * .34)
#define MOVING_FLOOR 1.
#else
#define POOL_GAIN 8.5
#define WALL_LIGHT (hex(0x6E8F88) * .20)
#undef RIM_COLOR
#define RIM_COLOR (vec3(1., .82, .62) * .86)
#define MOVING_FLOOR 1.
#endif

#define TRACERY 0
#define FRAME 1
#define SILL 2
#define BACK 3
#define PANE 10   // PANE + the colour's number

const vec2 CENTRE = vec2(0, 1.02);
const float STILT = .34;    // how far the arch's feet run down
const float INNER = 1.56;   // the tracery's radius
const float V_AT = .262;    // the V's centre over the arch's centre
const float V_SIZE = .60;

// Distance from the arch's centre line, with its straight feet.
float reach2(vec2 q) { return q.y < 0. ? abs(q.x) : length(q); }
// How far along the arch, from the right foot round to the left one.
float along2(vec2 q) {
  return q.y >= 0. ? atan(q.y, q.x) * INNER : q.x > 0. ? q.y : PI * INNER - q.y;
}
bool wallHole(vec2 p) {
  vec2 q = p - CENTRE;
  return max(reach2(q) - INNER - .03, -q.y - STILT - .03) < 0.;
}

// The outline of the big V and everything of the eye that shows above it.
float emblem2(vec2 v) {
  float d = min(triangle2(v, V_LEFT_TIP, V_LEFT_BASE, V_POINT), triangle2(v, V_LEFT_TIP, V_POINT, V_VALLEY));
  d = min(d, min(triangle2(v, V_VALLEY, V_POINT, V_RIGHT_TIP), triangle2(v, V_POINT, V_RIGHT_BASE, V_RIGHT_TIP)));
  return min(d, max(length(v - EYE_RING) - .72, aboveV2(v)));
}

// The openings in the plaster: negative inside a pane. `tone` is its colour.
float openings2(vec2 p, out int tone) {
  vec2 q = p - CENTRE;
  float r = length(q), a = atan(q.y, q.x), d = 9., e;
  if (a < -PI * .5) a += 2. * PI; // under the left side belongs to the left
  tone = 0;
#define T(x, c) e = x; if (e < d) { d = e; tone = c; }
  if (r < 1.04 && q.y > -STILT - .1 || q.y < .1 && abs(q.x) < 1.04) {
    // The V, true to the logo, and its eye.
    vec2 v = (q - vec2(0, V_AT)) / V_SIZE;
    for (int i = 0; i < 4; i++) { T(vFacet2(v, i, .020) * V_SIZE, i == 0 || i == 2 ? 2 : 3) }
    float above = aboveV2(v) + .042;
    vec2 w = v - EYE_RING, o = v - EYE_PUPIL;
    T(max(ring2(w, .632, .058), above) * V_SIZE, 4)
    float ea = atan(o.y, o.x), er = length(o);
    // The iris: a sun of short panes between the pupil and the ring.
    float ew = PI / 8., ek = floor(ea / ew);
    T(max(max(max(length(w) - .535, .275 - er), abs(ea - (ek + .5) * ew) * er - (ew * .5 * er - .016)), above) * V_SIZE, 1)
    float glint = length(v - EYE_LIGHT) - EYE_LIGHT_R;
    T(max(max(er - .232, -glint + .014), above) * V_SIZE, 5)
    T(max(max(er - .232, glint + .014), above) * V_SIZE, 4)
    // Fifteen petals open behind the V, all the same, like a flower.
    float behind = .030 - emblem2(v) * V_SIZE;
    if (q.y > -.12) {
      float cw = PI / 15., ck = clamp(floor(a / cw), 0., 14.), cm = (ck + .5) * cw;
      vec2 u = vec2(cos(cm), sin(cm)), l = vec2(dot(q, u) - .700, abs(dot(q, vec2(-u.y, u.x))));
      // Two arcs that meet in a point at each end.
      const float hl = .262, wide = .066, big = (hl * hl - wide * wide) / (2. * wide);
      float leaf = length(vec2(l.x, l.y + big)) - big - wide;
      int c = int(abs(ck - 7.)) % 4;
      T(max(max(leaf, .012 - q.y), behind), c == 0 ? 1 : c == 2 ? 0 : 4)
    }
    if (q.y < .10) {
      // Under them a row of small arches, like the windows of a tower house.
      float cw = .1375, ck = clamp(floor(abs(q.x) / cw), 0., 6.);
      vec2 l = vec2(abs(q.x) - (ck + .5) * cw, q.y + .145);
      float arch = l.y > 0. ? length(l) - .050 : max(abs(l.x) - .050, -l.y - .155);
      int c = int(ck) % 3;
      T(max(arch, behind), c == 0 ? 0 : c == 1 ? 2 : 1)
    }
  }
  if (q.y > -.14) {
    // Five small ones round the arch, each turned to its centre.
    float w = PI / 5., k = clamp(floor(a / w), 0., 4.), m = (k + .5) * w;
    vec2 u = vec2(cos(m), sin(m));
    const float s = .262;
    vec2 v = (vec2(dot(q, vec2(u.y, -u.x)), dot(q, u)) - vec2(.0, 1.222)) / s;
    for (int i = 0; i < 4; i++) { T(vFacet2(v, i, .026) * s, i == 0 || i == 2 ? 2 : 3) }
    float above = aboveV2(v) + .06;
    T(max(ring2(v - EYE_RING, .575, .085), above) * s, 4)
    T(max(length(v - EYE_PUPIL) - .385, above) * s, 1)
  }
  if (q.y > -.12) {
    // Between them, two triangles point to point, and a small round.
    float w = PI / 5., k = clamp(round(a / w), 1., 4.), m = k * w;
    vec2 u = vec2(cos(m), sin(m)), v = vec2(dot(q, vec2(u.y, -u.x)), dot(q, u));
    T(triangle2(v, vec2(-.125, 1.012), vec2(.125, 1.012), vec2(0, 1.185)) + .005, 0)
    T(triangle2(v, vec2(-.115, 1.415), vec2(.115, 1.415), vec2(0, 1.235)) + .005, 1)
  }
  if (q.y < .12) {
    // The feet: a lozenge in a frame of four corners.
    vec2 v = abs(vec2(abs(q.x) - 1.207, q.y + .165));
    float l = (v.x * .13 + v.y * .165 - .13 * .165) / .21;
    T(l + .012, 0)
    T(max(max(v.x - .185, v.y - .125), -l + .018), 2)
  }
  if (q.y > -.12 && q.y < .3) T(triangle2(vec2(abs(q.x), q.y), vec2(1.03, .012), vec2(1.385, .012), vec2(1.25, .105)), 1)
  {
    // A row of small panes under the frame, all the way round.
    float s = along2(q), w = (PI * INNER + 2. * STILT - .04) / 37., k = floor((s + STILT - .02) / w);
    float inside = reach2(q) - 1.487;
    int c = int(k) % 4;
    T(max(abs(inside) - .036, abs(s + STILT - .02 - (k + .5) * w) - w * .5 + .015), c == 0 ? 2 : c == 2 ? 1 : 4)
  }
#undef T
  return max(d, .030 - q.y - STILT);
}

// Glass poured by hand: thin in places, thick in others.
float thickness(vec2 p, int tone) {
  float t = noise2(p * vec2(5., 3.) + float(tone) * 7.) * .75 + noise2(p * vec2(26., 9.) + 3.) * .35;
  return .62 + t;
}
vec3 sunThrough(vec2 p) {
  if (!wallHole(p)) return vec3(0);
  int tone;
  if (openings2(p, tone) > 0.) return vec3(0);
  vec3 c = glassTone(tone);
  return pow(c, vec3(1.15)) * (1.25 - .38 * thickness(p, tone));
}
// The beams: soft, of uneven width and strength, running into one another,
// each from the panes of its own colour. Fine streaks follow the light.
vec3 beamThrough(vec2 p) {
  vec2 q = p - CENTRE;
  vec3 c = hex(0xFFE6C4) * .10 * smoothstep(1.55, .9, reach2(q));
#define SHAFT(x, y, r, k, tone) { vec2 l = q - vec2(x, y); c += tone * k * exp(-dot(l, l) / (r * r)); }
  SHAFT(-1.02, .18, .30, .70, hex(0xFF4F2E))
  SHAFT(-.66, .40, .20, .46, hex(0xF79A22))
  SHAFT(-.40, .62, .24, .62, hex(0x35C4D6))
  SHAFT(.04, .30, .37, .92, hex(0xF79A22))
  SHAFT(.40, .16, .15, .42, hex(0xFF4F2E))
  SHAFT(.76, .52, .34, .62, hex(0x35C4D6))
  SHAFT(1.13, .12, .13, .50, hex(0xFF4F2E))
#undef SHAFT
  return c * (.55 + .9 * noise2(q * vec2(11., 2.5) + 4.));
}
float beamDust(vec3 p) {
  // Slow clouds of dust.
  float n = noise2(p.xy * 2.1 + p.z * vec2(1.3, -.8)) * .6 + noise2(p.xy * 5.3 - p.zx * 2.) * .4;
  // Brightest under the sill, and almost gone where it meets the floor.
  return (.45 + 1.1 * n) * mix(.04, 1., smoothstep(.02, .72, p.y))
    // Thin right at the glass, so its colours stay deep.
    * mix(.40, 1.15, smoothstep(.1, 1.1, p.z));
}

// Small carved triangles in a row, point up, point down: the band that runs
// along every Sana'a house front.
float teeth2(float s, float y, float w, float h) {
  float k = floor(s / w), up = mod(k, 2.) < .5 ? 1. : -1.;
  vec2 v = vec2(s - (k + .5) * w, y * up);
  return max(-v.y - h, dot(vec2(abs(v.x), v.y) - vec2(0, h), normalize(vec2(2. * h, w)))) + .010;
}

void shapes(vec3 p) {
  vec2 q = p.xy - CENTRE;
  // The hand that cut it was never quite straight.
  vec2 hand = vec2(noise2(p.xy * 7.), noise2(p.yx * 7. + 5.)) - .5;
  float skin = (noise2(p.xy * 9.) - .5) * .008 + (noise2(p.xy * 31.) - .5) * .0016;
  float reach = reach2(q), foot = -q.y - STILT;

  float tracery = max(reach - INNER - .06, foot);
  if (tracery < .10) {
    int tone;
    float open = openings2(p.xy + hand * .009, tone);
    // Bars cut on a slant from both faces, so the light spreads as it leaves.
    float z = abs(p.z + .125);
    float bars = max(z - .055 - skin, (z * .62 - open - .004) * .85);
    add(max(bars, tracery) * .78, TRACERY);
    addGlass(max(extrude(max(tracery, open - .02), p.z + .13, .012, .0), tracery) * .8, PANE + tone);
  } else {
    add(tracery - .05, TRACERY);
  }

  // The frame round the arch: a splay, a bead, the carved band, a bead.
  float ring = reach - INNER, s = along2(q) * (1. + .15 / INNER);
  float face = .075 + skin;
  float cut = teeth2(s + hand.x * .01, ring - .172, .118, .058);
  face -= clamp(-cut, 0., .034) * 1.05;
  face = min(face, -.075 + ring * 2.1 + skin);
  float slab = max(max(abs(ring - .15) - .15, (p.z - face) * .62), -p.z - .30);
  slab = max(slab, foot);
  add(slab * .85, FRAME);
  float bead = min(length(vec2(ring - .082, p.z - .072)) - .021, length(vec2(ring - .268, p.z - .066)) - .030);
  add(max(bead + skin * .5, foot) * .9, FRAME);

  // The sill: a slab that leans out, carved along its front.
  vec3 b = p - vec3(0, CENTRE.y - STILT - .085, 0);
  float front = .165 + skin;
  float notch = teeth2(b.x + hand.y * .01, b.y + .006, .118, .048);
  front -= clamp(-notch, 0., .034) * 1.05;
  float sill = max(max(abs(b.x) - 1.95, abs(b.y) - .085 - .10 * min(0., b.z - .165) * step(0., b.y)), max((b.z - front) * .62, -b.z - .30));
  add(max(sill, (abs(b.y) + b.z - .165 - .085 + .022) * .7) * .9, SILL);
  add(box(b + vec3(0, .125, -.02), vec3(1.86, .045, .09), .022) + skin, SILL);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id >= PANE) {
    int tone = id - PANE, other;
    vec3 c = glassTone(tone);
    float edge = clamp(-openings2(p.xy, other) / .045, 0., 1.);
    float t = thickness(p.xy, tone);
    // Deeper where it is thick and where it meets the plaster; a few bubbles.
    vec3 body = pow(c, vec3(mix(1.6, .85, edge) * (.72 + .45 * t)));
    if (tone == 2 || tone == 3) body *= 1.35;
    float bubble = smoothstep(.93, .99, noise2(p.xy * 38.));
    float shine = (1.34 - .45 * t + bubble * .25) * mix(.62, 1., edge);
#ifdef LIGHT
    shine *= tone == 4 ? 1.16 : .94;
#else
    shine *= 1.55;
#endif
    // The room's lamp on its wavy skin.
    vec2 e = vec2(.004, 0);
    vec2 g = vec2(thickness(p.xy + e, tone) - t, thickness(p.xy + e.yx, tone) - t) / e.x;
    vec3 v = normalize(p - camPos), m = normalize(vec3(-g * .035, 1.));
    vec3 glow = body * shine + lamps(reflect(v, m)) * fresnel(-dot(v, m), .04) * .5;
    return Mat(KIND_PANE, c, .1, .04, glow);
  }
  // White gypsum, a breath of dust in its hollows.
  float worn = noise2(p.xy * 13.) * .06 + noise2(p.xy * 3.) * .05;
  vec3 c = hex(0xF4F0E8) * (1. - worn);
#ifndef LIGHT
  // The sun is behind the tracery: its flat face lies in warm shadow, and
  // only the slanted cuts beside the glass catch the light.
  if (id == TRACERY) c *= mix(vec3(1), vec3(.34, .255, .20), smoothstep(.80, .96, n.z));
#endif
  return solid(c, .8, .0);
}

void camera() { look(vec3(1.75, 3.9, 10.4), vec3(-.12, 1.25, .55), 2.72); }
